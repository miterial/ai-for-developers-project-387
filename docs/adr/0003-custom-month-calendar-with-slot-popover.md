# The booking calendar uses month sections and a Slot Popover

_Supersedes [ADR-0002](0002-booking-page-ships-as-a-stub.md)._

The Guest needs to choose a free Slot from a rolling 14-day window whose days are
anchored to the Calendar owner's Berlin dates, while Slot times are shown in the
viewer's local time zone. Mantine's schedule and dates components do not provide this
combination: they render either a fixed month or a 14-day strip without per-day Slot
counts, disabled out-of-window cells, a 14-day window and viewer-local Slot labels
together. We therefore build a small custom calendar from Mantine core primitives:
one section per month touched by the window, a Monday–Sunday grid for the whole month,
Berlin day cells that open a Mantine Popover anchored to the day, and viewer-local
formatting from the API's UTC instants.

## Consequences

- The 14-day window, disabled states, Slot counts and Slot labels stay under application
  control and are covered by route-level tests through the rendered interface.
- Month placement and day grouping use the API's Berlin `days[].date` values; Slot
  labels are formatted in the browser's resolved time zone and include the viewer-local
  date when it differs from the Berlin day.
- The calendar renders only free Slots; Slot selection and Booking are layered on top of
  the same day popover in later slices.
