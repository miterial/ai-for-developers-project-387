package com.example.booking.slots;

import java.util.List;

public record SlotCalendarResponse(String timeZone, List<SlotCalendarDayResponse> days) {}
