package com.example.booking.slots;

import com.example.booking.config.CalendarOwnerProperties;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class SlotSchedule {

  public record SlotInterval(Instant startsAt, Instant endsAt) {}

  private final CalendarOwnerProperties calendarOwnerProperties;

  public SlotSchedule(CalendarOwnerProperties calendarOwnerProperties) {
    this.calendarOwnerProperties = calendarOwnerProperties;
  }

  public List<SlotInterval> slotsForDate(LocalDate date, int durationMinutes) {
    if (date.getDayOfWeek() == DayOfWeek.SATURDAY || date.getDayOfWeek() == DayOfWeek.SUNDAY) {
      return List.of();
    }

    ZoneId zone = calendarOwnerProperties.timeZone();
    LocalTime workingStart = calendarOwnerProperties.workingHours().start();
    LocalTime workingEnd = calendarOwnerProperties.workingHours().end();
    LocalDateTime dayEnd = date.atTime(workingEnd);
    List<SlotInterval> slots = new ArrayList<>();
    for (LocalDateTime start = date.atTime(workingStart);
        !start.plusMinutes(durationMinutes).isAfter(dayEnd);
        start = start.plusMinutes(durationMinutes)) {
      Instant startsAt = start.atZone(zone).toInstant();
      Instant endsAt = start.plusMinutes(durationMinutes).atZone(zone).toInstant();
      slots.add(new SlotInterval(startsAt, endsAt));
    }
    return slots;
  }
}
