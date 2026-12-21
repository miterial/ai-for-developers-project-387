package com.example.booking.booking;

public class SlotUnavailableException extends RuntimeException {

  public SlotUnavailableException() {
    super("Slot unavailable");
  }
}
