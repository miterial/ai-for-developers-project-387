import { expect as baseExpect } from '@playwright/test';

const expect = baseExpect.configure({ timeout: 15000 });

const TWO_MONTH_SLOT_CALENDAR = {
  timeZone: 'Europe/Berlin',
  days: [
    {
      date: '2026-12-21',
      slots: [
        { startsAt: '2026-12-21T08:00:00Z', endsAt: '2026-12-21T08:30:00Z' },
        { startsAt: '2026-12-21T08:30:00Z', endsAt: '2026-12-21T09:00:00Z' },
      ],
    },
    {
      date: '2026-12-22',
      slots: [{ startsAt: '2026-12-22T08:00:00Z', endsAt: '2026-12-22T08:30:00Z' }],
    },
    { date: '2026-12-23', slots: [] },
    {
      date: '2026-12-24',
      slots: [{ startsAt: '2026-12-24T08:00:00Z', endsAt: '2026-12-24T08:30:00Z' }],
    },
    { date: '2026-12-25', slots: [] },
    { date: '2026-12-26', slots: [] },
    { date: '2026-12-27', slots: [] },
    { date: '2026-12-28', slots: [] },
    { date: '2026-12-29', slots: [] },
    { date: '2026-12-30', slots: [] },
    { date: '2026-12-31', slots: [] },
    { date: '2027-01-01', slots: [] },
    { date: '2027-01-02', slots: [] },
    { date: '2027-01-03', slots: [] },
  ],
};

const TIME_ZONE = 'Europe/Berlin';
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function toAdminDate(fullDate) {
  const match = /^[A-Za-z]+, (\d{1,2}) ([A-Za-z]+) (\d{4})$/.exec(fullDate);
  if (match === null) {
    throw new Error(`Unexpected full date label: ${fullDate}`);
  }
  const day = Number(match[1]);
  const monthIndex = MONTHS.indexOf(match[2]);
  const year = Number(match[3]);
  const date = new Date(Date.UTC(year, monthIndex, day));
  const weekday = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    timeZone: 'UTC',
  }).format(date);
  const month = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    timeZone: 'UTC',
  }).format(date);
  return `${weekday} ${day} ${month} ${year}`;
}

function fullDateFromDayLabel(label) {
  const match = /^(.*), \d+ slots?$/.exec(label ?? '');
  if (match === null) {
    throw new Error(`Unexpected day button label: ${label}`);
  }
  return match[1];
}

async function createMeetingType(page, { name, description, durationMinutes }) {
  await page.getByLabel('Name', { exact: true }).fill(name);
  await page.getByLabel('Description', { exact: true }).fill(description);
  await page.getByLabel('Duration in minutes', { exact: true }).fill(String(durationMinutes));
  await page.getByRole('button', { name: 'Create meeting type' }).click();
  await expect(page.getByText('Meeting type created')).toBeVisible();
  await expect(page.getByText(name, { exact: true })).toBeVisible();
}

async function openRouteMockedTwoMonthCalendar(
  browser,
  baseURL,
  meetingTypeName,
  contextOptions,
) {
  const context = await browser.newContext({
    baseURL,
    timezoneId: TIME_ZONE,
    ...contextOptions,
  });
  const page = await context.newPage();
  await page.route('**/api/meeting-types/*/slots', async (route) => {
    if (route.request().method() !== 'GET') {
      await route.continue();
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(TWO_MONTH_SLOT_CALENDAR),
    });
  });
  await openBookingDetail(page, meetingTypeName);
  await expect(page.getByRole('heading', { name: 'December 2026', level: 2 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'January 2027', level: 2 })).toBeVisible();
  return { context, page };
}

