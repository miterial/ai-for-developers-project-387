package com.example.booking;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.booking.support.TestClockConfig;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

class PersistenceRestartTest {

  @TempDir Path tempDir;

  @Test
  void keepsMeetingTypesOwnerSeedAndBookingsAcrossRestarts() throws Exception {
    String url = databaseUrl();

    try (ConfigurableApplicationContext context = start(url)) {
      MockMvc mockMvc = mockMvc(context);
      createMeetingType(mockMvc, "Intro call", "A short hello", 30);
      assertThat(ownerCount(context)).isEqualTo(1);

      mockMvc
          .perform(
              postJson(
                  "/api/bookings",
                  """
                  {
                    "meetingTypeId": 1,
                    "guestName": "  Ada Lovelace  ",
                    "startsAt": "2026-12-21T08:00:00Z"
                  }
                  """))
          .andExpect(status().isCreated())
          .andExpect(header().string("Location", "/api/bookings/1"))
          .andExpect(jsonPath("$.id").value(1))
          .andExpect(jsonPath("$.meetingTypeName").value("Intro call"))
          .andExpect(jsonPath("$.guestName").value("Ada Lovelace"))
          .andExpect(jsonPath("$.startsAt").value("2026-12-21T08:00:00Z"))
          .andExpect(jsonPath("$.endsAt").value("2026-12-21T08:30:00Z"));
    }

    try (ConfigurableApplicationContext context = start(url)) {
      MockMvc mockMvc = mockMvc(context);
      assertThat(ownerCount(context)).isEqualTo(1);
      JdbcTemplate jdbcTemplate = context.getBean(JdbcTemplate.class);
      assertThat(
              jdbcTemplate.queryForObject(
                  "SELECT display_name FROM calendar_owner WHERE id = 1", String.class))
          .isEqualTo("Calendar owner");

      mockMvc
          .perform(get("/api/meeting-types"))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.length()").value(1))
          .andExpect(jsonPath("$[0].id").value(1))
          .andExpect(jsonPath("$[0].name").value("Intro call"))
          .andExpect(jsonPath("$[0].description").value("A short hello"))
          .andExpect(jsonPath("$[0].durationMinutes").value(30));

      mockMvc
          .perform(get("/api/bookings"))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.length()").value(1))
          .andExpect(jsonPath("$[0].id").value(1))
          .andExpect(jsonPath("$[0].meetingTypeId").value(1))
          .andExpect(jsonPath("$[0].meetingTypeName").value("Intro call"))
          .andExpect(jsonPath("$[0].guestName").value("Ada Lovelace"))
          .andExpect(jsonPath("$[0].startsAt").value("2026-12-21T08:00:00Z"))
          .andExpect(jsonPath("$[0].endsAt").value("2026-12-21T08:30:00Z"));

      createMeetingType(mockMvc, "Follow-up", null, 45);
      mockMvc
          .perform(
              postJson(
                  "/api/bookings",
                  """
                  {
                    "meetingTypeId": 2,
                    "guestName": "Grace Hopper",
                    "startsAt": "2026-12-21T08:45:00Z"
                  }
                  """))
          .andExpect(status().isCreated())
          .andExpect(header().string("Location", "/api/bookings/2"))
          .andExpect(jsonPath("$.id").value(2));
    }

    try (ConfigurableApplicationContext context = start(url)) {
      MockMvc mockMvc = mockMvc(context);
      assertThat(ownerCount(context)).isEqualTo(1);

      mockMvc
          .perform(get("/api/meeting-types"))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.length()").value(2))
          .andExpect(jsonPath("$[1].id").value(2))
          .andExpect(jsonPath("$[1].name").value("Follow-up"))
          .andExpect(jsonPath("$[1].description").doesNotExist())
          .andExpect(jsonPath("$[1].durationMinutes").value(45));

      mockMvc
          .perform(get("/api/bookings"))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.length()").value(2))
          .andExpect(jsonPath("$[0].id").value(1))
          .andExpect(jsonPath("$[0].guestName").value("Ada Lovelace"))
          .andExpect(jsonPath("$[1].id").value(2))
          .andExpect(jsonPath("$[1].meetingTypeName").value("Follow-up"))
          .andExpect(jsonPath("$[1].guestName").value("Grace Hopper"));
    }
  }

  private MockMvc mockMvc(ConfigurableApplicationContext context) {
    return MockMvcBuilders.webAppContextSetup((WebApplicationContext) context).build();
  }

  private void createMeetingType(
      MockMvc mockMvc, String name, String description, int durationMinutes) throws Exception {
    String descriptionJson = description == null ? "null" : "\"" + description + "\"";
    mockMvc
        .perform(
            postJson(
                "/api/meeting-types",
                """
                {"name":"%s","description":%s,"durationMinutes":%d}
                """
                    .formatted(name, descriptionJson, durationMinutes)))
        .andExpect(status().isCreated());
  }

  private MockHttpServletRequestBuilder postJson(String path, String json) {
    return post(path).contentType(MediaType.APPLICATION_JSON).content(json);
  }

  private long ownerCount(ConfigurableApplicationContext context) {
    Long count =
        context
            .getBean(JdbcTemplate.class)
            .queryForObject("SELECT COUNT(*) FROM calendar_owner", Long.class);
    return count == null ? 0 : count;
  }

  private String databaseUrl() {
    return "jdbc:h2:file:"
        + tempDir.resolve("booking").toAbsolutePath().toString().replace('\\', '/')
        + ";LOCK_TIMEOUT=10000";
  }

  private ConfigurableApplicationContext start(String url) {
    return new SpringApplicationBuilder(BookingApplication.class, TestClockConfig.class)
        .web(WebApplicationType.SERVLET)
        .run(
            "--spring.datasource.url=" + url,
            "--server.port=0",
            "--spring.main.banner-mode=off",
            "--logging.level.root=WARN");
  }
}
