package com.example.booking.meetingtype;

public record MeetingTypeResponse(long id, String name, String description, int durationMinutes) {

  public static MeetingTypeResponse from(MeetingType meetingType) {
    return new MeetingTypeResponse(
        meetingType.id(),
        meetingType.name(),
        meetingType.description(),
        meetingType.durationMinutes());
  }
}
