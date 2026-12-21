package com.example.booking.booking;

import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class BookingRepository {

  private static final RowMapper<Booking> ROW_MAPPER =
      (rs, rowNum) ->
          new Booking(
              rs.getLong("id"),
              rs.getLong("meeting_type_id"),
              rs.getString("meeting_type_name"),
              rs.getString("guest_name"),
              rs.getObject("starts_at", OffsetDateTime.class).toInstant(),
              rs.getObject("ends_at", OffsetDateTime.class).toInstant());

  private final JdbcTemplate jdbcTemplate;

  public BookingRepository(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  public void lockCalendarOwner(long ownerId) {
    jdbcTemplate.queryForObject(
        "SELECT id FROM calendar_owner WHERE id = ? FOR UPDATE", Long.class, ownerId);
  }

  public boolean hasOverlap(long ownerId, BookingInterval interval) {
    // Mirrors BookingInterval.overlaps with the half-open predicate starts_at < newEnd AND
    // ends_at > newStart.
    Long count =
        jdbcTemplate.queryForObject(
            "SELECT COUNT(*) FROM booking"
                + " WHERE owner_id = ? AND starts_at < ? AND ends_at > ?",
            Long.class,
            ownerId,
            toUtc(interval.endsAt()),
            toUtc(interval.startsAt()));
    return count != null && count > 0;
  }

  public List<BookingInterval> findIntervals(long ownerId) {
    return jdbcTemplate.query(
        "SELECT starts_at, ends_at FROM booking WHERE owner_id = ?",
        (rs, rowNum) -> mapInterval(rs),
        ownerId);
  }

  private static BookingInterval mapInterval(ResultSet rs) throws SQLException {
    return new BookingInterval(
        rs.getObject("starts_at", OffsetDateTime.class).toInstant(),
        rs.getObject("ends_at", OffsetDateTime.class).toInstant());
  }

  private static OffsetDateTime toUtc(Instant instant) {
    return OffsetDateTime.ofInstant(instant, ZoneOffset.UTC);
  }

  public List<Booking> findAllUpcoming(long ownerId, Instant now) {
    return jdbcTemplate.query(
        "SELECT b.id, b.meeting_type_id, mt.name AS meeting_type_name, b.guest_name,"
            + " b.starts_at, b.ends_at"
            + " FROM booking b"
            + " JOIN meeting_type mt ON mt.id = b.meeting_type_id"
            + " WHERE b.owner_id = ? AND b.starts_at > ?"
            + " ORDER BY b.starts_at ASC, b.id ASC",
        ROW_MAPPER,
        ownerId,
        OffsetDateTime.ofInstant(now, ZoneOffset.UTC));
  }

  public long create(long ownerId, BookingDraft draft, BookingInterval interval) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          PreparedStatement statement =
              connection.prepareStatement(
                  "INSERT INTO booking (owner_id, meeting_type_id, guest_name, starts_at, ends_at)"
                      + " VALUES (?, ?, ?, ?, ?)",
                  Statement.RETURN_GENERATED_KEYS);
          statement.setLong(1, ownerId);
          statement.setLong(2, draft.meetingTypeId());
          statement.setString(3, draft.guestName());
          statement.setObject(4, toUtc(interval.startsAt()));
          statement.setObject(5, toUtc(interval.endsAt()));
          return statement;
        },
        keyHolder);
    Number key = keyHolder.getKey();
    if (key == null) {
      throw new IllegalStateException("Booking insert did not return an id");
    }
    return key.longValue();
  }
}
