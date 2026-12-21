package com.example.booking.booking;

import java.time.Instant;

public record Booking(
    long id,
    long meetingTypeId,
    String meetingTypeName,
    String guestName,
    Instant startsAt,
    Instant endsAt) {}
