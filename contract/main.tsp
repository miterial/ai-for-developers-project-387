import "@typespec/http";
import "@typespec/openapi";

using TypeSpec.Http;
using TypeSpec.OpenAPI;

@service(#{ title: "MeetMe API" })
@server("http://localhost:8080", "Local development server")
@doc("REST API of the MeetMe call-booking service.")
namespace MeetMe;

@doc("Numeric identity of a Meeting type or Booking.")
scalar EntityId extends safeint;

@doc("UTC ISO-8601 instant, for example 2026-12-21T08:00:00Z.")
@format("date-time")
scalar UtcInstant extends string;

@doc("Calendar date in the Calendar owner's time zone, for example 2026-12-21.")
@format("date")
scalar CalendarDate extends string;

@doc("A bookable Meeting type published by the Calendar owner.")
model MeetingType {
  @doc("Numeric identity of the Meeting type.")
  id: EntityId;
  @doc("Display name of the Meeting type, 1 to 200 characters.")
  name: string;
  @doc("Optional description of the Meeting type, at most 2000 characters.")
  description: string | null;
  @doc("Duration of a Slot for this Meeting type, in minutes from 1 to 540.")
  durationMinutes: int32;
}

@doc("Input for creating a Meeting type. Unknown fields are rejected.")
model MeetingTypeDraft {
  @doc("Name of the Meeting type, trimmed, 1 to 200 characters.")
  @minLength(1)
  @maxLength(200)
  name: string;
  @doc("Optional description, trimmed, blank becomes null, at most 2000 characters.")
  @maxLength(2000)
  description?: string | null;
  @doc("Duration in whole minutes from 1 to 540.")
  @minValue(1)
  @maxValue(540)
  durationMinutes: int32;
}

@doc("A concrete free time interval that a Guest can book.")
model Slot {
  @doc("Start instant of the Slot in UTC.")
  startsAt: UtcInstant;
  @doc("End instant of the Slot in UTC.")
  endsAt: UtcInstant;
}

@doc("One Berlin-local calendar date in the 14-day booking window.")
model SlotDay {
  @doc("Calendar date in the Calendar owner's time zone.")
  date: CalendarDate;
  @doc("Free Slots on this date in chronological order; empty when none are available.")
  slots: Slot[];
}

@doc("Free Slots for a Meeting type over the next 14 Berlin-local calendar days.")
model SlotCalendar {
  @doc("Time zone of the Calendar owner, Europe/Berlin.")
  timeZone: string;
  @doc("Exactly 14 chronological days from tomorrow through day 14 inclusive.")
  days: SlotDay[];
}

@doc("Input for creating a Booking. Unknown fields are rejected.")
model BookingDraft {
  @doc("Positive numeric identity of an existing Meeting type.")
  @minValue(1)
  meetingTypeId: EntityId;
  @doc("Guest name, trimmed, 1 to 200 characters.")
  @minLength(1)
  @maxLength(200)
  guestName: string;
  @doc("Start instant of the selected Slot with an explicit UTC offset; normalized to UTC.")
  startsAt: UtcInstant;
}

@doc("A confirmed Booking of a Slot for a Meeting.")
model Booking {
  @doc("Numeric identity of the Booking.")
  id: EntityId;
  @doc("Identity of the booked Meeting type.")
  meetingTypeId: EntityId;
  @doc("Name of the booked Meeting type.")
  meetingTypeName: string;
  @doc("Trimmed Guest name.")
  guestName: string;
  @doc("Start instant of the Booking in UTC.")
  startsAt: UtcInstant;
  @doc("End instant of the Booking derived from the Meeting type duration, in UTC.")
  endsAt: UtcInstant;
}

@doc("RFC 9457 Problem Details for an API error.")
model ProblemDetails {
  @doc("URI reference identifying the problem type.")
  type?: string;
  @doc("Short human-readable summary of the problem.")
  title?: string;
  @doc("HTTP status code.")
  status: int32;
  @doc("Human-readable explanation of the problem.")
  detail?: string;
  @doc("URI reference identifying the specific occurrence.")
  instance?: string;
  @doc("Stable machine-readable problem code.")
  code: string;
}

@doc("Validation failed for a request. Field errors are keyed by JSON field name.")
model ValidationProblem extends ProblemDetails {
  @doc("Always validation_failed.")
  code: "validation_failed";
  @doc("Human-readable validation messages keyed by JSON field name; omitted for non-field errors.")
  errors?: Record<string>;
}

@doc("The requested Meeting type does not exist.")
model MeetingTypeNotFoundProblem extends ProblemDetails {
  @doc("Always meeting_type_not_found.")
  code: "meeting_type_not_found";
  @doc("Always Meeting type not found.")
  title: "Meeting type not found";
  @doc("Always Meeting type not found.")
  detail: "Meeting type not found";
}

@doc("The selected Slot is no longer free.")
model SlotUnavailableProblem extends ProblemDetails {
  @doc("Always slot_unavailable.")
  code: "slot_unavailable";
  @doc("Always Slot unavailable.")
  title: "Slot unavailable";
  @doc("Guest-facing conflict message.")
  detail: "This slot has just been booked. Please choose another free slot.";
}

@doc("The write request does not use a supported Content-Type.")
model UnsupportedMediaTypeProblem extends ProblemDetails {
  @doc("Always unsupported_media_type.")
  code: "unsupported_media_type";
  @doc("Always Unsupported media type.")
  title: "Unsupported media type";
  @doc("Always Content-Type must be application/json.")
  detail: "Content-Type must be application/json";
}

@error
model ValidationFailedResponse {
  @statusCode statusCode: 400;
  @header("Content-Type") contentType: "application/problem+json";
  @body body: ValidationProblem;
}

@error
model MeetingTypeNotFoundResponse {
  @statusCode statusCode: 404;
  @header("Content-Type") contentType: "application/problem+json";
  @body body: MeetingTypeNotFoundProblem;
}

@error
model SlotUnavailableResponse {
  @statusCode statusCode: 409;
  @header("Content-Type") contentType: "application/problem+json";
  @body body: SlotUnavailableProblem;
}

@error
model UnsupportedMediaTypeResponse {
  @statusCode statusCode: 415;
  @header("Content-Type") contentType: "application/problem+json";
  @body body: UnsupportedMediaTypeProblem;
}

@doc("A Meeting type created successfully.")
model MeetingTypeCreatedResponse {
  @statusCode statusCode: 201;
  @doc("Dereferenceable path of the created Meeting type.")
  @header("Location") location: string;
  @body body: MeetingType;
}

@doc("A Booking created successfully.")
model BookingCreatedResponse {
  @statusCode statusCode: 201;
  @doc("Canonical path of the created Booking.")
  @header("Location") location: string;
  @body body: Booking;
}

@route("/api/meeting-types")
@tag("Meeting types")
interface MeetingTypes {
  @doc("List all Meeting types ordered by id ascending.")
  @operationId("listMeetingTypes")
  @get
  list(): MeetingType[];

  @doc("Create a Meeting type.")
  @operationId("createMeetingType")
  @post
  create(
    @body draft: MeetingTypeDraft,
  ): MeetingTypeCreatedResponse | ValidationFailedResponse | UnsupportedMediaTypeResponse;

  @doc("Get one Meeting type by id.")
  @operationId("getMeetingType")
  @get
  @route("/{id}")
  get(@path id: EntityId): MeetingType | MeetingTypeNotFoundResponse | ValidationFailedResponse;

  @doc("Get free Slots for a Meeting type over the next 14 Berlin-local calendar days.")
  @operationId("getMeetingTypeSlots")
  @get
  @route("/{id}/slots")
  slots(
    @path id: EntityId,
  ): SlotCalendar | MeetingTypeNotFoundResponse | ValidationFailedResponse;
}

@route("/api/bookings")
@tag("Bookings")
interface Bookings {
  @doc("Create a Booking for a free Slot.")
  @operationId("createBooking")
  @post
  create(
    @body draft: BookingDraft,
  ): BookingCreatedResponse
    | ValidationFailedResponse
    | SlotUnavailableResponse
    | UnsupportedMediaTypeResponse;

  @doc("List Bookings whose start is after the current instant, ordered by startsAt then id ascending.")
  @operationId("listBookings")
  @get
  list(): Booking[];
}
