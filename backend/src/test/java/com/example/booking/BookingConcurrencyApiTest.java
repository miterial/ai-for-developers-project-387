package com.example.booking;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.booking.support.TestClock;
import com.example.booking.support.TestClockConfig;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@Import(TestClockConfig.class)
class BookingConcurrencyApiTest {

  private static final ObjectMapper MAPPER = new ObjectMapper();

  @Value("${local.server.port}")
  int port;

  @Autowired JdbcTemplate jdbcTemplate;

  @Autowired TestClock clock;

  private final HttpClient httpClient =
      HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

  @BeforeEach
  void resetState() {
    jdbcTemplate.execute("DELETE FROM booking");
    jdbcTemplate.execute("ALTER TABLE booking ALTER COLUMN id RESTART WITH 1");
    jdbcTemplate.execute("DELETE FROM meeting_type");
    jdbcTemplate.execute("ALTER TABLE meeting_type ALTER COLUMN id RESTART WITH 1");
    clock.setInstant(Instant.parse("2026-12-20T10:00:00Z"));
  }

  private HttpResponse<String> post(String path, String json) throws Exception {
    HttpRequest request =
        HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
            .timeout(Duration.ofSeconds(20))
            .header("Content-Type", MediaType.APPLICATION_JSON_VALUE)
            .POST(HttpRequest.BodyPublishers.ofString(json))
            .build();
    return httpClient.send(request, HttpResponse.BodyHandlers.ofString());
  }

  private long createMeetingType(String name, int durationMinutes) throws Exception {
    HttpResponse<String> response =
        post(
            "/api/meeting-types",
            "{\"name\":\"" + name + "\",\"durationMinutes\":" + durationMinutes + "}");
    assertThat(response.statusCode()).isEqualTo(201);
    return MAPPER.readTree(response.body()).get("id").asLong();
  }

  @Test
  void concurrentOverlappingRequestsCommitExactlyOneBooking() throws Exception {
    long thirtyMinuteType = createMeetingType("Half hour", 30);
    long hourlyType = createMeetingType("Hourly", 60);
    int attempts = 4;
    CyclicBarrier barrier = new CyclicBarrier(attempts);
    ExecutorService executor = Executors.newFixedThreadPool(attempts);
    try {
      List<Future<HttpResponse<String>>> futures = new ArrayList<>();
      for (int index = 0; index < attempts; index++) {
        long meetingTypeId = index % 2 == 0 ? thirtyMinuteType : hourlyType;
        String body =
            """
            {
              "meetingTypeId": %d,
              "guestName": "Guest %d",
              "startsAt": "2026-12-21T08:00:00Z"
            }
            """
                .formatted(meetingTypeId, index);
        futures.add(
            executor.submit(() -> {
              barrier.await();
              return post("/api/bookings", body);
            }));
      }

      List<HttpResponse<String>> responses = new ArrayList<>();
      for (Future<HttpResponse<String>> future : futures) {
        responses.add(future.get());
      }

      long created = responses.stream().filter(response -> response.statusCode() == 201).count();
      long conflicts = responses.stream().filter(response -> response.statusCode() == 409).count();
      assertThat(created).isEqualTo(1);
      assertThat(conflicts).isEqualTo(attempts - 1);

      for (HttpResponse<String> response : responses) {
        if (response.statusCode() == 409) {
          assertThat(response.headers().firstValue("Content-Type").orElse(""))
              .startsWith(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
          JsonNode problem = MAPPER.readTree(response.body());
          assertThat(problem.get("code").asText()).isEqualTo("slot_unavailable");
          assertThat(problem.get("title").asText()).isEqualTo("Slot unavailable");
          assertThat(problem.get("detail").asText())
              .isEqualTo("This slot has just been booked. Please choose another free slot.");
        }
      }

      assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM booking", Long.class))
          .isEqualTo(1);
    } finally {
      executor.shutdownNow();
    }
  }
}
