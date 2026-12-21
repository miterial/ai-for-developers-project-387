import {
  Button,
  Popover,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { Slot, SlotDay } from '../api/meetingTypes';
import {
  daysInMonth,
  formatFullDate,
  formatInstantDateKey,
  formatInstantFullDate,
  formatInstantShortDate,
  formatInstantTimeRange,
  formatMonthHeading,
  mondayFirstWeekdayIndex,
  parseIsoDate,
  toIsoDate,
} from '../lib/dateTime';

interface SlotCalendarProps {
  days: SlotDay[];
  viewerTimeZone: string;
  selectedSlotStartsAt: string | null;
  closePopupToken: number;
  onSelectSlot: (slot: Slot, date: string) => void;
  onDayOpen: (date: string) => void;
}

interface CalendarMonth {
  key: string;
  year: number;
  month: number;
  label: string;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function formatSlotLabel(slot: Slot, berlinDate: string, viewerTimeZone: string): string {
  const timeRange = formatInstantTimeRange(slot.startsAt, slot.endsAt, viewerTimeZone);
  const localDateKey = formatInstantDateKey(slot.startsAt, viewerTimeZone);
  if (localDateKey === berlinDate) {
    return timeRange;
  }
  return `${formatInstantShortDate(slot.startsAt, viewerTimeZone)}, ${timeRange}`;
}

function slotAccessibleName(slot: Slot, viewerTimeZone: string): string {
  const date = formatInstantFullDate(slot.startsAt, viewerTimeZone);
  const timeRange = formatInstantTimeRange(slot.startsAt, slot.endsAt, viewerTimeZone);
  return `${date}, ${timeRange}, ${viewerTimeZone}`;
}

function getMonths(days: SlotDay[]): CalendarMonth[] {
  const months: CalendarMonth[] = [];
  const seen = new Set<string>();
  for (const day of days) {
    const { year, month } = parseIsoDate(day.date);
    const key = `${year}-${month}`;
    if (!seen.has(key)) {
      seen.add(key);
      months.push({ key, year, month, label: formatMonthHeading(year, month) });
    }
  }
  return months;
}

export default function SlotCalendar({
  days,
  viewerTimeZone,
  selectedSlotStartsAt,
  closePopupToken,
  onSelectSlot,
  onDayOpen,
}: SlotCalendarProps) {
  const [openDate, setOpenDate] = useState<string | null>(null);
  const openDateRef = useRef<string | null>(null);
  const dayButtons = useRef(new Map<string, HTMLButtonElement>());
  const isNarrow = useMediaQuery('(max-width: 48em)');

  const daysByDate = useMemo(
    () => new Map(days.map((day) => [day.date, day])),
    [days],
  );
  const months = useMemo(() => getMonths(days), [days]);

  const setOpenDay = (date: string | null) => {
    openDateRef.current = date;
    setOpenDate(date);
  };

  useEffect(() => {
    if (closePopupToken > 0) {
      openDateRef.current = null;
      setOpenDate(null);
    }
  }, [closePopupToken]);

  const toggleDay = (date: string) => {
    if (openDateRef.current === date) {
      setOpenDay(null);
      return;
    }
    onDayOpen(date);
    setOpenDay(date);
  };

  const dismiss = (date: string) => {
    if (openDateRef.current !== date) {
      return;
    }
    setOpenDay(null);
    dayButtons.current.get(date)?.focus();
  };

  const selectSlot = (slot: Slot, date: string) => {
    setOpenDay(null);
    onSelectSlot(slot, date);
    dayButtons.current.get(date)?.focus();
  };

  const renderDayCell = (date: string) => {
    const day = daysByDate.get(date);
    if (!day) {
      return null;
    }
    const parts = parseIsoDate(date);
    const fullDate = formatFullDate(parts);

    if (day.slots.length === 0) {
      return (
        <Button
          key={date}
          variant="subtle"
          color="gray"
          disabled
          aria-label={`${fullDate} — no free slots`}
          p={4}
          h="100%"
          w="100%"
          style={{ minWidth: 0 }}
        >
          <Stack gap={0} align="center">
            <Text size="sm" fw={600}>
              {parts.day}
            </Text>
            <Text size="xs" c="dimmed">
              No slots
            </Text>
          </Stack>
        </Button>
      );
    }

    const countLabel = `${day.slots.length} ${day.slots.length === 1 ? 'slot' : 'slots'}`;
    const firstSlot = day.slots[0];
    const heading = formatInstantFullDate(firstSlot.startsAt, viewerTimeZone);

    return (
      <Popover
        key={date}
        opened={openDate === date}
        position="bottom-start"
        offset={8}
        width={isNarrow ? 'calc(100vw - 2rem)' : 420}
        transitionProps={{ duration: 0 }}
        middlewares={{ size: true }}
        onDismiss={() => dismiss(date)}
      >
        <Popover.Target>
          <Button
            ref={(node) => {
              if (node) {
                dayButtons.current.set(date, node);
              } else {
                dayButtons.current.delete(date);
              }
            }}
            variant={openDate === date ? 'filled' : 'light'}
            aria-label={`${fullDate}, ${countLabel}`}
            onClick={() => toggleDay(date)}
            p={4}
            h="100%"
            w="100%"
            style={{ minWidth: 0 }}
          >
            <Stack gap={0} align="center">
              <Text size="sm" fw={600}>
                {parts.day}
              </Text>
              <Text size="xs">{countLabel}</Text>
            </Stack>
          </Button>
        </Popover.Target>
        <Popover.Dropdown>
          <Stack gap="sm">
            <Title order={3} size="h4">
              {heading}
            </Title>
            <Text size="xs" c="dimmed">
              Times shown in your time zone: {viewerTimeZone}
            </Text>
            <SimpleGrid
              role="group"
              aria-label={`Free slots on ${heading}`}
              cols={{ base: 2, sm: 3 }}
              spacing="xs"
            >
              {day.slots.map((slot) => {
                const selected = selectedSlotStartsAt === slot.startsAt;
                return (
                  <Button
                    key={slot.startsAt}
                    type="button"
                    variant={selected ? 'filled' : 'default'}
                    aria-pressed={selected}
                    aria-label={slotAccessibleName(slot, viewerTimeZone)}
                    onClick={() => selectSlot(slot, date)}
                    h="auto"
                    py="xs"
                    px="xs"
                    fw={400}
                    styles={{
                      label: {
                        whiteSpace: 'normal',
                        textAlign: 'center',
                        lineHeight: 1.2,
                      },
                    }}
                  >
                    {formatSlotLabel(slot, date, viewerTimeZone)}
                  </Button>
                );
              })}
            </SimpleGrid>
          </Stack>
        </Popover.Dropdown>
      </Popover>
    );
  };

  return (
    <Stack gap="xl" w="100%">
      {months.map((calendarMonth) => {
        const totalDays = daysInMonth(calendarMonth.year, calendarMonth.month);
        const leadingBlanks = mondayFirstWeekdayIndex(
          calendarMonth.year,
          calendarMonth.month,
          1,
        );
        const cells = [];
        for (let index = 0; index < leadingBlanks; index++) {
          cells.push(<div key={`blank-${index}`} aria-hidden="true" />);
        }
        for (let day = 1; day <= totalDays; day++) {
          const date = toIsoDate(calendarMonth.year, calendarMonth.month, day);
          const inWindow = daysByDate.has(date);
          if (inWindow) {
            cells.push(renderDayCell(date));
          } else {
            cells.push(
              <div
                key={date}
                aria-disabled="true"
                data-out-of-window="true"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: 48,
                  minWidth: 0,
                  opacity: 0.45,
                }}
              >
                <Text size="sm" c="dimmed">
                  {day}
                </Text>
              </div>,
            );
          }
        }

        return (
          <section
            key={calendarMonth.key}
            aria-labelledby={`month-${calendarMonth.key}`}
            style={{ width: '100%', maxWidth: '100%' }}
          >
            <Stack gap="xs">
              <Title order={2} size="h3" id={`month-${calendarMonth.key}`}>
                {calendarMonth.label}
              </Title>
              <SimpleGrid cols={7} spacing={4}>
                {WEEKDAYS.map((weekday) => (
                  <Text key={weekday} size="xs" c="dimmed" ta="center" fw={600}>
                    {weekday}
                  </Text>
                ))}
              </SimpleGrid>
              <SimpleGrid cols={7} spacing={4} verticalSpacing={4}>
                {cells}
              </SimpleGrid>
            </Stack>
          </section>
        );
      })}
    </Stack>
  );
}
