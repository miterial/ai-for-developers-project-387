/**
 * A sequence of textual characters.
 */
export type String = string;
/**
 * A bookable Meeting type published by the Calendar owner.
 */
export interface MeetingType {
  /**
   * Numeric identity of the Meeting type.
   */
  id: number;
  /**
   * Display name of the Meeting type, 1 to 200 characters.
   */
  name: string;
  /**
   * Optional description of the Meeting type, at most 2000 characters.
   */
  description: string | null;
  /**
   * Duration of a Slot for this Meeting type, in minutes from 1 to 540.
   */
  durationMinutes: number;
}
/**
 * Numeric identity of a Meeting type or Booking.
 */
export type EntityId = number;
/**
 * An integer that can be serialized to JSON (`−9007199254740991 (−(2^53 − 1))` to `9007199254740991 (2^53 − 1)` )
 */
export type Safeint = number;
/**
 * A 64-bit integer. (`-9,223,372,036,854,775,808` to `9,223,372,036,854,775,807`)
 */
export type Int64 = bigint;
/**
 * A whole number. This represent any `integer` value possible.
 * It is commonly represented as `BigInteger` in some languages.
 */
export type Integer = number;
/**
 * A numeric type
 */
export type Numeric = number;
/**
 * A 32-bit integer. (`-2,147,483,648` to `2,147,483,647`)
 */
export type Int32 = number;
/**
 * Input for creating a Meeting type. Unknown fields are rejected.
 */
export interface MeetingTypeDraft {
  /**
   * Name of the Meeting type, trimmed, 1 to 200 characters.
   */
  name: string;
  /**
   * Optional description, trimmed, blank becomes null, at most 2000 characters.
   */
  description?: string | null;
  /**
   * Duration in whole minutes from 1 to 540.
   */
  durationMinutes: number;
}
/**
 * Free Slots for a Meeting type over the next 14 Berlin-local calendar days.
 */
export interface SlotCalendar {
  /**
   * Time zone of the Calendar owner, Europe/Berlin.
   */
  timeZone: string;
  /**
   * Exactly 14 chronological days from tomorrow through day 14 inclusive.
   */
  days: Array<SlotDay>;
}
/**
 * One Berlin-local calendar date in the 14-day booking window.
 */
export interface SlotDay {
  /**
   * Calendar date in the Calendar owner's time zone.
   */
  date: string;
  /**
   * Free Slots on this date in chronological order; empty when none are available.
   */
  slots: Array<Slot>;
}
/**
 * Calendar date in the Calendar owner's time zone, for example 2026-12-21.
 */
export type CalendarDate = string;
/**
 * A concrete free time interval that a Guest can book.
 */
export interface Slot {
  /**
   * Start instant of the Slot in UTC.
   */
  startsAt: string;
  /**
   * End instant of the Slot in UTC.
   */
  endsAt: string;
}
/**
 * UTC ISO-8601 instant, for example 2026-12-21T08:00:00Z.
 */
export type UtcInstant = string;
/**
 * Input for creating a Booking. Unknown fields are rejected.
 */
export interface BookingDraft {
  /**
   * Positive numeric identity of an existing Meeting type.
   */
  meetingTypeId: number;
  /**
   * Guest name, trimmed, 1 to 200 characters.
   */
  guestName: string;
  /**
   * Start instant of the selected Slot with an explicit UTC offset; normalized to UTC.
   */
  startsAt: string;
}
/**
 * A confirmed Booking of a Slot for a Meeting.
 */
export interface Booking {
  /**
   * Numeric identity of the Booking.
   */
  id: number;
  /**
   * Identity of the booked Meeting type.
   */
  meetingTypeId: number;
  /**
   * Name of the booked Meeting type.
   */
  meetingTypeName: string;
  /**
   * Trimmed Guest name.
   */
  guestName: string;
  /**
   * Start instant of the Booking in UTC.
   */
  startsAt: string;
  /**
   * End instant of the Booking derived from the Meeting type duration, in UTC.
   */
  endsAt: string;
}
