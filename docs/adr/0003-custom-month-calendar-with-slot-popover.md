# The booking calendar uses compact side-by-side month grids and a Slot Popover

_Supersedes [ADR-0002](0002-booking-page-ships-as-a-stub.md)._

The Guest needs to choose a free Slot from a rolling 14-day window whose days are
anchored to the Calendar owner's Berlin dates, while Slot times are shown in the
viewer's local time zone. Mantine's schedule and dates components do not provide this
combination: they render either a fixed month or a 14-day strip without per-day Slot
counts, disabled out-of-window cells, a 14-day window and viewer-local Slot labels
together. We therefore build a small custom calendar from Mantine core primitives:
one compact section per month touched by the window, laid out side by side in one row
when the window spans two months on both desktop and mobile, with smaller day buttons,
compact month headings and tighter spacing so the grids fit without horizontal page
overflow. Each section uses a Monday–Sunday grid for the whole month, Berlin day cells
that open a Mantine Popover anchored to the day, and viewer-local formatting from the
API's UTC instants.

## Consequences

- The 14-day window, disabled states, Slot counts and Slot labels stay under application
  control and are covered by route-level tests through the rendered interface.
- Both touched months stay visible together in a single row without introducing a new
  calendar package or replacing the day Popover.
- Out-of-window days stay visible but non-interactive, and days inside the window
  without free Slots stay visible and disabled.
- Month placement and day grouping use the API's Berlin `days[].date` values; Slot
  labels are formatted in the browser's resolved time zone and include the viewer-local
  date when it differs from the Berlin day.
- The calendar renders only free Slots; selecting a Slot closes the day popover, reveals
  the Guest form, scrolls the name input into view and moves keyboard focus to it,
  respecting reduced-motion preferences. Selecting the already selected Slot again
  repeats the scroll and focus behavior.
