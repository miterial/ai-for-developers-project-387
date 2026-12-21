package com.example.booking;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.example.booking.config.CalendarOwnerProperties;
import java.nio.file.Path;
import java.time.Clock;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;

class CalendarOwnerConfigurationTest {

  @TempDir Path tempDir;

  @Test
  void bindsDefaultsAndExposesUtcClock() {
    try (ConfigurableApplicationContext context = start("09:00", "18:00")) {
      CalendarOwnerProperties properties = context.getBean(CalendarOwnerProperties.class);
      assertThat(properties.timeZone()).isEqualTo(ZoneId.of("Europe/Berlin"));
      assertThat(properties.workingHours().start()).isEqualTo(LocalTime.of(9, 0));
      assertThat(properties.workingHours().end()).isEqualTo(LocalTime.of(18, 0));

      Clock clock = context.getBean(Clock.class);
      assertThat(clock.getZone()).isEqualTo(ZoneOffset.UTC);
    }
  }

  @Test
  void failsStartupWhenWorkingWindowIsReversed() {
    assertThatThrownBy(() -> start("18:00", "09:00").close())
        .isInstanceOf(Exception.class)
        .hasStackTraceContaining("Working hours end must be after start");
  }

  @Test
  void failsStartupWhenWorkingWindowIsEmpty() {
    assertThatThrownBy(() -> start("09:00", "09:00").close())
        .isInstanceOf(Exception.class)
        .hasStackTraceContaining("Working hours end must be after start");
  }

  private ConfigurableApplicationContext start(String start, String end) {
    String url =
        "jdbc:h2:mem:owner-config-"
            + System.nanoTime()
            + ";DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE";
    return new SpringApplicationBuilder(BookingApplication.class)
        .web(WebApplicationType.NONE)
        .run(
            "--spring.datasource.url=" + url,
            "--meetme.owner.working-hours.start=" + start,
            "--meetme.owner.working-hours.end=" + end,
            "--spring.main.banner-mode=off",
            "--logging.level.root=WARN");
  }
}
