package com.example.booking.slots;

import com.example.booking.booking.BookingInterval;
import com.example.booking.booking.BookingRepository;
import com.example.booking.config.CalendarOwnerProperties;
import com.example.booking.meetingtype.MeetingType;
import com.example.booking.meetingtype.MeetingTypeRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class SlotCalendarService {

  private static final int WINDOW_DAYS = 14;
  private static final long CALENDAR_OWNER_ID = 1L;

  private final MeetingTypeRepository meetingTypeRepository;
  private final CalendarOwnerProperties calendarOwnerProperties;
  private final SlotSchedule slotSchedule;
  private final BookingRepository bookingRepository;
  private final Clock clock;

  public SlotCalendarService(
      MeetingTypeRepository meetingTypeRepository,
      CalendarOwnerProperties calendarOwnerProperties,
      SlotSchedule slotSchedule,
      BookingRepository bookingRepository,
      Clock clock) {
    this.meetingTypeRepository = meetingTypeRepository;
    this.calendarOwnerProperties = calendarOwnerProperties;
    this.slotSchedule = slotSchedule;
    this.bookingRepository = bookingRepository;
    this.clock = clock;
  }

  public SlotCalendarResponse slots(long meetingTypeId) {
    MeetingType meetingType = meetingTypeRepository.getById(meetingTypeId);
    Instant now = clock.instant();
    ZoneId zone = calendarOwnerProperties.timeZone();
    LocalDate today = now.atZone(zone).toLocalDate();
    List<BookingInterval> occupied = bookingRepository.findIntervals(CALENDAR_OWNER_ID);

    List<SlotCalendarDayResponse> days = new ArrayList<>(WINDOW_DAYS);
    for (int offset = 1; offset <= WINDOW_DAYS; offset++) {
      LocalDate date = today.plusDays(offset);
      List<SlotResponse> slots =
          slotSchedule.slotsForDate(date, meetingType.durationMinutes()).stream()
              .filter(slot -> slot.startsAt().isAfter(now))
              .filter(slot ->
                  occupied.stream()
                      .noneMatch(booking -> booking.overlaps(slot.startsAt(), slot.endsAt())))
              .map(slot -> new SlotResponse(slot.startsAt().toString(), slot.endsAt().toString()))
              .toList();
      days.add(new SlotCalendarDayResponse(date.toString(), slots));
    }
    return new SlotCalendarResponse(zone.getId(), days);
  }
}
