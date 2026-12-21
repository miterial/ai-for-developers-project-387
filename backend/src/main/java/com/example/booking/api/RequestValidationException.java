package com.example.booking.api;

import java.util.Map;

public class RequestValidationException extends RuntimeException {

  private final Map<String, String> errors;

  public RequestValidationException(Map<String, String> errors) {
    super("Request validation failed");
    this.errors = errors;
  }

  public Map<String, String> errors() {
    return errors;
  }
}
