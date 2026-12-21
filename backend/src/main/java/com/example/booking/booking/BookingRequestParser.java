package com.example.booking.booking;

import com.example.booking.api.RequestValidationException;
import com.example.booking.api.StrictJsonRequest;
import java.time.Instant;
import java.util.Map;
import java.util.Set;
import tools.jackson.databind.JsonNode;

final class BookingRequestParser {

  private static final Set<String> ALLOWED_FIELDS =
      Set.of("meetingTypeId", "guestName", "startsAt");
  private static final int MAX_GUEST_NAME_LENGTH = 200;

  private BookingRequestParser() {}

  static BookingDraft parse(JsonNode body) {
    JsonNode fields = StrictJsonRequest.requireObject(body, ALLOWED_FIELDS);
    Map<String, String> errors = StrictJsonRequest.newErrors();
    Long meetingTypeId =
        StrictJsonRequest.positiveLong(
            fields.get("meetingTypeId"), "meetingTypeId", "Meeting type", errors);
    String guestName =
        StrictJsonRequest.requiredTrimmedString(
            fields.get("guestName"), "guestName", "Name", MAX_GUEST_NAME_LENGTH, errors);
    Instant startsAt =
        StrictJsonRequest.offsetInstant(fields.get("startsAt"), "startsAt", "Start time", errors);

    if (!errors.isEmpty()) {
      throw new RequestValidationException(errors);
    }
    return new BookingDraft(meetingTypeId, guestName, startsAt);
  }
}
