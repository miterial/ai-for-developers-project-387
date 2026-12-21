package com.example.booking.support;

import java.io.IOException;
import java.io.Reader;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.yaml.snakeyaml.Yaml;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** Validates real HTTP responses against the generated OpenAPI document. */
public final class OpenApiContract {

  private static final ObjectMapper MAPPER = new ObjectMapper();
  private static final String OPENAPI_RELATIVE_PATH = "contract/openapi/meetme.openapi.yaml";

  private final Map<String, Object> document;

  private OpenApiContract(Map<String, Object> document) {
    this.document = document;
  }

  public static OpenApiContract load() {
    Path openApiPath = findOpenApiPath();
    try (Reader reader = Files.newBufferedReader(openApiPath)) {
      Map<String, Object> document = asMap(new Yaml().load(reader));
      if (document == null) {
        throw new IllegalStateException("OpenAPI document is empty: " + openApiPath);
      }
      return new OpenApiContract(document);
    } catch (IOException exception) {
      throw new IllegalStateException("Could not read OpenAPI document: " + openApiPath, exception);
    }
  }

  public Set<String> operationIds() {
    Set<String> operationIds = new LinkedHashSet<>();
    Map<String, Object> paths = asMap(document.get("paths"));
    if (paths == null) {
      return operationIds;
    }
    for (Object pathItemValue : paths.values()) {
      Map<String, Object> pathItem = asMap(pathItemValue);
      if (pathItem == null) {
        continue;
      }
      for (Object operationValue : pathItem.values()) {
        Map<String, Object> operation = asMap(operationValue);
        if (operation != null && operation.get("operationId") instanceof String operationId) {
          operationIds.add(operationId);
        }
      }
    }
    return operationIds;
  }

  public void assertResponseConforms(
      String method, String pathTemplate, int status, Map<String, String> headers, String body) {
    List<String> violations = new ArrayList<>();
    Map<String, Object> operation = findOperation(method, pathTemplate, violations);
    if (operation == null) {
      throw new AssertionError(String.join("\n", violations));
    }

    Map<String, Object> responses = asMap(operation.get("responses"));
    Map<String, Object> response =
        responses == null ? null : asMap(responses.get(String.valueOf(status)));
    if (response == null) {
      violations.add(
          "status "
              + status
              + " is not defined in the OpenAPI contract for "
              + method.toUpperCase(Locale.ROOT)
              + " "
              + pathTemplate);
      throw new AssertionError(String.join("\n", violations));
    }

    validateResponseHeaders(response, headers, violations);
    validateResponseBody(response, headers, body, violations);

    if (!violations.isEmpty()) {
      throw new AssertionError(
          "Response for "
              + method.toUpperCase(Locale.ROOT)
              + " "
              + pathTemplate
              + " (status "
              + status
              + ") does not conform to the OpenAPI contract:\n - "
              + String.join("\n - ", violations));
    }
  }

  private Map<String, Object> findOperation(
      String method, String pathTemplate, List<String> violations) {
    Map<String, Object> paths = asMap(document.get("paths"));
    Map<String, Object> pathItem = paths == null ? null : asMap(paths.get(pathTemplate));
    if (pathItem == null) {
      violations.add("path " + pathTemplate + " is not defined in the OpenAPI contract");
      return null;
    }
    Map<String, Object> operation = asMap(pathItem.get(method.toLowerCase(Locale.ROOT)));
    if (operation == null) {
      violations.add(
          "operation "
              + method.toUpperCase(Locale.ROOT)
              + " "
              + pathTemplate
              + " is not defined in the OpenAPI contract");
    }
    return operation;
  }

