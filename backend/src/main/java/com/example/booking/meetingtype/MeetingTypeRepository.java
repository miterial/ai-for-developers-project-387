package com.example.booking.meetingtype;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class MeetingTypeRepository {

  private static final RowMapper<MeetingType> ROW_MAPPER =
      (rs, rowNum) ->
          new MeetingType(
              rs.getLong("id"),
              rs.getString("name"),
              rs.getString("description"),
              rs.getInt("duration_minutes"));

  private static final long CALENDAR_OWNER_ID = 1L;

  private final JdbcTemplate jdbcTemplate;

  public MeetingTypeRepository(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  public List<MeetingType> findAll() {
    return jdbcTemplate.query(
        "SELECT id, name, description, duration_minutes FROM meeting_type ORDER BY id ASC",
        ROW_MAPPER);
  }

  public Optional<MeetingType> findById(long id) {
    List<MeetingType> rows =
        jdbcTemplate.query(
            "SELECT id, name, description, duration_minutes FROM meeting_type WHERE id = ?",
            ROW_MAPPER,
            id);
    return rows.stream().findFirst();
  }

  public MeetingType getById(long id) {
    return findById(id).orElseThrow(() -> new MeetingTypeNotFoundException(id));
  }

  public MeetingType create(MeetingTypeDraft draft) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          PreparedStatement statement =
              connection.prepareStatement(
                  "INSERT INTO meeting_type (owner_id, name, description, duration_minutes)"
                      + " VALUES (?, ?, ?, ?)",
                  Statement.RETURN_GENERATED_KEYS);
          statement.setLong(1, CALENDAR_OWNER_ID);
          statement.setString(2, draft.name());
          statement.setString(3, draft.description());
          statement.setInt(4, draft.durationMinutes());
          return statement;
        },
        keyHolder);
    Number key = keyHolder.getKey();
    if (key == null) {
      throw new IllegalStateException("Meeting type insert did not return an id");
    }
    return new MeetingType(
        key.longValue(), draft.name(), draft.description(), draft.durationMinutes());
  }
}
