package com.example.booking;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.booking.support.OpenApiContract;
import com.example.booking.support.TestClock;
import com.example.booking.support.TestClockConfig;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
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
class ContractConformanceTest {

  private static final ObjectMapper MAPPER = new ObjectMapper();
  private static final OpenApiContract CONTRACT = OpenApiContract.load();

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

  @Test
  void contractDocumentDefinesTheOperationsCoveredByConformanceScenarios() {
    assertThat(CONTRACT.operationIds())
        .containsExactlyInAnyOrder(
            "listMeetingTypes",
            "createMeetingType",
            "getMeetingType",
            "getMeetingTypeSlots",
            "createBooking",
            "listBookings");
  }

  @Test
  void meetingTypesListCreateAndGetConformToContract() throws Exception {
    JsonNode emptyList =
        assertResponse(get("/api/meeting-types"), "get", "/api/meeting-types", 200);
    assertThat(emptyList.isArray()).isTrue();
    assertThat(emptyList).isEmpty();

    HttpResponse<String> createResponse =
        post(
            "/api/meeting-types",
            """
            {
              "name": "  Intro call  ",
              "description": "A short hello",
              "durationMinutes": 30
            }
            """);
    JsonNode created = assertResponse(createResponse, "post", "/api/meeting-types", 201);
    assertThat(createResponse.headers().firstValue("Location")).contains("/api/meeting-types/1");
    assertThat(created.get("id").asLong()).isEqualTo(1);
    assertThat(created.get("name").asText()).isEqualTo("Intro call");
    assertThat(created.get("description").asText()).isEqualTo("A short hello");
    assertThat(created.get("durationMinutes").asInt()).isEqualTo(30);

    HttpResponse<String> getResponse = get("/api/meeting-types/1");
    JsonNode fetched = assertResponse(getResponse, "get", "/api/meeting-types/{id}", 200);
    assertThat(fetched).isEqualTo(created);

    JsonNode list = assertResponse(get("/api/meeting-types"), "get", "/api/meeting-types", 200);
    assertThat(list.isArray()).isTrue();
    assertThat(list).hasSize(1);
    assertThat(list.get(0)).isEqualTo(created);
  }

  @Test
  void meetingTypeValidationAndNotFoundErrorsConformToContract() throws Exception {
    JsonNode validationProblem =
        assertResponse(
            post(
                "/api/meeting-types",
                """
                {"name":"   ","durationMinutes":0}
                """),
            "post",
            "/api/meeting-types",
            400);
    assertThat(validationProblem.get("code").asText()).isEqualTo("validation_failed");
    assertThat(validationProblem.get("title").asText()).isEqualTo("Validation failed");
    assertThat(validationProblem.get("detail").asText()).isEqualTo("Request validation failed");
    assertThat(validationProblem.get("status").asInt()).isEqualTo(400);
    assertThat(validationProblem.get("errors").get("name").asText()).isNotBlank();
    assertThat(validationProblem.get("errors").get("durationMinutes").asText()).isNotBlank();

    JsonNode unknownFieldProblem =
        assertResponse(
            post(
                "/api/meeting-types",
                """
                {"name":"Intro call","durationMinutes":30,"extra":true}
                """),
            "post",
            "/api/meeting-types",
            400);
    assertThat(unknownFieldProblem.get("code").asText()).isEqualTo("validation_failed");
    assertThat(
            unknownFieldProblem.get("errors") == null
                || unknownFieldProblem.get("errors").isEmpty())
        .isTrue();

    JsonNode notFoundProblem =
        assertResponse(get("/api/meeting-types/999"), "get", "/api/meeting-types/{id}", 404);
    assertThat(notFoundProblem.get("code").asText()).isEqualTo("meeting_type_not_found");
    assertThat(notFoundProblem.get("title").asText()).isEqualTo("Meeting type not found");
    assertThat(notFoundProblem.get("detail").asText()).isEqualTo("Meeting type not found");
    assertThat(notFoundProblem.get("status").asInt()).isEqualTo(404);

    JsonNode invalidIdProblem =
        assertResponse(
            get("/api/meeting-types/not-a-number"), "get", "/api/meeting-types/{id}", 400);
    assertThat(invalidIdProblem.get("code").asText()).isEqualTo("validation_failed");
  }