  private void validateResponseHeaders(
      Map<String, Object> response, Map<String, String> actualHeaders, List<String> violations) {
    Map<String, Object> expectedHeaders = asMap(response.get("headers"));
    if (expectedHeaders == null) {
      return;
    }
    for (Map.Entry<String, Object> entry : expectedHeaders.entrySet()) {
      String headerName = entry.getKey();
      Map<String, Object> headerDefinition = asMap(entry.getValue());
      if (headerDefinition == null) {
        continue;
      }
      String actualValue = actualHeaders.get(headerName.toLowerCase(Locale.ROOT));
      if (Boolean.TRUE.equals(headerDefinition.get("required"))
          && (actualValue == null || actualValue.isBlank())) {
        violations.add("missing required response header " + headerName);
        continue;
      }
      if (actualValue != null) {
        Map<String, Object> schema = asMap(headerDefinition.get("schema"));
        if (schema != null && "string".equals(schema.get("type")) && actualValue.isEmpty()) {
          violations.add("response header " + headerName + " must be a non-empty string");
        }
      }
    }
  }

  private void validateResponseBody(
      Map<String, Object> response,
      Map<String, String> headers,
      String body,
      List<String> violations) {
    Map<String, Object> content = asMap(response.get("content"));
    if (content == null || content.isEmpty()) {
      if (body != null && !body.isBlank()) {
        violations.add("response body must be empty because the contract defines no content");
      }
      return;
    }

    String rawContentType = headers.get("content-type");
    String actualMediaType = normalizeMediaType(rawContentType);
    if (actualMediaType == null) {
      violations.add("missing response Content-Type; expected one of " + content.keySet());
      return;
    }

    Map<String, Object> mediaTypeEntry = null;
    for (Map.Entry<String, Object> entry : content.entrySet()) {
      if (actualMediaType.equals(normalizeMediaType(entry.getKey()))) {
        mediaTypeEntry = asMap(entry.getValue());
        break;
      }
    }
    if (mediaTypeEntry == null) {
      violations.add(
          "response Content-Type '"
              + rawContentType
              + "' is not defined by the contract; expected one of "
              + content.keySet());
      return;
    }

    Map<String, Object> schema = asMap(mediaTypeEntry.get("schema"));
    JsonNode bodyNode;
    try {
      bodyNode = MAPPER.readTree(body == null ? "" : body);
    } catch (RuntimeException exception) {
      violations.add("response body is not valid JSON: " + exception.getMessage());
      return;
    }
    if (bodyNode == null || bodyNode.isMissingNode()) {
      violations.add("response body is missing or empty");
      return;
    }
    validateSchema(schema, bodyNode, "$", violations);
  }

  private String normalizeMediaType(String value) {
    if (value == null || value.isBlank()) {
      return null;
    }
    return value.split(";")[0].trim().toLowerCase(Locale.ROOT);
  }

  private void validateSchema(
      Map<String, Object> schema, JsonNode value, String location, List<String> violations) {
    if (schema == null) {
      return;
    }
    List<Map<String, Object>> conjuncts = new ArrayList<>();
    collectConjuncts(schema, conjuncts);

    if (value == null || value.isNull()) {
      boolean nullable =
          conjuncts.stream().anyMatch(part -> Boolean.TRUE.equals(part.get("nullable")));
      if (!nullable) {
        violations.add(location + ": expected a non-null value");
      }
      return;
    }

    for (Map<String, Object> conjunct : conjuncts) {
      validateConjunct(conjunct, conjuncts, value, location, violations);
    }
  }

  private void collectConjuncts(Map<String, Object> schema, List<Map<String, Object>> conjuncts) {
    Map<String, Object> resolved = resolveReference(schema);
    Object allOf = resolved.get("allOf");
    Map<String, Object> own = new LinkedHashMap<>(resolved);
    own.remove("allOf");
    conjuncts.add(own);
    if (allOf instanceof List<?> branches) {
      for (Object branch : branches) {
        Map<String, Object> branchSchema = asMap(branch);
        if (branchSchema != null) {
          collectConjuncts(branchSchema, conjuncts);
        }
      }
    }
  }

