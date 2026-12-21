package com.example.booking.booking;

public record BookingResponse(
    long id,
    long meetingTypeId,
    String meetingTypeName,
    String guestName,
    String startsAt,
    String endsAt) {

  public static BookingResponse from(Booking booking) {
    return new BookingResponse(
        booking.id(),
        booking.meetingTypeId(),
        booking.meetingTypeName(),
        booking.guestName(),
        booking.startsAt().toString(),
        booking.endsAt().toString());
  }
}