  @Test
  void slotsConformToContract() throws Exception {
    createMeetingType("Half hour", 30);

    JsonNode slotCalendar =
        assertResponse(
            get("/api/meeting-types/1/slots"), "get", "/api/meeting-types/{id}/slots", 200);
    assertThat(slotCalendar.get("timeZone").asText()).isEqualTo("Europe/Berlin");
    assertThat(slotCalendar.get("days")).hasSize(14);
    assertThat(slotCalendar.get("days").get(0).get("date").asText()).isEqualTo("2026-12-21");
    assertThat(slotCalendar.get("days").get(0).get("slots")).isNotEmpty();

    JsonNode notFoundProblem =
        assertResponse(
            get("/api/meeting-types/999/slots"), "get", "/api/meeting-types/{id}/slots", 404);
    assertThat(notFoundProblem.get("code").asText()).isEqualTo("meeting_type_not_found");
    assertThat(notFoundProblem.get("title").asText()).isEqualTo("Meeting type not found");
    assertThat(notFoundProblem.get("detail").asText()).isEqualTo("Meeting type not found");
  }

  @Test
  void bookingCreationValidationAndConflictConformToContract() throws Exception {
    createMeetingType("Intro call", 30);

    HttpResponse<String> createResponse =
        post(
            "/api/bookings",
            """
            {
              "meetingTypeId": 1,
              "guestName": "  Ada Lovelace  ",
              "startsAt": "2026-12-21T10:00:00+02:00"
            }
            """);
    JsonNode created = assertResponse(createResponse, "post", "/api/bookings", 201);
    assertThat(createResponse.headers().firstValue("Location")).contains("/api/bookings/1");
    assertThat(created.get("id").asLong()).isEqualTo(1);
    assertThat(created.get("meetingTypeId").asLong()).isEqualTo(1);
    assertThat(created.get("meetingTypeName").asText()).isEqualTo("Intro call");
    assertThat(created.get("guestName").asText()).isEqualTo("Ada Lovelace");
    assertThat(created.get("startsAt").asText()).isEqualTo("2026-12-21T08:00:00Z");
    assertThat(created.get("endsAt").asText()).isEqualTo("2026-12-21T08:30:00Z");

    JsonNode validationProblem =
        assertResponse(post("/api/bookings", "{}"), "post", "/api/bookings", 400);
    assertThat(validationProblem.get("code").asText()).isEqualTo("validation_failed");
    assertThat(validationProblem.get("title").asText()).isEqualTo("Validation failed");
    assertThat(validationProblem.get("detail").asText()).isEqualTo("Request validation failed");
    assertThat(validationProblem.get("errors").get("meetingTypeId").asText()).isNotBlank();
    assertThat(validationProblem.get("errors").get("guestName").asText()).isNotBlank();
    assertThat(validationProblem.get("errors").get("startsAt").asText()).isNotBlank();

    JsonNode fieldProblem =
        assertResponse(
            post(
                "/api/bookings",
                """
                {
                  "meetingTypeId": 999,
                  "guestName": "  Grace Hopper  ",
                  "startsAt": "2026-12-21T08:00:00Z"
                }
                """),
            "post",
            "/api/bookings",
            400);
    assertThat(fieldProblem.get("code").asText()).isEqualTo("validation_failed");
    assertThat(fieldProblem.get("errors").get("meetingTypeId").asText()).isNotBlank();

    JsonNode startProblem =
        assertResponse(
            post(
                "/api/bookings",
                """
                {
                  "meetingTypeId": 1,
                  "guestName": "Grace Hopper",
                  "startsAt": "2026-12-21T08:15:00Z"
                }
                """),
            "post",
            "/api/bookings",
            400);
    assertThat(startProblem.get("code").asText()).isEqualTo("validation_failed");
    assertThat(startProblem.get("errors").get("startsAt").asText()).isNotBlank();

    JsonNode conflictProblem =
        assertResponse(
            post(
                "/api/bookings",
                """
                {
                  "meetingTypeId": 1,
                  "guestName": "Grace Hopper",
                  "startsAt": "2026-12-21T08:00:00Z"
                }
                """),
            "post",
            "/api/bookings",
            409);
    assertThat(conflictProblem.get("code").asText()).isEqualTo("slot_unavailable");
    assertThat(conflictProblem.get("title").asText()).isEqualTo("Slot unavailable");
    assertThat(conflictProblem.get("detail").asText())
        .isEqualTo("This slot has just been booked. Please choose another free slot.");
    assertThat(conflictProblem.get("status").asInt()).isEqualTo(409);
  }

