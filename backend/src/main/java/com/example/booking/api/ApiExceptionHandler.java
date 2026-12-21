package com.example.booking.api;

import com.example.booking.booking.SlotUnavailableException;
import com.example.booking.meetingtype.MeetingTypeNotFoundException;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class ApiExceptionHandler {

  @ExceptionHandler(RequestValidationException.class)
  public ResponseEntity<ProblemDetail> handleValidation(RequestValidationException exception) {
    return ApiProblem.response(ApiProblem.validationFailed(exception.errors()));
  }

  @ExceptionHandler(HttpMessageNotReadableException.class)
  public ResponseEntity<ProblemDetail> handleUnreadableBody() {
    return ApiProblem.response(ApiProblem.validationFailed(null));
  }

  @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
  public ResponseEntity<ProblemDetail> handleUnsupportedMediaType() {
    return ApiProblem.response(ApiProblem.unsupportedMediaType());
  }

  @ExceptionHandler(MethodArgumentTypeMismatchException.class)
  public ResponseEntity<ProblemDetail> handleTypeMismatch() {
    return ApiProblem.response(ApiProblem.validationFailed(null));
  }

  @ExceptionHandler(MeetingTypeNotFoundException.class)
  public ResponseEntity<ProblemDetail> handleMeetingTypeNotFound() {
    return ApiProblem.response(ApiProblem.meetingTypeNotFound());
  }

  @ExceptionHandler(SlotUnavailableException.class)
  public ResponseEntity<ProblemDetail> handleSlotUnavailable() {
    return ApiProblem.response(ApiProblem.slotUnavailable());
  }
}
