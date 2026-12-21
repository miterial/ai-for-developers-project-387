package com.example.booking.api;

import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;

public final class ApiProblem {

  public static final String VALIDATION_FAILED = "validation_failed";
  public static final String MEETING_TYPE_NOT_FOUND = "meeting_type_not_found";
  public static final String SLOT_UNAVAILABLE = "slot_unavailable";
  public static final String UNSUPPORTED_MEDIA_TYPE = "unsupported_media_type";

  private ApiProblem() {}

  public static ProblemDetail validationFailed(Map<String, String> errors) {
    ProblemDetail problem =
        ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Request validation failed");
    problem.setTitle("Validation failed");
    problem.setProperty("code", VALIDATION_FAILED);
    if (errors != null && !errors.isEmpty()) {
      problem.setProperty("errors", errors);
    }
    return problem;
  }

  public static ProblemDetail meetingTypeNotFound() {
    ProblemDetail problem =
        ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, "Meeting type not found");
    problem.setTitle("Meeting type not found");
    problem.setProperty("code", MEETING_TYPE_NOT_FOUND);
    return problem;
  }

  public static ProblemDetail slotUnavailable() {
    ProblemDetail problem =
        ProblemDetail.forStatusAndDetail(
            HttpStatus.CONFLICT,
            "This slot has just been booked. Please choose another free slot.");
    problem.setTitle("Slot unavailable");
    problem.setProperty("code", SLOT_UNAVAILABLE);
    return problem;
  }

  public static ProblemDetail unsupportedMediaType() {
    ProblemDetail problem =
        ProblemDetail.forStatusAndDetail(
            HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Content-Type must be application/json");
    problem.setTitle("Unsupported media type");
    problem.setProperty("code", UNSUPPORTED_MEDIA_TYPE);
    return problem;
  }

  public static ResponseEntity<ProblemDetail> response(ProblemDetail problem) {
    return ResponseEntity.status(problem.getStatus())
        .contentType(MediaType.APPLICATION_PROBLEM_JSON)
        .body(problem);
  }
}
