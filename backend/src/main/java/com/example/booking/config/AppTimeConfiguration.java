package com.example.booking.config;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
public class AppTimeConfiguration {

  @Bean
  public Clock clock() {
    return Clock.systemUTC();
  }
}
