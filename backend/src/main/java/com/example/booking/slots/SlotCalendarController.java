package com.example.booking.slots;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/meeting-types/{meetingTypeId}/slots")
public class SlotCalendarController {

  private final SlotCalendarService slotCalendarService;

  public SlotCalendarController(SlotCalendarService slotCalendarService) {
    this.slotCalendarService = slotCalendarService;
  }

  @GetMapping
  public SlotCalendarResponse slots(@PathVariable long meetingTypeId) {
    return slotCalendarService.slots(meetingTypeId);
  }
}
