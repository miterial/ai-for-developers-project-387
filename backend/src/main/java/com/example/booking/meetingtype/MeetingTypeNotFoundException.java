package com.example.booking.meetingtype;

public class MeetingTypeNotFoundException extends RuntimeException {

  public MeetingTypeNotFoundException(long id) {
    super("Meeting type not found: " + id);
  }
}