  private Map<String, Object> resolveReference(Map<String, Object> schema) {
    Object reference = schema.get("$ref");
    if (!(reference instanceof String pointer) || !pointer.startsWith("#/")) {
      return schema;
    }
    Object current = document;
    for (String segment : pointer.substring(2).split("/")) {
      current = asMap(current).get(segment);
      if (current == null) {
        throw new IllegalStateException("Unresolved OpenAPI reference: " + pointer);
      }
    }
    Map<String, Object> resolved = asMap(current);
    if (resolved == null) {
      throw new IllegalStateException("OpenAPI reference does not point to a schema: " + pointer);
    }
    return resolved;
  }

  private void validateConjunct(
      Map<String, Object> schema,
      List<Map<String, Object>> conjuncts,
      JsonNode value,
      String location,
      List<String> violations) {
    String type = schema.get("type") instanceof String string ? string : null;
    if (type != null && !matchesType(type, value)) {
      violations.add(location + ": expected type " + type + " but was " + describeType(value));
      return;
    }

    if (schema.get("enum") instanceof List<?> allowedValues) {
      boolean matches = false;
      for (Object allowed : allowedValues) {
        if (allowed instanceof String allowedString
            && value.isString()
            && allowedString.equals(value.asText())) {
          matches = true;
          break;
        }
        if (allowed instanceof Number allowedNumber
            && value.isNumber()
            && new BigDecimal(value.asText()).compareTo(new BigDecimal(allowedNumber.toString()))
                == 0) {
          matches = true;
          break;
        }
      }
      if (!matches) {
        violations.add(
            location
                + ": value "
                + value
                + " is not one of the allowed enum values "
                + allowedValues);
      }
    }

    if (value.isString()) {
      validateString(schema, value, location, violations);
    } else if (value.isNumber()) {
      validateNumber(schema, value, location, violations);
    } else if (value.isArray()) {
      Map<String, Object> items = asMap(schema.get("items"));
      if (items != null) {
        for (int index = 0; index < value.size(); index++) {
          validateSchema(items, value.get(index), location + "[" + index + "]", violations);
        }
      }
    } else if (value.isObject()) {
      validateObject(schema, conjuncts, value, location, violations);
    }
  }

  private void validateString(
      Map<String, Object> schema, JsonNode value, String location, List<String> violations) {
    String text = value.asText();
    if (schema.get("minLength") instanceof Number minLength
        && text.length() < minLength.intValue()) {
      violations.add(location + ": string is shorter than minLength " + minLength);
    }
    if (schema.get("maxLength") instanceof Number maxLength
        && text.length() > maxLength.intValue()) {
      violations.add(location + ": string is longer than maxLength " + maxLength);
    }
    if (schema.get("format") instanceof String format) {
      switch (format) {
        case "date-time" -> {
          try {
            OffsetDateTime.parse(text);
            if (!text.endsWith("Z")) {
              violations.add(
                  location + ": date-time must be a UTC instant ending in Z, was " + text);
            }
          } catch (DateTimeParseException exception) {
            violations.add(location + ": invalid date-time '" + text + "'");
          }
        }
        case "date" -> {
          try {
            LocalDate.parse(text);
          } catch (DateTimeParseException exception) {
            violations.add(location + ": invalid date '" + text + "'");
          }
        }
        default -> {
          // Other formats do not constrain the contract responses.
        }
      }
    }
  }

  private void validateNumber(
      Map<String, Object> schema, JsonNode value, String location, List<String> violations) {
    if ("integer".equals(schema.get("type")) && !value.isIntegralNumber()) {
      violations.add(location + ": expected an integer but was " + value);
    }
    if (schema.get("format") instanceof String format) {
      if ("int32".equals(format) && !value.canConvertToInt()) {
        violations.add(location + ": integer is outside the int32 range");
      }
      if ("int64".equals(format) && !value.canConvertToLong()) {
        violations.add(location + ": integer is outside the int64 range");
      }
    }
    if (schema.get("minimum") instanceof Number minimum
        && value.asDouble() < minimum.doubleValue()) {
      violations.add(location + ": value " + value + " is less than minimum " + minimum);
    }
    if (schema.get("maximum") instanceof Number maximum
        && value.asDouble() > maximum.doubleValue()) {
      violations.add(location + ": value " + value + " is greater than maximum " + maximum);
    }
  }

