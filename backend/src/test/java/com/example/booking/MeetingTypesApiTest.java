package com.example.booking;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.booking.support.ApiIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class MeetingTypesApiTest extends ApiIntegrationTest {

  @Test
  void createsAndReturnsAMeetingType() throws Exception {
    mockMvc
        .perform(
            postJson(
                "/api/meeting-types",
                """
                {"name":"Intro call","description":"A short hello","durationMinutes":30}
                """))
        .andExpect(status().isCreated())
        .andExpect(header().string("Location", "/api/meeting-types/1"))
        .andExpect(jsonPath("$.id").value(1))
        .andExpect(jsonPath("$.name").value("Intro call"))
        .andExpect(jsonPath("$.description").value("A short hello"))
        .andExpect(jsonPath("$.durationMinutes").value(30));

    mockMvc
        .perform(getPath("/api/meeting-types/1"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(1))
        .andExpect(jsonPath("$.name").value("Intro call"))
        .andExpect(jsonPath("$.description").value("A short hello"))
        .andExpect(jsonPath("$.durationMinutes").value(30));
  }

  @Test
  void returnsAnEmptyListWhenThereAreNoMeetingTypes() throws Exception {
    mockMvc
        .perform(getPath("/api/meeting-types"))
        .andExpect(status().isOk())
        .andExpect(content().json("[]", true));
  }

  @Test
  void trimsInputAllowsDuplicateNamesAndListsInCreationOrder() throws Exception {
    mockMvc
        .perform(
            postJson(
                "/api/meeting-types",
                """
                {"name":"  Intro call  ","description":"   ","durationMinutes":1}
                """))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.name").value("Intro call"))
        .andExpect(jsonPath("$.description").value(nullValue()));

    mockMvc
        .perform(
            postJson(
                "/api/meeting-types",
                """
                {"name":"Intro call","description":"  Second  ","durationMinutes":540}
                """))
        .andExpect(status().isCreated())
        .andExpect(header().string("Location", "/api/meeting-types/2"))
        .andExpect(jsonPath("$.id").value(2))
        .andExpect(jsonPath("$.description").value("Second"));

    mockMvc
        .perform(getPath("/api/meeting-types"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(2)))
        .andExpect(jsonPath("$[*].id", contains(1, 2)))
        .andExpect(jsonPath("$[0].name").value("Intro call"))
        .andExpect(jsonPath("$[0].durationMinutes").value(1))
        .andExpect(jsonPath("$[1].name").value("Intro call"))
        .andExpect(jsonPath("$[1].durationMinutes").value(540));
  }

  @Test
  void acceptsBoundaryLengths() throws Exception {
    String name = "a".repeat(200);
    String description = "b".repeat(2000);

    mockMvc
        .perform(
            postJson(
                "/api/meeting-types",
                "{\"name\":\""
                    + name
                    + "\",\"description\":\""
                    + description
                    + "\",\"durationMinutes\":30}"))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.name").value(name))
        .andExpect(jsonPath("$.description").value(description));
  }

  @Test
  void rejectsMissingAndInvalidFieldsWithValidationProblem() throws Exception {
    mockMvc
        .perform(
            postJson(
                "/api/meeting-types",
                """
                {"name":"   ","description":"ok","durationMinutes":0}
                """))
        .andExpect(status().isBadRequest())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
        .andExpect(jsonPath("$.code").value("validation_failed"))
        .andExpect(jsonPath("$.title").value("Validation failed"))
        .andExpect(jsonPath("$.detail").value("Request validation failed"))
        .andExpect(jsonPath("$.status").value(400))
        .andExpect(jsonPath("$.errors.name").isNotEmpty())
        .andExpect(jsonPath("$.errors.durationMinutes").isNotEmpty())
        .andExpect(jsonPath("$.errors.description").doesNotExist());

    mockMvc
        .perform(postJson("/api/meeting-types", "{}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("validation_failed"))
        .andExpect(jsonPath("$.errors.name").isNotEmpty())
        .andExpect(jsonPath("$.errors.durationMinutes").isNotEmpty());

    mockMvc
        .perform(
            postJson(
                "/api/meeting-types",
                "{\"name\":\""
                    + "a".repeat(201)
                    + "\",\"description\":\""
                    + "b".repeat(2001)
                    + "\",\"durationMinutes\":541}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.errors.name").isNotEmpty())
        .andExpect(jsonPath("$.errors.description").isNotEmpty())
        .andExpect(jsonPath("$.errors.durationMinutes").isNotEmpty());

    mockMvc
        .perform(
            postJson(
                "/api/meeting-types",
                """
                {"name":123,"description":false,"durationMinutes":"30"}
                """))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.errors.name").isNotEmpty())
        .andExpect(jsonPath("$.errors.description").isNotEmpty())
        .andExpect(jsonPath("$.errors.durationMinutes").isNotEmpty());

    mockMvc
        .perform(
            postJson(
                "/api/meeting-types",
                """
                {"name":"Fraction","durationMinutes":30.5}
                """))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.errors.durationMinutes").isNotEmpty());

    mockMvc
        .perform(getPath("/api/meeting-types"))
        .andExpect(status().isOk())
        .andExpect(content().json("[]", true));
  }

  @Test
  void rejectsNonJsonWriteRequestWithUnsupportedMediaTypeProblem() throws Exception {
    mockMvc
        .perform(
            postWithContentType(
                "/api/meeting-types",
                MediaType.TEXT_PLAIN,
                "{\"name\":\"Intro call\",\"durationMinutes\":30}"))
        .andExpect(status().isUnsupportedMediaType())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
        .andExpect(jsonPath("$.code").value("unsupported_media_type"))
        .andExpect(jsonPath("$.title").value("Unsupported media type"))
        .andExpect(jsonPath("$.detail").value("Content-Type must be application/json"))
        .andExpect(jsonPath("$.status").value(415));

    mockMvc
        .perform(getPath("/api/meeting-types"))
        .andExpect(status().isOk())
        .andExpect(content().json("[]", true));
  }

  @Test
  void rejectsUnknownFieldsAndMalformedJson() throws Exception {
    mockMvc
        .perform(
            postJson(
                "/api/meeting-types",
                """
                {"name":"Intro","durationMinutes":30,"extra":true}
                """))
        .andExpect(status().isBadRequest())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
        .andExpect(jsonPath("$.code").value("validation_failed"))
        .andExpect(jsonPath("$.title").value("Validation failed"))
        .andExpect(jsonPath("$.detail").value("Request validation failed"))
        .andExpect(jsonPath("$.errors").doesNotExist());

    mockMvc
        .perform(postJson("/api/meeting-types", "{"))
        .andExpect(status().isBadRequest())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
        .andExpect(jsonPath("$.code").value("validation_failed"))
        .andExpect(jsonPath("$.errors").doesNotExist());

    mockMvc
        .perform(getPath("/api/meeting-types"))
        .andExpect(status().isOk())
        .andExpect(content().json("[]", true));
  }

  @Test
  void returnsNotFoundProblemForUnknownMeetingType() throws Exception {
    mockMvc
        .perform(getPath("/api/meeting-types/999"))
        .andExpect(status().isNotFound())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
        .andExpect(jsonPath("$.code").value("meeting_type_not_found"))
        .andExpect(jsonPath("$.title").value("Meeting type not found"))
        .andExpect(jsonPath("$.detail").value("Meeting type not found"))
        .andExpect(jsonPath("$.status").value(404));
  }

  @Test
  void rejectsNonNumericMeetingTypeId() throws Exception {
    mockMvc
        .perform(getPath("/api/meeting-types/not-a-number"))
        .andExpect(status().isBadRequest())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
        .andExpect(jsonPath("$.code").value("validation_failed"));
  }
}
