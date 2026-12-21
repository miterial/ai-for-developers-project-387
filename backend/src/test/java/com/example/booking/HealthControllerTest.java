package com.example.booking;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class HealthControllerTest {

  private final HealthController controller = new HealthController();

  @Test
  void healthReturnsOk() {
    assertThat(controller.health()).containsEntry("status", "ok");
  }
}
