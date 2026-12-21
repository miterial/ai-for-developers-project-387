package com.example.booking.booking;

import java.time.Instant;

public record BookingInterval(Instant startsAt, Instant endsAt) {

  /** Half-open overlap rule: [startsAt, endsAt) overlaps [otherStartsAt, otherEndsAt). */
  public boolean overlaps(Instant otherStartsAt, Instant otherEndsAt) {
    return startsAt.isBefore(otherEndsAt) && endsAt.isAfter(otherStartsAt);
  }
}