async function expectCompactSideBySideCalendar(page, { maxDayWidth }) {
  const december = page.getByRole('region', { name: 'December 2026' });
  const january = page.getByRole('region', { name: 'January 2027' });
  await expect(december).toBeVisible();
  await expect(january).toBeVisible();

  const decemberBox = await december.boundingBox();
  const januaryBox = await january.boundingBox();
  if (decemberBox === null || januaryBox === null) {
    throw new Error('Expected both month grids to be visible');
  }
  expect(Math.abs(decemberBox.y - januaryBox.y)).toBeLessThanOrEqual(16);
  expect(decemberBox.x + decemberBox.width).toBeLessThanOrEqual(januaryBox.x + 1);

  const dayButton = page.getByRole('button', { name: /, \d+ slots?$/ }).first();
  await expect(dayButton).toBeVisible();
  const dayBox = await dayButton.boundingBox();
  if (dayBox === null) {
    throw new Error('Expected a day button to be visible');
  }
  expect(dayBox.width).toBeLessThanOrEqual(maxDayWidth);
  expect(dayBox.height).toBeLessThanOrEqual(44);
  const overflowingDayButtons = await page
    .getByRole('region', { name: /^(December 2026|January 2027)$/ })
    .getByRole('button')
    .evaluateAll((buttons) =>
      buttons
        .filter(
          (button) =>
            button.scrollWidth > button.clientWidth + 1 ||
            button.scrollHeight > button.clientHeight + 1,
        )
        .map((button) => button.getAttribute('aria-label') ?? button.textContent),
    );
  expect(overflowingDayButtons).toEqual([]);

  const fitsViewport = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(fitsViewport).toBe(true);
}

async function expectCompactTwoMonthLayouts(browser, baseURL, meetingTypeName) {
  const layouts = [
    { contextOptions: {}, maxDayWidth: 80 },
    {
      contextOptions: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
      maxDayWidth: 36,
    },
  ];
  for (const { contextOptions, maxDayWidth } of layouts) {
    const { context, page } = await openRouteMockedTwoMonthCalendar(
      browser,
      baseURL,
      meetingTypeName,
      contextOptions,
    );
    try {
      await expectCompactSideBySideCalendar(page, { maxDayWidth });
    } finally {
      await context.close();
    }
  }
}

async function openBookingDetail(page, meetingTypeName) {
  await page.goto('/booking');
  await expect(page.getByRole('heading', { name: 'Book a meeting' })).toBeVisible();
  await page.getByRole('link', { name: new RegExp(meetingTypeName) }).click();
  await expect(page.getByRole('heading', { name: meetingTypeName, level: 1 })).toBeVisible();
  await expect(
    page.getByText(`Times shown in your time zone: ${TIME_ZONE}`),
  ).toBeVisible();
}

async function openDay(page, dayButton) {
  await expect(dayButton).toBeEnabled();
  const label = await dayButton.getAttribute('aria-label');
  const fullDate = fullDateFromDayLabel(label);
  await dayButton.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const hasOverflowingSlotButton = await page.getByRole('dialog').evaluate((dialog) =>
    Array.from(dialog.querySelectorAll('button')).some(
      (button) => button.scrollWidth > button.clientWidth + 1,
    ),
  );
  expect(hasOverflowingSlotButton).toBe(false);
  return fullDate;
}

async function openFirstAvailableDay(page) {
  const dayButton = page.getByRole('button', { name: /, \d+ slots?$/ }).first();
  return { fullDate: await openDay(page, dayButton), dayButton };
}

async function selectSlot(page, fullDate, timeRange) {
  const dialog = page.getByRole('dialog');
  await dialog
    .getByRole('button', { name: `${fullDate}, ${timeRange}, ${TIME_ZONE}` })
    .click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  const nameInput = page.getByRole('textbox', { name: 'Your name' });
  await expect(nameInput).toBeVisible();
  await expect(nameInput).toBeFocused();
  await expect
    .poll(() =>
      nameInput.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return rect.top >= 0 && rect.bottom <= window.innerHeight;
      }),
    )
    .toBe(true);
  const fitsViewport = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(fitsViewport).toBe(true);
}

async function confirmBooking(page, guestName) {
  await page.getByRole('textbox', { name: 'Your name' }).fill(guestName);
  await page.getByRole('button', { name: 'Confirm booking' }).click();
}

