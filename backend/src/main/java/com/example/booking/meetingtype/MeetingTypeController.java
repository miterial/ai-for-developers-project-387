package com.example.booking.meetingtype;

import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/meeting-types")
public class MeetingTypeController {

  private final MeetingTypeRepository repository;

  public MeetingTypeController(MeetingTypeRepository repository) {
    this.repository = repository;
  }

  @GetMapping
  public List<MeetingTypeResponse> list() {
    return repository.findAll().stream().map(MeetingTypeResponse::from).toList();
  }

  @GetMapping("/{id}")
  public MeetingTypeResponse get(@PathVariable long id) {
    return MeetingTypeResponse.from(repository.getById(id));
  }

  @PostMapping
  public ResponseEntity<MeetingTypeResponse> create(@RequestBody JsonNode body) {
    MeetingType created = repository.create(MeetingTypeRequestParser.parse(body));
    return ResponseEntity.created(URI.create("/api/meeting-types/" + created.id()))
        .body(MeetingTypeResponse.from(created));
  }
}