  @Test
  void nonJsonWriteRequestsReturnUnsupportedMediaTypeProblemConformingToContract()
      throws Exception {
    createMeetingType("Intro call", 30);

    for (String path : new String[] {"/api/meeting-types", "/api/bookings"}) {
      JsonNode problem =
          assertResponse(
              postWithContentType(path, MediaType.TEXT_PLAIN_VALUE, "plain text body"),
              "post",
              path,
              415);
      assertThat(problem.get("code").asText()).isEqualTo("unsupported_media_type");
      assertThat(problem.get("title").asText()).isEqualTo("Unsupported media type");
      assertThat(problem.get("detail").asText()).isEqualTo("Content-Type must be application/json");
      assertThat(problem.get("status").asInt()).isEqualTo(415);
    }
  }

  @Test
  void bookingListConformsToContract() throws Exception {
    JsonNode emptyList = assertResponse(get("/api/bookings"), "get", "/api/bookings", 200);
    assertThat(emptyList.isArray()).isTrue();
    assertThat(emptyList).isEmpty();

    createMeetingType("Intro call", 30);
    createBooking(1, "Later Guest", "2026-12-22T08:00:00Z");
    createBooking(1, "Earlier Guest", "2026-12-21T08:00:00Z");

    JsonNode bookings = assertResponse(get("/api/bookings"), "get", "/api/bookings", 200);
    assertThat(bookings.isArray()).isTrue();
    assertThat(bookings).hasSize(2);
    assertThat(bookings.get(0).get("guestName").asText()).isEqualTo("Earlier Guest");
    assertThat(bookings.get(0).get("startsAt").asText()).isEqualTo("2026-12-21T08:00:00Z");
    assertThat(bookings.get(1).get("guestName").asText()).isEqualTo("Later Guest");
    assertThat(bookings.get(1).get("startsAt").asText()).isEqualTo("2026-12-22T08:00:00Z");
  }

  private void createMeetingType(String name, int durationMinutes) throws Exception {
    assertResponse(
        post(
            "/api/meeting-types",
            """
            {"name":"%s","durationMinutes":%d}
            """
                .formatted(name, durationMinutes)),
        "post",
        "/api/meeting-types",
        201);
  }

  private void createBooking(long meetingTypeId, String guestName, String startsAt)
      throws Exception {
    assertResponse(
        post(
            "/api/bookings",
            """
            {
              "meetingTypeId": %d,
              "guestName": "%s",
              "startsAt": "%s"
            }
            """
                .formatted(meetingTypeId, guestName, startsAt)),
        "post",
        "/api/bookings",
        201);
  }

  private JsonNode assertResponse(
      HttpResponse<String> response, String method, String pathTemplate, int expectedStatus) {
    assertThat(response.statusCode())
        .as("%s %s status code, body: %s", method, pathTemplate, response.body())
        .isEqualTo(expectedStatus);
    CONTRACT.assertResponseConforms(
        method, pathTemplate, response.statusCode(), headersOf(response), response.body());
    return MAPPER.readTree(response.body());
  }

  private HttpResponse<String> get(String path) throws Exception {
    return send("GET", path, null);
  }

  private HttpResponse<String> post(String path, String body) throws Exception {
    return send("POST", path, MediaType.APPLICATION_JSON_VALUE, body);
  }

  private HttpResponse<String> postWithContentType(String path, String contentType, String body)
      throws Exception {
    return send("POST", path, contentType, body);
  }

  private HttpResponse<String> send(String method, String path, String body) throws Exception {
    return send(method, path, MediaType.APPLICATION_JSON_VALUE, body);
  }

  private HttpResponse<String> send(String method, String path, String contentType, String body)
      throws Exception {
    HttpRequest.Builder request =
        HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
            .timeout(Duration.ofSeconds(20));
    if (body != null) {
      request
          .header("Content-Type", contentType)
          .method(method, HttpRequest.BodyPublishers.ofString(body));
    } else {
      request.method(method, HttpRequest.BodyPublishers.noBody());
    }
    return httpClient.send(request.build(), HttpResponse.BodyHandlers.ofString());
  }

  private Map<String, String> headersOf(HttpResponse<String> response) {
    Map<String, String> headers = new HashMap<>();
    response
        .headers()
        .map()
        .forEach((name, values) -> {
          if (!values.isEmpty()) {
            headers.put(name.toLowerCase(Locale.ROOT), values.getFirst());
          }
        });
    return headers;
  }
}
