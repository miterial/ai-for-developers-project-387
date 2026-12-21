# Serialize Booking writes with a lock on the Calendar owner row

A Booking must never overlap another Booking of the Calendar owner, across all
Meeting types and even when two Guests submit at the same time. Slots are computed
on demand from the Meeting type duration and the working-hours configuration, not
stored in a table, so there is no unique key that can reject arbitrary interval
overlaps.

We therefore create a Booking inside one transaction at H2's default
`READ_COMMITTED` isolation. First the transaction locks the seeded Calendar owner row
with `SELECT id FROM calendar_owner WHERE id = 1 FOR UPDATE`. On the same connection it
runs the owner-only overlap query `starts_at < :newEnd AND ends_at > :newStart` across
all Meeting types and, if no Booking overlaps, inserts the new Booking. Because every
write takes the same row lock, concurrent requests serialize on that row; the second
request sees the first request's committed Booking and fails. A conflict throws a
runtime exception, rolls back the transaction, and returns `409` with the
`slot_unavailable` Problem Details response. Half-open intervals `[startsAt, endsAt)`
make the query allow adjacent Bookings. Request validation runs before the overlap
check, so invalid requests still return `400` even when their time overlaps a Booking.
The JDBC URL sets `LOCK_TIMEOUT=10000` so waiting requests do not time out under short
bursts of concurrent submissions.

## Considered Options

- **`SERIALIZABLE` isolation** — H2 documents its `SERIALIZABLE` level as partial: it
  does not guarantee serializable results for transactions that write, and two
  concurrent transactions can still read no overlap, insert overlapping Bookings, and
  both commit. It is also more expensive than needed for one Calendar owner.
- **Plain unique constraints** — a unique key on start or on start and end only
  rejects identical intervals. Partial overlaps, containment, and different Meeting
  type durations would still slip through.
- **A materialized Slot-grid table** — marking every occupied grid cell with a unique
  key would enforce overlap in the database, but it requires a fixed grid granularity
  that divides every Meeting type duration, can report false conflicts for off-grid
  intervals, grows writes with duration, and has to be maintained by every future
  operation that changes occupancy.

## Consequences

- All Booking creation serializes on the single Calendar owner row. Transactions stay
  short, so the lock is held only for the overlap check and insert.
- The overlap check must remain owner-wide and must not filter by Meeting type; doing
  so would allow Bookings of different Meeting types to overlap.
- Any future operation that updates or cancels Booking occupancy must take the same
  owner-row lock first.
- `SELECT ... FOR UPDATE` locks only an existing row. The Calendar owner seed must
  exist before Booking creation; a missing owner row fails the lock query instead of
  silently skipping locking.
- This design assumes one backend process against the embedded file-backed H2
  database, as the service currently requires. Multiple instances would need a
  different shared database and locking arrangement.
