package com.example.booking.booking;

import java.time.Instant;

public record BookingDraft(long meetingTypeId, String guestName, Instant startsAt) {}
