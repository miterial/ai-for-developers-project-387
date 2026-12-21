export interface DateParts {
  year: number;
  month: number;
  day: number;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function parseIsoDate(date: string): DateParts {
  const [year, month, day] = date.split('-').map(Number);
  return { year, month, day };
}

export function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function mondayFirstWeekdayIndex(year: number, month: number, day: number): number {
  const sundayFirst = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return (sundayFirst + 6) % 7;
}

function datePartsMap(parts: Intl.DateTimeFormatPart[]): Record<string, string> {
  const result: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      result[part.type] = part.value;
    }
  }
  return result;
}

function formatInstantParts(
  iso: string,
  timeZone: string,
  options: Intl.DateTimeFormatOptions,
  locale = 'en-US',
): Record<string, string> {
  return datePartsMap(
    new Intl.DateTimeFormat(locale, { ...options, timeZone }).formatToParts(new Date(iso)),
  );
}

function utcDate(parts: DateParts): Date {
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
}

export function formatMonthHeading(year: number, month: number): string {
  const date = new Date(Date.UTC(year, month - 1, 1));
  const monthLabel = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    timeZone: 'UTC',
  }).format(date);
  return `${monthLabel} ${year}`;
}

export function formatShortDate(parts: DateParts): string {
  const date = utcDate(parts);
  const weekday = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    timeZone: 'UTC',
  }).format(date);
  const month = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    timeZone: 'UTC',
  }).format(date);
  return `${weekday} ${parts.day} ${month}`;
}

export function formatFullDate(parts: DateParts): string {
  const date = utcDate(parts);
  const weekday = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    timeZone: 'UTC',
  }).format(date);
  const month = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    timeZone: 'UTC',
  }).format(date);
  return `${weekday}, ${parts.day} ${month} ${parts.year}`;
}

export function getViewerTimeZone(): string {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return zone && zone.length > 0 ? zone : 'UTC';
  } catch {
    return 'UTC';
  }
}

export function formatInstantTime(iso: string, timeZone: string): string {
  const parts = formatInstantParts(
    iso,
    timeZone,
    { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' },
    'en-GB',
  );
  return `${parts.hour}:${parts.minute}`;
}

export function formatInstantDateKey(iso: string, timeZone: string): string {
  const parts = formatInstantParts(iso, timeZone, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function formatInstantShortDate(iso: string, timeZone: string): string {
  const parts = formatInstantParts(iso, timeZone, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  return `${parts.weekday} ${parts.day} ${parts.month}`;
}

export function formatInstantDateWithYear(iso: string, timeZone: string): string {
  const parts = formatInstantParts(iso, timeZone, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return `${parts.weekday} ${parts.day} ${parts.month} ${parts.year}`;
}

export function formatInstantTimeRange(
  startIso: string,
  endIso: string,
  timeZone: string,
): string {
  return `${formatInstantTime(startIso, timeZone)}–${formatInstantTime(endIso, timeZone)}`;
}

export function formatInstantFullDate(iso: string, timeZone: string): string {
  const parts = formatInstantParts(iso, timeZone, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year}`;
}
