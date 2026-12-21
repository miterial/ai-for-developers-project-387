package com.example.booking;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaController {

  @GetMapping({"/", "/booking", "/booking/{meetingTypeId}", "/admin", "/admin/meetings"})
  public String index() {
    return "forward:/index.html";
  }
}
