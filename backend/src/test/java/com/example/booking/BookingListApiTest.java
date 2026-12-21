package com.example.booking;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.booking.support.ApiIntegrationTest;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class BookingListApiTest extends ApiIntegrationTest {

  private long createMeetingType(String name, int durationMinutes) throws Exception {
    mockMvc
        .perform(
            postJson(
                "/api/meeting-types",
                "{\"name\":\"" + name + "\",\"durationMinutes\":" + durationMinutes + "}"))
        .andExpect(status().isCreated());
    Long id = jdbcTemplate.queryForObject("SELECT MAX(id) FROM meeting_type", Long.class);
    if (id == null) {
      throw new IllegalStateException("Meeting type was not created");
    }
    return id;
  }

  private void createBooking(long meetingTypeId, String guestName, String startsAt)
      throws Exception {
    mockMvc
        .perform(
            postJson(
                "/api/bookings",
                """
                {
                  "meetingTypeId": %d,
                  "guestName": "%s",
                  "startsAt": "%s"
                }
                """
                    .formatted(meetingTypeId, guestName, startsAt)))
        .andExpect(status().isCreated());
  }

  @Test
  void returnsAnEmptyArrayWhenThereAreNoBookings() throws Exception {
    mockMvc
        .perform(getPath("/api/bookings"))
        .andExpect(status().isOk())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
        .andExpect(jsonPath("$").isArray())
        .andExpect(jsonPath("$.length()").value(0));
  }

  @Test
  void listsOnlyFutureBookingsOrderedByStartWithResponseFields() throws Exception {
    long introCallId = createMeetingType("Intro call", 30);
    long deepDiveId = createMeetingType("Deep dive", 60);

    createBooking(introCallId, "Later Guest", "2026-12-23T10:00:00Z");
    createBooking(deepDiveId, "Past Guest", "2026-12-21T08:00:00Z");
    createBooking(deepDiveId, "Early Guest", "2026-12-21T09:00:00Z");
    createBooking(introCallId, "Middle Guest", "2026-12-22T10:00:00Z");

    clock.setInstant(Instant.parse("2026-12-21T08:00:00Z"));

    mockMvc
        .perform(getPath("/api/bookings"))
        .andExpect(status().isOk())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
        .andExpect(jsonPath("$.length()").value(3))
        .andExpect(jsonPath("$[0].id").value(3))
        .andExpect(jsonPath("$[0].meetingTypeId").value(deepDiveId))
        .andExpect(jsonPath("$[0].meetingTypeName").value("Deep dive"))
        .andExpect(jsonPath("$[0].guestName").value("Early Guest"))
        .andExpect(jsonPath("$[0].startsAt").value("2026-12-21T09:00:00Z"))
        .andExpect(jsonPath("$[0].endsAt").value("2026-12-21T10:00:00Z"))
        .andExpect(jsonPath("$[1].id").value(4))
        .andExpect(jsonPath("$[1].meetingTypeId").value(introCallId))
        .andExpect(jsonPath("$[1].meetingTypeName").value("Intro call"))
        .andExpect(jsonPath("$[1].guestName").value("Middle Guest"))
        .andExpect(jsonPath("$[1].startsAt").value("2026-12-22T10:00:00Z"))
        .andExpect(jsonPath("$[1].endsAt").value("2026-12-22T10:30:00Z"))
        .andExpect(jsonPath("$[2].id").value(1))
        .andExpect(jsonPath("$[2].meetingTypeId").value(introCallId))
        .andExpect(jsonPath("$[2].meetingTypeName").value("Intro call"))
        .andExpect(jsonPath("$[2].guestName").value("Later Guest"))
        .andExpect(jsonPath("$[2].startsAt").value("2026-12-23T10:00:00Z"))
        .andExpect(jsonPath("$[2].endsAt").value("2026-12-23T10:30:00Z"));
  }

  @Test
  void breaksStartTimeTiesByIdAscending() throws Exception {
    long meetingTypeId = createMeetingType("Intro call", 30);

    createBooking(meetingTypeId, "First Created", "2026-12-21T10:00:00Z");
    createBooking(meetingTypeId, "Second Created", "2026-12-21T09:00:00Z");

    jdbcTemplate.update(
        "UPDATE booking SET starts_at = ?, ends_at = ? WHERE id = ?",
        OffsetDateTime.ofInstant(Instant.parse("2026-12-21T09:00:00Z"), ZoneOffset.UTC),
        OffsetDateTime.ofInstant(Instant.parse("2026-12-21T09:30:00Z"), ZoneOffset.UTC),
        1L);

    mockMvc
        .perform(getPath("/api/bookings"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(2))
        .andExpect(jsonPath("$[0].id").value(1))
        .andExpect(jsonPath("$[1].id").value(2));
  }
}