async function expectConfirmation(page, { meetingTypeName, guestName, timeRange }) {
  await expect(page.getByRole('heading', { name: "You're booked!", level: 1 })).toBeVisible();
  await expect(page.getByText(meetingTypeName, { exact: true })).toBeVisible();
  await expect(page.getByText(guestName, { exact: true })).toBeVisible();
  await expect(page.getByText(timeRange, { exact: true })).toBeVisible();
  await expect(
    page.getByText(`Times shown in your time zone: ${TIME_ZONE}`),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Book another meeting' })).toHaveAttribute(
    'href',
    '/booking',
  );
  await expect(page.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
}

export async function runScenario({ browser, baseURL, restartBackend }) {
  const fullDayName = 'Full day offsite';
  const shortName = 'Quick sync';

  const context = await browser.newContext({ baseURL, timezoneId: TIME_ZONE });
  const page = await context.newPage();

  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Calendar owner' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Create meeting type' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Meeting types' })).toBeVisible();
  await expect(page.getByText('No meeting types yet')).toBeVisible();
  await page.getByRole('button', { name: '30 min' }).click();
  await expect(page.getByLabel('Duration in minutes', { exact: true })).toHaveValue('30');

  await createMeetingType(page, {
    name: fullDayName,
    description: 'Blocks the whole day',
    durationMinutes: 540,
  });
  await createMeetingType(page, {
    name: shortName,
    description: 'Half hour chat',
    durationMinutes: 30,
  });
  await expect(page.getByText('Full day offsite', { exact: true })).toBeVisible();
  await expect(page.getByText('Quick sync', { exact: true })).toBeVisible();

  await expectCompactTwoMonthLayouts(browser, baseURL, shortName);

  await openBookingDetail(page, fullDayName);
  const { dayButton: fullDayButton, fullDate: fullDayDate } = await openFirstAvailableDay(page);
  await selectSlot(page, fullDayDate, '09:00–18:00');
  const fullDayLabel = await fullDayButton.getAttribute('aria-label');

  const conflictContext = await browser.newContext({ baseURL, timezoneId: TIME_ZONE });
  const conflictPage = await conflictContext.newPage();
  await openBookingDetail(conflictPage, fullDayName);
  const conflictDayButton = conflictPage.getByRole('button', { name: fullDayLabel });
  await openDay(conflictPage, conflictDayButton);
  await selectSlot(conflictPage, fullDayDate, '09:00–18:00');
  await conflictPage.getByRole('textbox', { name: 'Your name' }).fill('Grace Hopper');

  await confirmBooking(page, 'Ada Lovelace');
  await expectConfirmation(page, {
    meetingTypeName: fullDayName,
    guestName: 'Ada Lovelace',
    timeRange: '09:00–18:00',
  });

  await page.goto('/admin/meetings');
  await expect(page.getByRole('heading', { name: 'Calendar owner' })).toBeVisible();
  await expect(page.getByText('Times shown in Europe/Berlin')).toBeVisible();
  for (const column of ['Meeting type', 'Guest', 'Date', 'Time']) {
    await expect(page.getByRole('columnheader', { name: column })).toBeVisible();
  }
  const fullDayRow = page.getByRole('row').filter({ hasText: 'Ada Lovelace' });
  await expect(fullDayRow).toContainText(fullDayName);
  await expect(fullDayRow).toContainText(toAdminDate(fullDayDate));
  await expect(fullDayRow).toContainText('09:00–18:00');

  await conflictPage.getByRole('button', { name: 'Confirm booking' }).click();
  await expect(conflictPage.getByText('Slot unavailable')).toBeVisible();
  await expect(
    conflictPage.getByText(
      'This slot has just been booked. Please choose another free slot.',
    ),
  ).toBeVisible();
  await expect(conflictPage.getByRole('dialog')).not.toBeVisible();
  await expect(
    conflictPage.getByRole('textbox', { name: 'Your name' }),
  ).toHaveCount(0);
  await expect(
    conflictPage.getByRole('button', { name: 'Confirm booking' }),
  ).toHaveCount(0);
  const emptyFullDayButton = conflictPage.getByRole('button', {
    name: `${fullDayDate} — no free slots`,
  });
  await expect(emptyFullDayButton).toBeDisabled();
  const remainingFullDayButton = conflictPage.getByRole('button', { name: /, 1 slot$/ }).first();
  await openDay(conflictPage, remainingFullDayButton);
  await conflictPage.getByRole('dialog').getByRole('button').click();
  await expect(conflictPage.getByRole('textbox', { name: 'Your name' })).toHaveValue(
    'Grace Hopper',
  );
  await conflictContext.close();

  await openBookingDetail(page, shortName);
  const { fullDate: shortDate } = await openFirstAvailableDay(page);
  await selectSlot(page, shortDate, '09:00–09:30');
  await confirmBooking(page, 'Barbara Liskov');
  await expectConfirmation(page, {
    meetingTypeName: shortName,
    guestName: 'Barbara Liskov',
    timeRange: '09:00–09:30',
  });

  await page.getByRole('link', { name: 'Book another meeting' }).click();
  await expect(page.getByRole('heading', { name: 'Book a meeting' })).toBeVisible();
  await page.getByRole('link', { name: new RegExp(shortName) }).click();
  await expect(page.getByRole('heading', { name: shortName, level: 1 })).toBeVisible();
  const sameShortDay = page.getByRole('button', { name: `${shortDate}, 17 slots` });
  await openDay(page, sameShortDay);
  await selectSlot(page, shortDate, '09:30–10:00');
  await confirmBooking(page, 'Ken Thompson');
  await expectConfirmation(page, {
    meetingTypeName: shortName,
    guestName: 'Ken Thompson',
    timeRange: '09:30–10:00',
  });

  await restartBackend();

  const persistenceContext = await browser.newContext({ baseURL, timezoneId: TIME_ZONE });
  const persistencePage = await persistenceContext.newPage();
  await persistencePage.goto('/booking');
  await expect(
    persistencePage.getByRole('heading', { name: 'Book a meeting' }),
  ).toBeVisible();
  await expect(persistencePage.getByText(fullDayName, { exact: true })).toBeVisible();
  await expect(persistencePage.getByText(shortName, { exact: true })).toBeVisible();

  await persistencePage.goto('/admin/meetings');
  await expect(persistencePage.getByText('Times shown in Europe/Berlin')).toBeVisible();
  const adaRow = persistencePage.getByRole('row').filter({ hasText: 'Ada Lovelace' });
  await expect(adaRow).toContainText(fullDayName);
  await expect(adaRow).toContainText(toAdminDate(fullDayDate));
  await expect(adaRow).toContainText('09:00–18:00');
  const barbaraRow = persistencePage.getByRole('row').filter({ hasText: 'Barbara Liskov' });
  await expect(barbaraRow).toContainText(shortName);
  await expect(barbaraRow).toContainText(toAdminDate(shortDate));
  await expect(barbaraRow).toContainText('09:00–09:30');
  const kenRow = persistencePage.getByRole('row').filter({ hasText: 'Ken Thompson' });
  await expect(kenRow).toContainText(shortName);
  await expect(kenRow).toContainText(toAdminDate(shortDate));
  await expect(kenRow).toContainText('09:30–10:00');

  await persistencePage.goto('/booking/999999');
  await expect(
    persistencePage.getByRole('heading', { name: 'Meeting type not found', level: 1 }),
  ).toBeVisible();
  await expect(
    persistencePage.getByRole('link', { name: 'Back to meeting types' }),
  ).toHaveAttribute('href', '/booking');
  expect(new URL(persistencePage.url()).pathname).toBe('/booking/999999');
  await persistenceContext.close();

  const mobileContext = await browser.newContext({
    baseURL,
    timezoneId: TIME_ZONE,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const mobilePage = await mobileContext.newPage();
  await mobilePage.goto('/booking');
  await expect(mobilePage.getByRole('heading', { name: 'Book a meeting' })).toBeVisible();
  await mobilePage.getByRole('link', { name: new RegExp(shortName) }).click();
  await expect(mobilePage.getByRole('heading', { name: shortName, level: 1 })).toBeVisible();
  const { fullDate: mobileDate } = await openFirstAvailableDay(mobilePage);
  const dialogBox = await mobilePage.getByRole('dialog').boundingBox();
  if (dialogBox === null) {
    throw new Error('Expected the slot popup to be visible');
  }
  expect(dialogBox.width).toBeGreaterThanOrEqual(350);
  expect(dialogBox.x).toBeGreaterThanOrEqual(0);
  expect(dialogBox.x + dialogBox.width).toBeLessThanOrEqual(390);
  await selectSlot(mobilePage, mobileDate, '10:00–10:30');
  const fitsViewport = await mobilePage.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(fitsViewport).toBe(true);
  await confirmBooking(mobilePage, 'Mobile Guest');
  await expectConfirmation(mobilePage, {
    meetingTypeName: shortName,
    guestName: 'Mobile Guest',
    timeRange: '10:00–10:30',
  });
  await mobileContext.close();

  await context.close();
}
