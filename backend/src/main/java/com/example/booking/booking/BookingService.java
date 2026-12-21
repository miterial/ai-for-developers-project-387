package com.example.booking.booking;

import com.example.booking.api.RequestValidationException;
import com.example.booking.config.CalendarOwnerProperties;
import com.example.booking.meetingtype.MeetingType;
import com.example.booking.meetingtype.MeetingTypeRepository;
import com.example.booking.slots.SlotSchedule;
import com.example.booking.slots.SlotSchedule.SlotInterval;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BookingService {

  private static final long CALENDAR_OWNER_ID = 1L;
  private static final int WINDOW_DAYS = 14;

  private final BookingRepository repository;
  private final MeetingTypeRepository meetingTypeRepository;
  private final SlotSchedule slotSchedule;
  private final CalendarOwnerProperties calendarOwnerProperties;
  private final Clock clock;

  public BookingService(
      BookingRepository repository,
      MeetingTypeRepository meetingTypeRepository,
      SlotSchedule slotSchedule,
      CalendarOwnerProperties calendarOwnerProperties,
      Clock clock) {
    this.repository = repository;
    this.meetingTypeRepository = meetingTypeRepository;
    this.slotSchedule = slotSchedule;
    this.calendarOwnerProperties = calendarOwnerProperties;
    this.clock = clock;
  }

  public List<Booking> listUpcoming() {
    Instant now = clock.instant();
    return repository.findAllUpcoming(CALENDAR_OWNER_ID, now);
  }

  @Transactional
  public Booking create(BookingDraft draft) {
    repository.lockCalendarOwner(CALENDAR_OWNER_ID);

    Optional<MeetingType> foundMeetingType = meetingTypeRepository.findById(draft.meetingTypeId());
    if (foundMeetingType.isEmpty()) {
      throw new RequestValidationException(Map.of("meetingTypeId", "Meeting type not found"));
    }
    MeetingType meetingType = foundMeetingType.get();

    Instant now = clock.instant();
    Instant startsAt = draft.startsAt();
    Optional<SlotInterval> slot = validateAndFindSlot(meetingType, startsAt, now);
    if (slot.isEmpty()) {
      throw new RequestValidationException(Map.of("startsAt", startErrorMessage(startsAt, now)));
    }

    BookingInterval interval = new BookingInterval(startsAt, slot.get().endsAt());
    if (repository.hasOverlap(CALENDAR_OWNER_ID, interval)) {
      throw new SlotUnavailableException();
    }
    long id = repository.create(CALENDAR_OWNER_ID, draft, interval);
    return new Booking(
        id,
        meetingType.id(),
        meetingType.name(),
        draft.guestName(),
        interval.startsAt(),
        interval.endsAt());
  }

  private Optional<SlotInterval> validateAndFindSlot(
      MeetingType meetingType, Instant startsAt, Instant now) {
    if (!startsAt.isAfter(now)) {
      return Optional.empty();
    }
    ZoneId zone = calendarOwnerProperties.timeZone();
    LocalDate today = now.atZone(zone).toLocalDate();
    LocalDate date = startsAt.atZone(zone).toLocalDate();
    if (date.isBefore(today.plusDays(1)) || date.isAfter(today.plusDays(WINDOW_DAYS))) {
      return Optional.empty();
    }
    return slotSchedule.slotsForDate(date, meetingType.durationMinutes()).stream()
        .filter(interval -> interval.startsAt().equals(startsAt))
        .findFirst();
  }

  private String startErrorMessage(Instant startsAt, Instant now) {
    if (!startsAt.isAfter(now)) {
      return "Start time must be in the future";
    }
    ZoneId zone = calendarOwnerProperties.timeZone();
    LocalDate today = now.atZone(zone).toLocalDate();
    LocalDate date = startsAt.atZone(zone).toLocalDate();
    if (date.isBefore(today.plusDays(1)) || date.isAfter(today.plusDays(WINDOW_DAYS))) {
      return "Start time is outside the booking window";
    }
    return "Start time is not an available slot";
  }
}
