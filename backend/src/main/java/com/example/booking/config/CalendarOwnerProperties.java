package com.example.booking.config;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import java.time.LocalTime;
import java.time.ZoneId;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties(prefix = "meetme.owner")
public record CalendarOwnerProperties(
    @NotNull ZoneId timeZone, @NotNull @Valid WorkingHours workingHours) {

  public record WorkingHours(@NotNull LocalTime start, @NotNull LocalTime end) {

    @AssertTrue(message = "Working hours end must be after start")
    public boolean isWindowValid() {
      return start != null && end != null && end.isAfter(start);
    }
  }
}
