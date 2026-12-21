# The booking page ships as a stub

_Status: Superseded by
[ADR-0003](0003-custom-month-calendar-with-slot-popover.md)._

The landing page is the first real screen, so its call to action has to lead somewhere,
while the booking calendar belongs to a later step. We therefore reserve `/booking` as a
stub stating that the calendar comes next, and redirect every unknown path to the
landing page instead of building a 404 screen. When booking is implemented, this
decision is replaced by the one about the calendar itself.

## Consequences

- `/booking` is already a stable, shareable URL that does not book anything yet.
- A mistyped path leads home silently; there is no 404 screen to maintain meanwhile.
