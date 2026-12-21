package com.example.booking;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.booking.support.ApiIntegrationTest;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class BookingApiTest extends ApiIntegrationTest {

  private void createMeetingType(String name, int durationMinutes) throws Exception {
    mockMvc
        .perform(
            postJson(
                "/api/meeting-types",
                "{\"name\":\"" + name + "\",\"durationMinutes\":" + durationMinutes + "}"))
        .andExpect(status().isCreated());
  }

  private void expectValidationError(String json, String field) throws Exception {
    mockMvc
        .perform(postJson("/api/bookings", json))
        .andExpect(status().isBadRequest())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
        .andExpect(jsonPath("$.code").value("validation_failed"))
        .andExpect(jsonPath("$.title").value("Validation failed"))
        .andExpect(jsonPath("$.detail").value("Request validation failed"))
        .andExpect(jsonPath("$.status").value(400))
        .andExpect(jsonPath("$.errors." + field).isNotEmpty());
  }

  private void postBooking(String json) throws Exception {
    mockMvc.perform(postJson("/api/bookings", json)).andExpect(status().isCreated());
  }

  private void expectSlotUnavailable(String json) throws Exception {
    mockMvc
        .perform(postJson("/api/bookings", json))
        .andExpect(status().isConflict())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
        .andExpect(jsonPath("$.code").value("slot_unavailable"))
        .andExpect(jsonPath("$.title").value("Slot unavailable"))
        .andExpect(
            jsonPath("$.detail")
                .value("This slot has just been booked. Please choose another free slot."))
        .andExpect(jsonPath("$.status").value(409));
  }

  @Test
  void createsABookingWithTrimmedNameNormalizedStartAndDerivedEnd() throws Exception {
    createMeetingType("Intro call", 30);

    mockMvc
        .perform(
            postJson(
                "/api/bookings",
                """
                {
                  "meetingTypeId": 1,
                  "guestName": "  Ada Lovelace  ",
                  "startsAt": "2026-12-21T10:00:00+02:00"
                }
                """))
        .andExpect(status().isCreated())
        .andExpect(header().string("Location", "/api/bookings/1"))
        .andExpect(jsonPath("$.id").value(1))
        .andExpect(jsonPath("$.meetingTypeId").value(1))
        .andExpect(jsonPath("$.meetingTypeName").value("Intro call"))
        .andExpect(jsonPath("$.guestName").value("Ada Lovelace"))
        .andExpect(jsonPath("$.startsAt").value("2026-12-21T08:00:00Z"))
        .andExpect(jsonPath("$.endsAt").value("2026-12-21T08:30:00Z"));

    Long stored = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM booking", Long.class);
    assertThat(stored).isEqualTo(1);
  }

  @Test
  void acceptsTheLastSlotOfTheLastWorkingDayInTheWindow() throws Exception {
    createMeetingType("Intro call", 30);

    mockMvc
        .perform(
            postJson(
                "/api/bookings",
                """
                {
                  "meetingTypeId": 1,
                  "guestName": "Ada Lovelace",
                  "startsAt": "2027-01-01T17:30:00+01:00"
                }
                """))
        .andExpect(status().isCreated())
        .andExpect(header().string("Location", "/api/bookings/1"))
        .andExpect(jsonPath("$.startsAt").value("2027-01-01T16:30:00Z"))
        .andExpect(jsonPath("$.endsAt").value("2027-01-01T17:00:00Z"));
  }

  @Test
  void rejectsMissingAndInvalidFieldsWithValidationProblem() throws Exception {
    createMeetingType("Intro call", 30);

    mockMvc
        .perform(postJson("/api/bookings", "{}"))
        .andExpect(status().isBadRequest())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
        .andExpect(jsonPath("$.code").value("validation_failed"))
        .andExpect(jsonPath("$.errors.meetingTypeId").isNotEmpty())
        .andExpect(jsonPath("$.errors.guestName").isNotEmpty())
        .andExpect(jsonPath("$.errors.startsAt").isNotEmpty());

    expectValidationError(
        """
        {"meetingTypeId":0,"guestName":"Ada","startsAt":"2026-12-21T08:00:00Z"}
        """,
        "meetingTypeId");
    expectValidationError(
        """
        {"meetingTypeId":-1,"guestName":"Ada","startsAt":"2026-12-21T08:00:00Z"}
        """,
        "meetingTypeId");
    expectValidationError(
        """
        {"meetingTypeId":"1","guestName":"Ada","startsAt":"2026-12-21T08:00:00Z"}
        """,
        "meetingTypeId");
    expectValidationError(
        """
        {"meetingTypeId":true,"guestName":"Ada","startsAt":"2026-12-21T08:00:00Z"}
        """,
        "meetingTypeId");
    expectValidationError(
        """
        {"meetingTypeId":1.5,"guestName":"Ada","startsAt":"2026-12-21T08:00:00Z"}
        """,
        "meetingTypeId");

    expectValidationError(
        """
        {"meetingTypeId":1,"guestName":"   ","startsAt":"2026-12-21T08:00:00Z"}
        """,
        "guestName");
    expectValidationError(
        """
        {"meetingTypeId":1,"guestName":123,"startsAt":"2026-12-21T08:00:00Z"}
        """,
        "guestName");
    expectValidationError(
        "{\"meetingTypeId\":1,\"guestName\":\""
            + "a".repeat(201)
            + "\",\"startsAt\":\"2026-12-21T08:00:00Z\"}",
        "guestName");

    expectValidationError(
        """
        {"meetingTypeId":1,"guestName":"Ada","startsAt":"2026-12-21T09:00:00"}
        """,
        "startsAt");
    expectValidationError(
        """
        {"meetingTypeId":1,"guestName":"Ada","startsAt":"not-a-date"}
        """,
        "startsAt");
    expectValidationError(
        """
        {"meetingTypeId":1,"guestName":"Ada","startsAt":123}
        """,
        "startsAt");

    assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM booking", Long.class)).isZero();
  }

  @Test
  void acceptsBoundaryGuestNameLength() throws Exception {
    createMeetingType("Intro call", 30);
    String guestName = "a".repeat(200);

    mockMvc
        .perform(
            postJson(
                "/api/bookings",
                "{\"meetingTypeId\":1,\"guestName\":\""
                    + guestName
                    + "\",\"startsAt\":\"2026-12-21T08:00:00Z\"}"))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.guestName").value(guestName));
  }

  @Test
  void rejectsNonJsonWriteRequestWithUnsupportedMediaTypeProblem() throws Exception {
    createMeetingType("Intro call", 30);

    mockMvc
        .perform(
            postWithContentType(
                "/api/bookings",
                MediaType.TEXT_PLAIN,
                """
                {"meetingTypeId":1,"guestName":"Ada","startsAt":"2026-12-21T08:00:00Z"}
                """))
        .andExpect(status().isUnsupportedMediaType())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
        .andExpect(jsonPath("$.code").value("unsupported_media_type"))
        .andExpect(jsonPath("$.title").value("Unsupported media type"))
        .andExpect(jsonPath("$.detail").value("Content-Type must be application/json"))
        .andExpect(jsonPath("$.status").value(415));

    assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM booking", Long.class)).isZero();
  }

  @Test
  void rejectsUnknownFieldsAndMalformedJson() throws Exception {
    createMeetingType("Intro call", 30);

    mockMvc
        .perform(
            postJson(
                "/api/bookings",
                """
                {
                  "meetingTypeId": 1,
                  "guestName": "Ada",
                  "startsAt": "2026-12-21T08:00:00Z",
                  "endsAt": "2026-12-21T08:30:00Z"
                }
                """))
        .andExpect(status().isBadRequest())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
        .andExpect(jsonPath("$.code").value("validation_failed"))
        .andExpect(jsonPath("$.errors").doesNotExist());

    mockMvc
        .perform(
            postJson(
                "/api/bookings",
                """
                {
                  "meetingTypeId": 1,
                  "guestName": "Ada",
                  "startsAt": "2026-12-21T08:00:00Z",
                  "durationMinutes": 30
                }
                """))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("validation_failed"))
        .andExpect(jsonPath("$.errors").doesNotExist());

    mockMvc
        .perform(postJson("/api/bookings", "{"))
        .andExpect(status().isBadRequest())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
        .andExpect(jsonPath("$.code").value("validation_failed"))
        .andExpect(jsonPath("$.errors").doesNotExist());

    assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM booking", Long.class)).isZero();
  }

  @Test
  void treatsAnUnknownMeetingTypeAsAValidationError() throws Exception {
    expectValidationError(
        """
        {"meetingTypeId":999,"guestName":"Ada","startsAt":"2026-12-21T08:00:00Z"}
        """,
        "meetingTypeId");

    mockMvc
        .perform(postJson("/api/bookings", "{}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.errors.meetingTypeId").isNotEmpty())
        .andExpect(jsonPath("$.errors.guestName").isNotEmpty());
  }

  @Test
  void rejectsOffGridOutOfWindowWeekendAndPastStarts() throws Exception {
    createMeetingType("Intro call", 30);

    // 08:15 UTC is 09:15 Berlin, off the 30-minute grid.
    expectValidationError(
        """
        {"meetingTypeId":1,"guestName":"Ada","startsAt":"2026-12-21T08:15:00Z"}
        """,
        "startsAt");

    // Today is 2026-12-20 in Berlin, so the window is 2026-12-21..2027-01-03.
    expectValidationError(
        """
        {"meetingTypeId":1,"guestName":"Ada","startsAt":"2027-01-04T08:00:00Z"}
        """,
        "startsAt");
    expectValidationError(
        """
        {"meetingTypeId":1,"guestName":"Ada","startsAt":"2026-12-20T08:00:00Z"}
        """,
        "startsAt");
    expectValidationError(
        """
        {"meetingTypeId":1,"guestName":"Ada","startsAt":"2026-12-26T08:00:00Z"}
        """,
        "startsAt");
    expectValidationError(
        """
        {"meetingTypeId":1,"guestName":"Ada","startsAt":"2026-12-19T08:00:00Z"}
        """,
        "startsAt");

    clock.setInstant(Instant.parse("2026-12-21T07:59:59Z"));
    expectValidationError(
        """
        {"meetingTypeId":1,"guestName":"Ada","startsAt":"2026-12-21T08:00:00Z"}
        """,
        "startsAt");
  }

  @Test
  void rejectsStartsThatWouldEndAfterWorkingHoursAndValidatesDurationGrid() throws Exception {
    createMeetingType("Fifty minutes", 50);

    // Valid grid starts in Berlin: 09:00, 09:50, ..., 16:30. 17:20 ends at 18:10.
    expectValidationError(
        """
        {"meetingTypeId":1,"guestName":"Ada","startsAt":"2026-12-21T16:20:00Z"}
        """,
        "startsAt");

    // 08:50 UTC is 09:50 Berlin, aligned to the 50-minute grid.
    mockMvc
        .perform(
            postJson(
                "/api/bookings",
                """
                {"meetingTypeId":1,"guestName":"Ada","startsAt":"2026-12-21T08:50:00Z"}
                """))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.startsAt").value("2026-12-21T08:50:00Z"))
        .andExpect(jsonPath("$.endsAt").value("2026-12-21T09:40:00Z"));
  }

  @Test
  void acceptsAdjacentBookings() throws Exception {
    createMeetingType("Intro call", 30);

    postBooking(
        """
        {"meetingTypeId":1,"guestName":"Ada","startsAt":"2026-12-21T08:00:00Z"}
        """);
    postBooking(
        """
        {"meetingTypeId":1,"guestName":"Grace","startsAt":"2026-12-21T08:30:00Z"}
        """);

    assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM booking", Long.class))
        .isEqualTo(2);
  }

  @Test
  void rejectsOverlappingBookingsAcrossMeetingTypesWithConflictProblem() throws Exception {
    createMeetingType("Hourly", 60);
    createMeetingType("Half hour", 30);

    postBooking(
        """
        {"meetingTypeId":1,"guestName":"Ada","startsAt":"2026-12-21T08:00:00Z"}
        """);

    expectSlotUnavailable(
        """
        {"meetingTypeId":2,"guestName":"Grace","startsAt":"2026-12-21T08:30:00Z"}
        """);
    expectSlotUnavailable(
        """
        {"meetingTypeId":1,"guestName":"Grace","startsAt":"2026-12-21T08:00:00Z"}
        """);

    assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM booking", Long.class))
        .isEqualTo(1);

    postBooking(
        """
        {"meetingTypeId":2,"guestName":"Grace","startsAt":"2026-12-21T09:00:00Z"}
        """);
    assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM booking", Long.class))
        .isEqualTo(2);
  }

  @Test
  void validationTakesPrecedenceOverOverlapConflict() throws Exception {
    createMeetingType("Intro call", 30);
    postBooking(
        """
        {"meetingTypeId":1,"guestName":"Ada","startsAt":"2026-12-21T08:00:00Z"}
        """);

    expectValidationError(
        """
        {"meetingTypeId":1,"guestName":"   ","startsAt":"2026-12-21T08:00:00Z"}
        """,
        "guestName");
    expectValidationError(
        """
        {"meetingTypeId":999,"guestName":"Grace","startsAt":"2026-12-21T08:00:00Z"}
        """,
        "meetingTypeId");
    expectValidationError(
        """
        {"meetingTypeId":1,"guestName":"Grace","startsAt":"2026-12-21T08:15:00Z"}
        """,
        "startsAt");
    expectValidationError(
        """
        {"meetingTypeId":1,"guestName":"Grace","startsAt":"2027-01-04T08:00:00Z"}
        """,
        "startsAt");

    assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM booking", Long.class))
        .isEqualTo(1);
  }

  @Test
  void doesNotExposeASingleBookingGetEndpoint() throws Exception {
    createMeetingType("Intro call", 30);

    int status =
        mockMvc
            .perform(
                postJson(
                    "/api/bookings",
                    """
                    {"meetingTypeId":1,"guestName":"Ada","startsAt":"2026-12-21T08:00:00Z"}
                    """))
            .andExpect(status().isCreated())
            .andReturn()
            .getResponse()
            .getStatus();
    assertThat(status).isEqualTo(201);

    mockMvc.perform(getPath("/api/bookings/1")).andExpect(status().isNotFound());
  }
}
