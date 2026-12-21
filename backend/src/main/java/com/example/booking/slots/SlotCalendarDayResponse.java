package com.example.booking.slots;

import java.util.List;

public record SlotCalendarDayResponse(String date, List<SlotResponse> slots) {}
