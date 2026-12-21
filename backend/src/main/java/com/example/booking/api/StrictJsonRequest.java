package com.example.booking.api;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import tools.jackson.databind.JsonNode;

public final class StrictJsonRequest {

  private StrictJsonRequest() {}

  public static JsonNode requireObject(JsonNode body, Set<String> allowedFields) {
    if (body == null || !body.isObject()) {
      throw new RequestValidationException(Map.of());
    }
    Iterator<String> fieldNames = body.propertyNames().iterator();
    while (fieldNames.hasNext()) {
      if (!allowedFields.contains(fieldNames.next())) {
        throw new RequestValidationException(Map.of());
      }
    }
    return body;
  }

  public static Map<String, String> newErrors() {
    return new LinkedHashMap<>();
  }

  public static String requiredTrimmedString(
      JsonNode node, String field, String displayName, int maxLength, Map<String, String> errors) {
    String value = trimmedString(node, field, displayName, errors);
    if (value == null) {
      if (node == null || node.isNull()) {
        errors.put(field, displayName + " is required");
      }
      return null;
    }
    if (value.isEmpty()) {
      errors.put(field, displayName + " is required");
      return null;
    }
    return validateLength(value, field, displayName, maxLength, errors);
  }

  public static String optionalTrimmedString(
      JsonNode node, String field, String displayName, int maxLength, Map<String, String> errors) {
    if (node == null || node.isNull()) {
      return null;
    }
    String value = trimmedString(node, field, displayName, errors);
    if (value == null) {
      return null;
    }
    if (value.isEmpty()) {
      return null;
    }
    return validateLength(value, field, displayName, maxLength, errors);
  }

  public static Long positiveLong(
      JsonNode node, String field, String displayName, Map<String, String> errors) {
    if (node == null || node.isNull()) {
      errors.put(field, displayName + " is required");
      return null;
    }
    if (!node.isIntegralNumber() || !node.canConvertToLong() || node.longValue() <= 0) {
      errors.put(field, displayName + " must be a positive integer");
      return null;
    }
    return node.longValue();
  }

  public static int wholeNumberInRange(
      JsonNode node,
      String field,
      String displayName,
      int min,
      int max,
      String unit,
      Map<String, String> errors) {
    if (node == null || node.isNull()) {
      errors.put(field, displayName + " is required");
      return 0;
    }
    if (!node.isIntegralNumber() || !node.canConvertToInt()) {
      errors.put(field, displayName + " must be a whole number");
      return 0;
    }
    int value = node.intValue();
    if (value < min || value > max) {
      errors.put(field, displayName + " must be between " + min + " and " + max + " " + unit);
      return 0;
    }
    return value;
  }

  public static Instant offsetInstant(
      JsonNode node, String field, String displayName, Map<String, String> errors) {
    if (node == null || node.isNull()) {
      errors.put(field, displayName + " is required");
      return null;
    }
    if (!node.isString()) {
      errors.put(field, displayName + " must be an ISO-8601 instant with an offset");
      return null;
    }
    try {
      return OffsetDateTime.parse(node.asText()).toInstant();
    } catch (DateTimeParseException exception) {
      errors.put(field, displayName + " must be an ISO-8601 instant with an offset");
      return null;
    }
  }

  private static String trimmedString(
      JsonNode node, String field, String displayName, Map<String, String> errors) {
    if (node == null || node.isNull()) {
      return null;
    }
    if (!node.isString()) {
      errors.put(field, displayName + " must be a string");
      return null;
    }
    return node.asText().trim();
  }

  private static String validateLength(
      String value, String field, String displayName, int maxLength, Map<String, String> errors) {
    if (value.length() > maxLength) {
      errors.put(field, displayName + " must be at most " + maxLength + " characters");
      return null;
    }
    return value;
  }
}