  private void validateObject(
      Map<String, Object> schema,
      List<Map<String, Object>> conjuncts,
      JsonNode value,
      String location,
      List<String> violations) {
    if (schema.get("required") instanceof List<?> requiredFields) {
      for (Object required : requiredFields) {
        if (required instanceof String fieldName && !value.has(fieldName)) {
          violations.add(location + ": missing required property '" + fieldName + "'");
        }
      }
    }

    Map<String, Object> properties = asMap(schema.get("properties"));
    if (properties != null) {
      for (Map.Entry<String, Object> property : properties.entrySet()) {
        if (value.has(property.getKey())) {
          validateSchema(
              asMap(property.getValue()),
              value.get(property.getKey()),
              location + "." + property.getKey(),
              violations);
        }
      }
    }

    Set<String> declaredProperties = new LinkedHashSet<>();
    Map<String, Object> additionalPropertiesSchema = null;
    boolean additionalPropertiesAllowed = false;
    for (Map<String, Object> conjunct : conjuncts) {
      Map<String, Object> conjunctProperties = asMap(conjunct.get("properties"));
      if (conjunctProperties != null) {
        declaredProperties.addAll(conjunctProperties.keySet());
      }
      Object additional = conjunct.get("additionalProperties");
      if (additional instanceof Boolean allowed && allowed) {
        additionalPropertiesAllowed = true;
      } else if (additional instanceof Map<?, ?> additionalSchema) {
        additionalPropertiesSchema = asMap(additionalSchema);
      }
    }

    if (declaredProperties.isEmpty() && additionalPropertiesSchema == null) {
      return;
    }

    for (String fieldName : value.propertyNames()) {
      if (declaredProperties.contains(fieldName)) {
        continue;
      }
      if (additionalPropertiesSchema != null) {
        validateSchema(
            additionalPropertiesSchema,
            value.get(fieldName),
            location + "." + fieldName,
            violations);
      } else if (!additionalPropertiesAllowed) {
        violations.add(location + ": unexpected property '" + fieldName + "'");
      }
    }
  }

  private boolean matchesType(String type, JsonNode value) {
    return switch (type) {
      case "object" -> value.isObject();
      case "array" -> value.isArray();
      case "string" -> value.isString();
      case "integer" -> value.isIntegralNumber();
      case "number" -> value.isNumber();
      case "boolean" -> value.isBoolean();
      default -> true;
    };
  }

  private String describeType(JsonNode value) {
    if (value.isObject()) {
      return "object";
    }
    if (value.isArray()) {
      return "array";
    }
    if (value.isString()) {
      return "string";
    }
    if (value.isBoolean()) {
      return "boolean";
    }
    if (value.isNumber()) {
      return "number";
    }
    if (value.isNull()) {
      return "null";
    }
    return value.toString();
  }

  private static Path findOpenApiPath() {
    Path directory = Path.of(System.getProperty("user.dir")).toAbsolutePath().normalize();
    while (directory != null) {
      Path candidate = directory.resolve(OPENAPI_RELATIVE_PATH);
      if (Files.isRegularFile(candidate)) {
        return candidate;
      }
      directory = directory.getParent();
    }
    throw new IllegalStateException(
        "Could not find " + OPENAPI_RELATIVE_PATH + " above working directory");
  }

  @SuppressWarnings("unchecked")
  private static Map<String, Object> asMap(Object value) {
    return value instanceof Map<?, ?> map ? (Map<String, Object>) map : null;
  }
}
