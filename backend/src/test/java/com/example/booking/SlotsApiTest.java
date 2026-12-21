package com.example.booking;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.booking.support.ApiIntegrationTest;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

class SlotsApiTest extends ApiIntegrationTest {

  private static final ObjectMapper MAPPER = new ObjectMapper();

  private void createMeetingType(String name, int durationMinutes) throws Exception {
    mockMvc
        .perform(
            postJson(
                "/api/meeting-types",
                "{\"name\":\"" + name + "\",\"durationMinutes\":" + durationMinutes + "}"))
        .andExpect(status().isCreated());
  }

  @Test
  void returnsFourteenBerlinDaysWithHourlySlotsOnWeekdays() throws Exception {
    createMeetingType("Hourly", 60);

    mockMvc
        .perform(getPath("/api/meeting-types/1/slots"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.timeZone").value("Europe/Berlin"))
        .andExpect(jsonPath("$.days", hasSize(14)))
        .andExpect(jsonPath("$.days[0].date").value("2026-12-21"))
        .andExpect(jsonPath("$.days[0].slots", hasSize(9)))
        .andExpect(jsonPath("$.days[0].slots[0].startsAt").value("2026-12-21T08:00:00Z"))
        .andExpect(jsonPath("$.days[0].slots[0].endsAt").value("2026-12-21T09:00:00Z"))
        .andExpect(jsonPath("$.days[0].slots[8].startsAt").value("2026-12-21T16:00:00Z"))
        .andExpect(jsonPath("$.days[0].slots[8].endsAt").value("2026-12-21T17:00:00Z"))
        .andExpect(jsonPath("$.days[4].date").value("2026-12-25"))
        .andExpect(jsonPath("$.days[4].slots", hasSize(9)))
        .andExpect(jsonPath("$.days[5].date").value("2026-12-26"))
        .andExpect(jsonPath("$.days[5].slots", hasSize(0)))
        .andExpect(jsonPath("$.days[6].date").value("2026-12-27"))
        .andExpect(jsonPath("$.days[6].slots", hasSize(0)))
        .andExpect(jsonPath("$.days[7].date").value("2026-12-28"))
        .andExpect(jsonPath("$.days[7].slots", hasSize(9)))
        .andExpect(jsonPath("$.days[11].date").value("2027-01-01"))
        .andExpect(jsonPath("$.days[11].slots", hasSize(9)))
        .andExpect(jsonPath("$.days[12].date").value("2027-01-02"))
        .andExpect(jsonPath("$.days[12].slots", hasSize(0)))
        .andExpect(jsonPath("$.days[13].date").value("2027-01-03"))
        .andExpect(jsonPath("$.days[13].slots", hasSize(0)));
  }

  @Test
  void dropsTheTailWhenTheDurationDoesNotDivideTheWorkingDay() throws Exception {
    createMeetingType("Fifty minutes", 50);

    mockMvc
        .perform(getPath("/api/meeting-types/1/slots"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.days[0].slots", hasSize(10)))
        .andExpect(jsonPath("$.days[0].slots[0].startsAt").value("2026-12-21T08:00:00Z"))
        .andExpect(jsonPath("$.days[0].slots[0].endsAt").value("2026-12-21T08:50:00Z"))
        .andExpect(jsonPath("$.days[0].slots[9].startsAt").value("2026-12-21T15:30:00Z"))
        .andExpect(jsonPath("$.days[0].slots[9].endsAt").value("2026-12-21T16:20:00Z"));
  }

  @Test
  void generatesASingleSlotForTheFullWorkingDayDuration() throws Exception {
    createMeetingType("All day", 540);

    mockMvc
        .perform(getPath("/api/meeting-types/1/slots"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.days[0].slots", hasSize(1)))
        .andExpect(jsonPath("$.days[0].slots[0].startsAt").value("2026-12-21T08:00:00Z"))
        .andExpect(jsonPath("$.days[0].slots[0].endsAt").value("2026-12-21T17:00:00Z"));
  }

  @Test
  void returnsSlotsChronologicallyWithUtcInstants() throws Exception {
    createMeetingType("Quarter hour", 15);

    MvcResult result =
        mockMvc
            .perform(getPath("/api/meeting-types/1/slots"))
            .andExpect(status().isOk())
            .andReturn();
    JsonNode body = MAPPER.readTree(result.getResponse().getContentAsString());
    JsonNode slots = body.get("days").get(0).get("slots");

    Instant previous = null;
    for (JsonNode slot : slots) {
      Instant startsAt = Instant.parse(slot.get("startsAt").asText());
      Instant endsAt = Instant.parse(slot.get("endsAt").asText());
      if (previous != null) {
        org.assertj.core.api.Assertions.assertThat(startsAt).isAfter(previous);
      }
      org.assertj.core.api.Assertions.assertThat(endsAt).isAfter(startsAt);
      previous = startsAt;
    }
    org.assertj.core.api.Assertions.assertThat(slots).hasSize(36);
  }

  @Test
  void keepsTheBerlinWorkingWindowAcrossSpringDst() throws Exception {
    clock.setInstant(Instant.parse("2026-03-25T10:00:00Z"));
    createMeetingType("Hourly", 60);

    mockMvc
        .perform(getPath("/api/meeting-types/1/slots"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.days[0].date").value("2026-03-26"))
        .andExpect(jsonPath("$.days[1].date").value("2026-03-27"))
        .andExpect(jsonPath("$.days[1].slots[0].startsAt").value("2026-03-27T08:00:00Z"))
        .andExpect(jsonPath("$.days[1].slots[0].endsAt").value("2026-03-27T09:00:00Z"))
        .andExpect(jsonPath("$.days[3].date").value("2026-03-29"))
        .andExpect(jsonPath("$.days[3].slots", hasSize(0)))
        .andExpect(jsonPath("$.days[4].date").value("2026-03-30"))
        .andExpect(jsonPath("$.days[4].slots[0].startsAt").value("2026-03-30T07:00:00Z"))
        .andExpect(jsonPath("$.days[4].slots[0].endsAt").value("2026-03-30T08:00:00Z"))
        .andExpect(jsonPath("$.days[4].slots[8].startsAt").value("2026-03-30T15:00:00Z"))
        .andExpect(jsonPath("$.days[4].slots[8].endsAt").value("2026-03-30T16:00:00Z"));
  }

  @Test
  void keepsTheBerlinWorkingWindowAcrossFallDst() throws Exception {
    clock.setInstant(Instant.parse("2026-10-21T10:00:00Z"));
    createMeetingType("Hourly", 60);

    mockMvc
        .perform(getPath("/api/meeting-types/1/slots"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.days[0].date").value("2026-10-22"))
        .andExpect(jsonPath("$.days[1].date").value("2026-10-23"))
        .andExpect(jsonPath("$.days[1].slots[0].startsAt").value("2026-10-23T07:00:00Z"))
        .andExpect(jsonPath("$.days[1].slots[0].endsAt").value("2026-10-23T08:00:00Z"))
        .andExpect(jsonPath("$.days[3].date").value("2026-10-25"))
        .andExpect(jsonPath("$.days[3].slots", hasSize(0)))
        .andExpect(jsonPath("$.days[4].date").value("2026-10-26"))
        .andExpect(jsonPath("$.days[4].slots[0].startsAt").value("2026-10-26T08:00:00Z"))
        .andExpect(jsonPath("$.days[4].slots[0].endsAt").value("2026-10-26T09:00:00Z"))
        .andExpect(jsonPath("$.days[4].slots[8].startsAt").value("2026-10-26T16:00:00Z"))
        .andExpect(jsonPath("$.days[4].slots[8].endsAt").value("2026-10-26T17:00:00Z"));
  }

  @Test
  void derivesTodayFromBerlinAndStartsWindowTomorrow() throws Exception {
    clock.setInstant(Instant.parse("2026-12-20T22:59:59Z"));
    createMeetingType("Hourly", 60);

    mockMvc
        .perform(getPath("/api/meeting-types/1/slots"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.days[0].date").value("2026-12-21"));

    clock.setInstant(Instant.parse("2026-12-20T23:00:00Z"));

    mockMvc
        .perform(getPath("/api/meeting-types/1/slots"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.days[0].date").value("2026-12-22"));
  }

  private void createBooking(String json) throws Exception {
    mockMvc.perform(postJson("/api/bookings", json)).andExpect(status().isCreated());
  }

  @Test
  void excludesOccupiedSlotsAndKeepsAdjacentSlotsAvailable() throws Exception {
    createMeetingType("Half hour", 30);
    createBooking(
        """
        {"meetingTypeId":1,"guestName":"Ada","startsAt":"2026-12-21T08:00:00Z"}
        """);

    mockMvc
        .perform(getPath("/api/meeting-types/1/slots"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.days[0].slots", hasSize(17)))
        .andExpect(jsonPath("$.days[0].slots[0].startsAt").value("2026-12-21T08:30:00Z"))
        .andExpect(jsonPath("$.days[0].slots[0].endsAt").value("2026-12-21T09:00:00Z"));

    createBooking(
        """
        {"meetingTypeId":1,"guestName":"Grace","startsAt":"2026-12-21T08:30:00Z"}
        """);

    mockMvc
        .perform(getPath("/api/meeting-types/1/slots"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.days[0].slots", hasSize(16)))
        .andExpect(jsonPath("$.days[0].slots[0].startsAt").value("2026-12-21T09:00:00Z"))
        .andExpect(jsonPath("$.days[0].slots[0].endsAt").value("2026-12-21T09:30:00Z"));
  }

  @Test
  void excludesSlotsOverlappingBookingsOfOtherMeetingTypes() throws Exception {
    createMeetingType("Hourly", 60);
    createMeetingType("Half hour", 30);
    createBooking(
        """
        {"meetingTypeId":1,"guestName":"Ada","startsAt":"2026-12-21T08:00:00Z"}
        """);

    mockMvc
        .perform(getPath("/api/meeting-types/2/slots"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.days[0].slots", hasSize(16)))
        .andExpect(jsonPath("$.days[0].slots[0].startsAt").value("2026-12-21T09:00:00Z"))
        .andExpect(jsonPath("$.days[0].slots[0].endsAt").value("2026-12-21T09:30:00Z"));

    mockMvc
        .perform(getPath("/api/meeting-types/1/slots"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.days[0].slots", hasSize(8)))
        .andExpect(jsonPath("$.days[0].slots[0].startsAt").value("2026-12-21T09:00:00Z"))
        .andExpect(jsonPath("$.days[0].slots[0].endsAt").value("2026-12-21T10:00:00Z"));
  }

  @Test
  void refreshesSlotsAfterAConflict() throws Exception {
    createMeetingType("Half hour", 30);
    createBooking(
        """
        {"meetingTypeId":1,"guestName":"Ada","startsAt":"2026-12-21T08:00:00Z"}
        """);

    mockMvc
        .perform(
            postJson(
                "/api/bookings",
                """
                {"meetingTypeId":1,"guestName":"Grace","startsAt":"2026-12-21T08:00:00Z"}
                """))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("slot_unavailable"));

    mockMvc
        .perform(getPath("/api/meeting-types/1/slots"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.days[0].slots", hasSize(17)))
        .andExpect(jsonPath("$.days[0].slots[0].startsAt").value("2026-12-21T08:30:00Z"));
  }

  @Test
  void returnsNotFoundForUnknownMeetingTypeSlots() throws Exception {
    mockMvc
        .perform(getPath("/api/meeting-types/999/slots"))
        .andExpect(status().isNotFound())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
        .andExpect(jsonPath("$.code").value("meeting_type_not_found"))
        .andExpect(jsonPath("$.title").value("Meeting type not found"))
        .andExpect(jsonPath("$.detail").value("Meeting type not found"));
  }
}
