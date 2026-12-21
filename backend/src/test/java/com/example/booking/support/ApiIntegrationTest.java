package com.example.booking.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.RequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@ActiveProfiles("test")
@Import(TestClockConfig.class)
public abstract class ApiIntegrationTest {

  @Autowired protected WebApplicationContext webApplicationContext;
  @Autowired protected JdbcTemplate jdbcTemplate;
  @Autowired protected TestClock clock;

  protected MockMvc mockMvc;

  @BeforeEach
  void resetState() {
    mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext).build();
    jdbcTemplate.execute("DELETE FROM booking");
    jdbcTemplate.execute("ALTER TABLE booking ALTER COLUMN id RESTART WITH 1");
    jdbcTemplate.execute("DELETE FROM meeting_type");
    jdbcTemplate.execute("ALTER TABLE meeting_type ALTER COLUMN id RESTART WITH 1");
    clock.setInstant(Instant.parse("2026-12-20T10:00:00Z"));
  }

  protected RequestBuilder postJson(String path, String json) {
    return post(path).contentType(MediaType.APPLICATION_JSON).content(json);
  }

  protected RequestBuilder postWithContentType(String path, MediaType contentType, String body) {
    return post(path).contentType(contentType).content(body);
  }

  protected RequestBuilder getPath(String path) {
    return get(path);
  }
}
