package com.example.booking.support;

import java.time.Instant;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

@TestConfiguration
public class TestClockConfig {

  @Bean
  @Primary
  public TestClock testClock() {
    return new TestClock(Instant.parse("2026-12-20T10:00:00Z"));
  }
}
