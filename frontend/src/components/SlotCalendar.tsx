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

const COMPACT_DAY_BUTTON_PROPS = {
  p: 2,
  h: '100%',
  w: '100%',
  style: { minWidth: 0 },
};
const DAY_NUMBER_FONT_SIZE = { base: 11, sm: 13 };
const DAY_CAPTION_FONT_SIZE = { base: 9, sm: 11 };
const DAY_NUMBER_LINE_HEIGHT = 1.1;
const DAY_CAPTION_LINE_HEIGHT = 1.05;
const OUT_OF_WINDOW_MIN_HEIGHT = 34;

function DayFace({
  day,
  caption,
  muted = false,
}: {
  day: number;
  caption: string;
  muted?: boolean;
}) {
  return (
    <Stack gap={0} align="center" w="100%">
      <Text fw={600} fz={DAY_NUMBER_FONT_SIZE} lh={DAY_NUMBER_LINE_HEIGHT}>
        {day}
      </Text>
      <Text
        c={muted ? 'dimmed' : undefined}
        fz={DAY_CAPTION_FONT_SIZE}
        ta="center"
        lh={DAY_CAPTION_LINE_HEIGHT}
      >
        {caption}
      </Text>
    </Stack>
  );
}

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
          {...COMPACT_DAY_BUTTON_PROPS}
        >
          <DayFace day={parts.day} caption="No slots" muted />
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
            {...COMPACT_DAY_BUTTON_PROPS}
          >
            <DayFace day={parts.day} caption={countLabel} />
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
    <SimpleGrid
      cols={months.length}
      spacing={8}
      verticalSpacing={8}
      w="100%"
      style={{ alignItems: 'start' }}
    >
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
                  minHeight: OUT_OF_WINDOW_MIN_HEIGHT,
                  minWidth: 0,
                  opacity: 0.45,
                }}
              >
                <Text
                  fz={DAY_NUMBER_FONT_SIZE}
                  c="dimmed"
                  lh={DAY_NUMBER_LINE_HEIGHT}
                >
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
            style={{ width: '100%', maxWidth: '100%', minWidth: 0 }}
          >
            <Stack gap={4}>
              <Title
                order={2}
                id={`month-${calendarMonth.key}`}
                fz={{ base: 14, sm: 18 }}
                lh={1.2}
              >
                {calendarMonth.label}
              </Title>
              <SimpleGrid cols={7} spacing={2}>
                {WEEKDAYS.map((weekday) => (
                  <Text
                    key={weekday}
                    c="dimmed"
                    ta="center"
                    fw={600}
                    fz={{ base: 10, sm: 11 }}
                    lh={1.2}
                  >
                    {weekday}
                  </Text>
                ))}
              </SimpleGrid>
              <SimpleGrid cols={7} spacing={2} verticalSpacing={2}>
                {cells}
              </SimpleGrid>
            </Stack>
          </section>
        );
      })}
    </SimpleGrid>
  );
}
