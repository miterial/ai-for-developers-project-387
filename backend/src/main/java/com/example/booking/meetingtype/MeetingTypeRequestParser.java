package com.example.booking.meetingtype;

import com.example.booking.api.RequestValidationException;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import tools.jackson.databind.JsonNode;

final class MeetingTypeRequestParser {

  private static final Set<String> ALLOWED_FIELDS =
      Set.of("name", "description", "durationMinutes");
  private static final int MAX_NAME_LENGTH = 200;
  private static final int MAX_DESCRIPTION_LENGTH = 2000;
  private static final int MIN_DURATION = 1;
  private static final int MAX_DURATION = 540;

  private MeetingTypeRequestParser() {}

  static MeetingTypeDraft parse(JsonNode body) {
    if (body == null || !body.isObject()) {
      throw new RequestValidationException(Map.of());
    }

    Iterator<String> fieldNames = body.propertyNames().iterator();
    while (fieldNames.hasNext()) {
      if (!ALLOWED_FIELDS.contains(fieldNames.next())) {
        throw new RequestValidationException(Map.of());
      }
    }

    Map<String, String> errors = new LinkedHashMap<>();
    String name = parseName(body.get("name"), errors);
    String description = parseDescription(body.get("description"), errors);
    int durationMinutes = parseDuration(body.get("durationMinutes"), errors);

    if (!errors.isEmpty()) {
      throw new RequestValidationException(errors);
    }
    return new MeetingTypeDraft(name, description, durationMinutes);
  }

  private static String parseName(JsonNode node, Map<String, String> errors) {
    if (node == null || node.isNull()) {
      errors.put("name", "Name is required");
      return null;
    }
    if (!node.isString()) {
      errors.put("name", "Name must be a string");
      return null;
    }
    String name = node.asText().trim();
    if (name.isEmpty()) {
      errors.put("name", "Name is required");
      return null;
    }
    if (name.length() > MAX_NAME_LENGTH) {
      errors.put("name", "Name must be at most 200 characters");
      return null;
    }
    return name;
  }

  private static String parseDescription(JsonNode node, Map<String, String> errors) {
    if (node == null || node.isNull()) {
      return null;
    }
    if (!node.isString()) {
      errors.put("description", "Description must be a string");
      return null;
    }
    String description = node.asText().trim();
    if (description.isEmpty()) {
      return null;
    }
    if (description.length() > MAX_DESCRIPTION_LENGTH) {
      errors.put("description", "Description must be at most 2000 characters");
      return null;
    }
    return description;
  }

  private static int parseDuration(JsonNode node, Map<String, String> errors) {
    if (node == null || node.isNull()) {
      errors.put("durationMinutes", "Duration is required");
      return 0;
    }
    if (!node.isIntegralNumber() || !node.canConvertToInt()) {
      errors.put("durationMinutes", "Duration must be a whole number");
      return 0;
    }
    int durationMinutes = node.intValue();
    if (durationMinutes < MIN_DURATION || durationMinutes > MAX_DURATION) {
      errors.put("durationMinutes", "Duration must be between 1 and 540 minutes");
      return 0;
    }
    return durationMinutes;
  }
}
