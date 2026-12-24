import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { jsonResponse, renderAt, setViewerTimeZone } from '../test/utils';

const meetingType = {
  id: 1,
  name: 'Intro call',
  description: 'A short hello',
  durationMinutes: 30,
};

const slot = (date: string, start: string, end: string) => ({
  startsAt: `${date}T${start}:00Z`,
  endsAt: `${date}T${end}:00Z`,
});

const slotCalendar = {
  timeZone: 'Europe/Berlin',
  days: [
    {
      date: '2026-12-21',
      slots: [slot('2026-12-21', '08:00', '08:30'), slot('2026-12-21', '08:30', '09:00')],
    },
    {
      date: '2026-12-22',
      slots: [slot('2026-12-22', '08:00', '08:30')],
    },
    { date: '2026-12-23', slots: [] },
    {
      date: '2026-12-24',
      slots: [slot('2026-12-24', '08:00', '08:30')],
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

const emptySlotCalendar = {
  timeZone: 'Europe/Berlin',
  days: slotCalendar.days.map((day) => ({ ...day, slots: [] })),
};

const booking = {
  id: 1,
  meetingTypeId: 1,
  meetingTypeName: 'Intro call',
  guestName: 'Ada Lovelace',
  startsAt: '2026-12-21T08:00:00Z',
  endsAt: '2026-12-21T08:30:00Z',
};

interface DetailFetchOptions {
  meetingTypeResponse?: () => Response;
  slotsResponse?: () => Response;
}

function stubDetailFetch(options: DetailFetchOptions = {}) {
  const meetingTypeFactory = options.meetingTypeResponse ?? (() => jsonResponse(meetingType));
  const slotsFactory =
    options.slotsResponse ?? (() => jsonResponse(slotCalendar));
  const fetchMock = vi.fn((input: RequestInfo | URL, _init?: RequestInit) => {
    const url = String(input);
    if (url === '/api/meeting-types/1') {
      return Promise.resolve(meetingTypeFactory());
    }
    if (url === '/api/meeting-types/1/slots') {
      return Promise.resolve(slotsFactory());
    }
    return Promise.reject(new Error(`Unexpected fetch: ${url}`));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('/booking/:meetingTypeId', () => {
  it('shows the meeting type header, time zone caption and month sections', async () => {
    setViewerTimeZone('UTC');
    stubDetailFetch();

    renderAt('/booking/1');

    expect(
      await screen.findByRole('heading', { name: 'Intro call' }),
    ).toBeInTheDocument();
    expect(screen.getByText('30 min')).toBeInTheDocument();
    expect(screen.getByText('A short hello')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to meeting types' })).toHaveAttribute(
      'href',
      '/booking',
    );
    expect(screen.getByText('Times shown in your time zone: UTC')).toBeInTheDocument();

    const monthHeadings = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent);
    expect(monthHeadings).toEqual(['December 2026', 'January 2027']);
    expect(screen.getAllByText('Mon')).toHaveLength(2);
    expect(screen.getAllByText('Sun')).toHaveLength(2);

    expect(
      screen.getByRole('button', { name: 'Monday, 21 December 2026, 2 slots' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Tuesday, 22 December 2026, 1 slot' }),
    ).toBeInTheDocument();

    const noSlots = screen.getByRole('button', {
      name: 'Saturday, 26 December 2026 — no free slots',
    });
    expect(noSlots).toBeDisabled();
    expect(
      screen.queryByRole('button', { name: /Sunday, 20 December 2026/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getAllByRole('button').filter((button) => button.getAttribute('aria-pressed') === 'true'),
    ).toHaveLength(0);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('loads the meeting type and slots in parallel behind a loading state', async () => {
    setViewerTimeZone('UTC');
    const pending: Array<{ url: string; resolve: (response: Response) => void }> = [];
    const fetchMock = vi.fn(
      (input: RequestInfo | URL) =>
        new Promise<Response>((resolve) => {
          pending.push({ url: String(input), resolve });
        }),
    );
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/booking/1');

    expect(
      screen.getByRole('status', { name: 'Loading meeting type and availability' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Intro call' })).not.toBeInTheDocument();
    expect(pending.map((request) => request.url).sort()).toEqual([
      '/api/meeting-types/1',
      '/api/meeting-types/1/slots',
    ]);

    await act(async () => {
      for (const request of pending) {
        request.resolve(
          request.url.endsWith('/slots')
            ? jsonResponse(slotCalendar)
            : jsonResponse(meetingType),
        );
      }
    });

    expect(
      await screen.findByRole('heading', { name: 'Intro call' }),
    ).toBeInTheDocument();
  });

  it('shows not found without fetching for a non-numeric id', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/booking/not-a-number');

    expect(
      await screen.findByRole('heading', { name: 'Meeting type not found' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to meeting types' })).toHaveAttribute(
      'href',
      '/booking',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows not found when the meeting type request returns 404', async () => {
    setViewerTimeZone('UTC');
    stubDetailFetch({
      meetingTypeResponse: () =>
        jsonResponse(
          {
            code: 'meeting_type_not_found',
            title: 'Meeting type not found',
            detail: 'Meeting type not found',
          },
          404,
        ),
    });

    renderAt('/booking/1');

    expect(
      await screen.findByRole('heading', { name: 'Meeting type not found' }),
    ).toBeInTheDocument();
  });

  it('shows not found when the slots request returns 404', async () => {
    setViewerTimeZone('UTC');
    stubDetailFetch({
      slotsResponse: () =>
        jsonResponse(
          {
            code: 'meeting_type_not_found',
            title: 'Meeting type not found',
            detail: 'Meeting type not found',
          },
          404,
        ),
    });

    renderAt('/booking/1');

    expect(
      await screen.findByRole('heading', { name: 'Meeting type not found' }),
    ).toBeInTheDocument();
  });

  it('shows an error alert and retries both requests', async () => {
    setViewerTimeZone('UTC');
    let failing = true;
    const fetchMock = vi.fn((input: RequestInfo | URL, _init?: RequestInit) => {
      const url = String(input);
      if (failing && url === '/api/meeting-types/1/slots') {
        return Promise.resolve(jsonResponse({ code: 'internal_error' }, 500));
      }
      if (url === '/api/meeting-types/1') {
        return Promise.resolve(jsonResponse(meetingType));
      }
      if (url === '/api/meeting-types/1/slots') {
        return Promise.resolve(jsonResponse(slotCalendar));
      }
      return Promise.reject(new Error(`Unexpected fetch: ${url}`));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/booking/1');

    expect(await screen.findByText('Could not load meeting type')).toBeInTheDocument();
    failing = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(
      await screen.findByRole('heading', { name: 'Intro call' }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('shows the global empty state when no day has free slots', async () => {
    setViewerTimeZone('UTC');
    stubDetailFetch({
      slotsResponse: () => jsonResponse(emptySlotCalendar),
    });

    renderAt('/booking/1');

    expect(
      await screen.findByText('No free slots in the next 14 days'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'December 2026' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to meeting types' })).toHaveAttribute(
      'href',
      '/booking',
    );
  });

  it('keeps out-of-window days visible but non-interactive with no popover or booking', async () => {
    setViewerTimeZone('UTC');
    const fetchMock = stubDetailFetch();

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });

    const december = screen.getByRole('region', { name: 'December 2026' });
    const outOfWindowDayNumber = within(december).getByText('20');
    const outOfWindowDay = outOfWindowDayNumber.closest('[aria-disabled="true"]');
    expect(outOfWindowDay).not.toBeNull();
    expect(outOfWindowDayNumber).toBeVisible();
    expect(outOfWindowDayNumber.closest('button')).toBeNull();
    expect(outOfWindowDay).toHaveAttribute('aria-disabled', 'true');
    expect(
      screen.queryByRole('button', { name: /Sunday, 20 December 2026/ }),
    ).not.toBeInTheDocument();

    fireEvent.click(outOfWindowDay!);
    fireEvent.keyDown(outOfWindowDay!, { key: 'Enter', code: 'Enter' });
    fireEvent.keyDown(outOfWindowDay!, { key: ' ', code: 'Space' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Your name' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Confirm booking' })).not.toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(([input]) => String(input) === '/api/bookings'),
    ).toBe(false);
  });

  it('opens a day popover with viewer-local slot labels', async () => {
    setViewerTimeZone('UTC');
    stubDetailFetch();

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });

    const dayButton = screen.getByRole('button', {
      name: 'Monday, 21 December 2026, 2 slots',
    });
    fireEvent.click(dayButton);

    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('heading', { name: 'Monday, 21 December 2026' }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('Times shown in your time zone: UTC'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('08:00–08:30')).toBeInTheDocument();
    expect(within(dialog).getByText('08:30–09:00')).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', {
        name: 'Monday, 21 December 2026, 08:00–08:30, UTC',
      }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', {
        name: 'Monday, 21 December 2026, 08:30–09:00, UTC',
      }),
    ).toBeInTheDocument();
  });

  it('prefixes slots with the viewer-local date when it differs from the Berlin date', async () => {
    setViewerTimeZone('Pacific/Honolulu');
    stubDetailFetch();

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });
    expect(
      screen.getByText('Times shown in your time zone: Pacific/Honolulu'),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Monday, 21 December 2026, 2 slots' }),
    );
    let dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('heading', { name: 'Sunday, 20 December 2026' }),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Sun 20 Dec, 22:00–22:30')).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', {
        name: 'Sunday, 20 December 2026, 22:00–22:30, Pacific/Honolulu',
      }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Tuesday, 22 December 2026, 1 slot' }),
    );
    dialog = await screen.findByRole('dialog');
    await waitFor(() => {
      expect(
        within(dialog).getByRole('heading', { name: 'Monday, 21 December 2026' }),
      ).toBeInTheDocument();
    });
    expect(within(dialog).getByText('Mon 21 Dec, 22:00–22:30')).toBeInTheDocument();
  });

  it('closes the popover on Escape and returns focus to the day button', async () => {
    setViewerTimeZone('UTC');
    stubDetailFetch();

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });
    const dayButton = screen.getByRole('button', {
      name: 'Monday, 21 December 2026, 2 slots',
    });

    fireEvent.click(dayButton);
    const dialog = await screen.findByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'Escape', code: 'Escape' });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(dayButton).toHaveFocus();
  });

  it('closes the popover on outside click and returns focus to the day button', async () => {
    setViewerTimeZone('UTC');
    stubDetailFetch();

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });
    const dayButton = screen.getByRole('button', {
      name: 'Monday, 21 December 2026, 2 slots',
    });

    fireEvent.click(dayButton);
    await screen.findByRole('dialog');
    fireEvent.mouseDown(document.body);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(dayButton).toHaveFocus();
  });

  it('replaces the open popover when another day is activated', async () => {
    setViewerTimeZone('UTC');
    stubDetailFetch();

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });

    fireEvent.click(
      screen.getByRole('button', { name: 'Monday, 21 December 2026, 2 slots' }),
    );
    let dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('heading', { name: 'Monday, 21 December 2026' }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Tuesday, 22 December 2026, 1 slot' }),
    );

    await waitFor(() => {
      expect(screen.getAllByRole('dialog')).toHaveLength(1);
    });
    dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByRole('heading', { name: 'Tuesday, 22 December 2026' }),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByRole('heading', { name: 'Monday, 21 December 2026' }),
    ).not.toBeInTheDocument();
  });

  it('selects a slot, marks it pressed, closes the popover and focuses the name input', async () => {
    setViewerTimeZone('UTC');
    const scrollIntoView = vi.mocked(Element.prototype.scrollIntoView);
    stubDetailFetch();

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });
    const dayButton = screen.getByRole('button', {
      name: 'Monday, 21 December 2026, 2 slots',
    });

    fireEvent.click(dayButton);
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: 'Monday, 21 December 2026, 08:00–08:30, UTC',
      }),
    );

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    const nameInput = screen.getByRole('textbox', { name: 'Your name' });
    expect(nameInput).toBeInTheDocument();
    expect(nameInput).toHaveFocus();
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'center',
    });
    expect(scrollIntoView.mock.contexts).toContain(nameInput);
    expect(screen.getByRole('button', { name: 'Confirm booking' })).toBeInTheDocument();

    fireEvent.click(dayButton);
    const reopened = await screen.findByRole('dialog');
    expect(
      within(reopened).getByRole('button', {
        name: 'Monday, 21 December 2026, 08:00–08:30, UTC',
      }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      within(reopened).getByRole('button', {
        name: 'Monday, 21 December 2026, 08:30–09:00, UTC',
      }),
    ).toHaveAttribute('aria-pressed', 'false');
  });

  it('refocuses and scrolls to the name input when the same slot is selected again', async () => {
    setViewerTimeZone('UTC');
    const scrollIntoView = vi.mocked(Element.prototype.scrollIntoView);
    stubDetailFetch();

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });
    const dayButton = screen.getByRole('button', {
      name: 'Monday, 21 December 2026, 2 slots',
    });

    fireEvent.click(dayButton);
    let dialog = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: 'Monday, 21 December 2026, 08:00–08:30, UTC',
      }),
    );
    const nameInput = await screen.findByRole('textbox', { name: 'Your name' });
    expect(nameInput).toHaveFocus();
    scrollIntoView.mockClear();

    nameInput.blur();
    fireEvent.click(dayButton);
    dialog = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: 'Monday, 21 December 2026, 08:00–08:30, UTC',
      }),
    );

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(nameInput).toHaveFocus();
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'center',
    });
    expect(scrollIntoView.mock.contexts).toContain(nameInput);
  });

  it('scrolls instantly to the name input when reduced motion is preferred', async () => {
    setViewerTimeZone('UTC');
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    const scrollIntoView = vi.mocked(Element.prototype.scrollIntoView);
    stubDetailFetch();

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });
    fireEvent.click(
      screen.getByRole('button', { name: 'Monday, 21 December 2026, 2 slots' }),
    );
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: 'Monday, 21 December 2026, 08:00–08:30, UTC',
      }),
    );

    const nameInput = await screen.findByRole('textbox', { name: 'Your name' });
    expect(nameInput).toHaveFocus();
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'center' });
  });

  it('clears the selected slot and submission error when changing day or slot while keeping the name', async () => {
    setViewerTimeZone('UTC');
    const baseFetch = stubDetailFetch();
    const fetchMock = vi.fn((input: RequestInfo | URL, _init?: RequestInit) => {
      if (String(input) === '/api/bookings') {
        return Promise.resolve(
          jsonResponse(
            {
              code: 'validation_failed',
              title: 'Validation failed',
              detail: 'Request validation failed',
              errors: { startsAt: 'Start time is not an available slot' },
            },
            400,
          ),
        );
      }
      return baseFetch(input);
    });
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });
    const mondayButton = screen.getByRole('button', {
      name: 'Monday, 21 December 2026, 2 slots',
    });
    fireEvent.click(mondayButton);
    let dialog = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: 'Monday, 21 December 2026, 08:00–08:30, UTC',
      }),
    );
    const nameInput = screen.getByRole('textbox', { name: 'Your name' });
    fireEvent.change(nameInput, { target: { value: 'Ada Lovelace' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));
    expect(await screen.findByText('Start time is not an available slot')).toBeInTheDocument();

    fireEvent.click(mondayButton);
    dialog = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: 'Monday, 21 December 2026, 08:30–09:00, UTC',
      }),
    );
    expect(screen.getByRole('textbox', { name: 'Your name' })).toHaveValue('Ada Lovelace');
    expect(screen.queryByText('Start time is not an available slot')).not.toBeInTheDocument();

    fireEvent.click(mondayButton);
    dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('button', {
        name: 'Monday, 21 December 2026, 08:30–09:00, UTC',
      }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      within(dialog).getByRole('button', {
        name: 'Monday, 21 December 2026, 08:00–08:30, UTC',
      }),
    ).toHaveAttribute('aria-pressed', 'false');
    fireEvent.keyDown(dialog, { key: 'Escape', code: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));
    expect(await screen.findByText('Start time is not an available slot')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Tuesday, 22 December 2026, 1 slot' }),
    );
    await screen.findByRole('dialog');
    expect(screen.queryByRole('textbox', { name: 'Your name' })).not.toBeInTheDocument();
    expect(screen.queryByText('Start time is not an available slot')).not.toBeInTheDocument();
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Tuesday, 22 December 2026, 08:00–08:30, UTC',
      }),
    );
    expect(screen.getByRole('textbox', { name: 'Your name' })).toHaveValue('Ada Lovelace');
  });

  it('validates the guest name on the client before submitting', async () => {
    setViewerTimeZone('UTC');
    const fetchMock = stubDetailFetch();

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });
    fireEvent.click(
      screen.getByRole('button', { name: 'Monday, 21 December 2026, 2 slots' }),
    );
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: 'Monday, 21 December 2026, 08:00–08:30, UTC',
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));
    expect(await screen.findByText('Name is required')).toBeInTheDocument();

    fireEvent.change(screen.getByRole('textbox', { name: 'Your name' }), {
      target: { value: '   ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));
    expect(await screen.findByText('Name is required')).toBeInTheDocument();

    fireEvent.change(screen.getByRole('textbox', { name: 'Your name' }), {
      target: { value: 'a'.repeat(201) },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));
    expect(
      await screen.findByText('Name must be at most 200 characters'),
    ).toBeInTheDocument();

    expect(fetchMock.mock.calls.some(([input]) => String(input) === '/api/bookings')).toBe(false);
  });

  it('shows server guest name errors under the field and other field errors near the calendar', async () => {
    setViewerTimeZone('UTC');
    const baseFetch = stubDetailFetch();
    const fetchMock = vi.fn((input: RequestInfo | URL, _init?: RequestInit) => {
      if (String(input) === '/api/bookings') {
        return Promise.resolve(
          jsonResponse(
            {
              code: 'validation_failed',
              title: 'Validation failed',
              detail: 'Request validation failed',
              errors: {
                guestName: 'Name is not acceptable',
                startsAt: 'Start time is not an available slot',
              },
            },
            400,
          ),
        );
      }
      return baseFetch(input);
    });
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });
    fireEvent.click(
      screen.getByRole('button', { name: 'Monday, 21 December 2026, 2 slots' }),
    );
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: 'Monday, 21 December 2026, 08:00–08:30, UTC',
      }),
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Your name' }), {
      target: { value: 'Ada Lovelace' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));

    expect(await screen.findByText('Name is not acceptable')).toBeInTheDocument();
    expect(screen.getByText('Start time is not an available slot')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Your name' })).toHaveValue('Ada Lovelace');
  });

  it('submits the trimmed name and selected slot and shows confirmation in place', async () => {
    setViewerTimeZone('UTC');
    let resolvePost: ((response: Response) => void) | undefined;
    const baseFetch = stubDetailFetch();
    const fetchMock = vi.fn((input: RequestInfo | URL, _init?: RequestInit) => {
      if (String(input) === '/api/bookings') {
        return new Promise<Response>((resolve) => {
          resolvePost = resolve;
        });
      }
      return baseFetch(input);
    });
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });
    fireEvent.click(
      screen.getByRole('button', { name: 'Monday, 21 December 2026, 2 slots' }),
    );
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: 'Monday, 21 December 2026, 08:00–08:30, UTC',
      }),
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Your name' }), {
      target: { value: '  Ada Lovelace  ' },
    });

    const confirmButton = screen.getByRole('button', { name: 'Confirm booking' });
    fireEvent.click(confirmButton);
    expect(confirmButton).toBeDisabled();
    expect(confirmButton).toHaveAttribute('aria-busy', 'true');

    const postCall = fetchMock.mock.calls.find(([input]) => String(input) === '/api/bookings');
    expect(postCall).toBeDefined();
    const [, init] = postCall!;
    expect(init?.method).toBe('POST');
    expect(init?.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(String(init?.body))).toEqual({
      meetingTypeId: 1,
      guestName: 'Ada Lovelace',
      startsAt: '2026-12-21T08:00:00Z',
    });

    await act(async () => {
      resolvePost?.(jsonResponse(booking, 201));
    });

    expect(
      await screen.findByRole('heading', { name: "You're booked!" }),
    ).toBeInTheDocument();
    expect(screen.getByText('Intro call')).toBeInTheDocument();
    expect(screen.getByText('Monday, 21 December 2026')).toBeInTheDocument();
    expect(screen.getByText('08:00–08:30')).toBeInTheDocument();
    expect(screen.getByText('Times shown in your time zone: UTC')).toBeInTheDocument();
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Book another meeting' })).toHaveAttribute(
      'href',
      '/booking',
    );
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
    expect(
      screen.queryByRole('button', { name: 'Monday, 21 December 2026, 2 slots' }),
    ).not.toBeInTheDocument();
  });

  it('does not restore confirmation after a reload or revisit', async () => {
    setViewerTimeZone('UTC');
    const baseFetch = stubDetailFetch();
    const fetchMock = vi.fn((input: RequestInfo | URL, _init?: RequestInit) => {
      if (String(input) === '/api/bookings') {
        return Promise.resolve(jsonResponse(booking, 201));
      }
      return baseFetch(input);
    });
    vi.stubGlobal('fetch', fetchMock);

    const view = renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });
    fireEvent.click(
      screen.getByRole('button', { name: 'Monday, 21 December 2026, 2 slots' }),
    );
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: 'Monday, 21 December 2026, 08:00–08:30, UTC',
      }),
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Your name' }), {
      target: { value: 'Ada Lovelace' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));
    await screen.findByRole('heading', { name: "You're booked!" });

    view.unmount();
    stubDetailFetch();
    renderAt('/booking/1');
    expect(
      await screen.findByRole('heading', { name: 'Intro call' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: "You're booked!" })).not.toBeInTheDocument();
  });

  it('handles a 409 conflict by closing the popup, clearing selection, keeping the name and refreshing slots', async () => {
    setViewerTimeZone('UTC');
    let slotsRequests = 0;
    const refreshedSlotCalendar = {
      ...slotCalendar,
      days: slotCalendar.days.map((day) =>
        day.date === '2026-12-21' ? { ...day, slots: [] } : day,
      ),
    };
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/meeting-types/1') {
        return Promise.resolve(jsonResponse(meetingType));
      }
      if (url === '/api/meeting-types/1/slots') {
        slotsRequests += 1;
        return Promise.resolve(
          jsonResponse(slotsRequests === 1 ? slotCalendar : refreshedSlotCalendar),
        );
      }
      if (url === '/api/bookings') {
        return Promise.resolve(
          jsonResponse(
            {
              code: 'slot_unavailable',
              title: 'Slot unavailable',
              detail: 'This slot has just been booked. Please choose another free slot.',
            },
            409,
          ),
        );
      }
      return Promise.reject(new Error(`Unexpected fetch: ${url}`));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });
    const mondayButton = screen.getByRole('button', {
      name: 'Monday, 21 December 2026, 2 slots',
    });
    fireEvent.click(mondayButton);
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: 'Monday, 21 December 2026, 08:00\u201308:30, UTC',
      }),
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Your name' }), {
      target: { value: 'Ada Lovelace' },
    });

    fireEvent.click(mondayButton);
    await screen.findByRole('dialog');
    fireEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));

    expect(
      await screen.findByText(
        'This slot has just been booked. Please choose another free slot.',
      ),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.queryByRole('textbox', { name: 'Your name' })).not.toBeInTheDocument();
    const emptyMonday = await screen.findByRole('button', {
      name: 'Monday, 21 December 2026 \u2014 no free slots',
    });
    expect(emptyMonday).toBeDisabled();
    expect(
      screen.queryByRole('button', { name: 'Monday, 21 December 2026, 2 slots' }),
    ).not.toBeInTheDocument();
    expect(slotsRequests).toBe(2);
    expect(
      screen.getAllByRole('button').filter((button) => button.getAttribute('aria-pressed') === 'true'),
    ).toHaveLength(0);
    expect(
      screen.getByRole('button', { name: 'Tuesday, 22 December 2026, 1 slot' }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Tuesday, 22 December 2026, 1 slot' }),
    );
    const nextDialog = await screen.findByRole('dialog');
    fireEvent.click(
      within(nextDialog).getByRole('button', {
        name: 'Tuesday, 22 December 2026, 08:00\u201308:30, UTC',
      }),
    );
    expect(screen.getByRole('textbox', { name: 'Your name' })).toHaveValue('Ada Lovelace');
    expect(
      screen.queryByText('This slot has just been booked. Please choose another free slot.'),
    ).not.toBeInTheDocument();
  });

  it('shows the global empty state after a 409 conflict empties the window', async () => {
    setViewerTimeZone('UTC');
    let slotsRequests = 0;
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/meeting-types/1') {
        return Promise.resolve(jsonResponse(meetingType));
      }
      if (url === '/api/meeting-types/1/slots') {
        slotsRequests += 1;
        return Promise.resolve(
          jsonResponse(slotsRequests === 1 ? slotCalendar : emptySlotCalendar),
        );
      }
      if (url === '/api/bookings') {
        return Promise.resolve(
          jsonResponse(
            {
              code: 'slot_unavailable',
              title: 'Slot unavailable',
              detail: 'This slot has just been booked. Please choose another free slot.',
            },
            409,
          ),
        );
      }
      return Promise.reject(new Error(`Unexpected fetch: ${url}`));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });
    fireEvent.click(
      screen.getByRole('button', { name: 'Monday, 21 December 2026, 2 slots' }),
    );
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: 'Monday, 21 December 2026, 08:00\u201308:30, UTC',
      }),
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Your name' }), {
      target: { value: 'Ada Lovelace' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));

    expect(
      await screen.findByText('This slot has just been booked. Please choose another free slot.'),
    ).toBeInTheDocument();
    expect(
      await screen.findByText('No free slots in the next 14 days'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'December 2026' })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Your name' })).not.toBeInTheDocument();
    expect(slotsRequests).toBe(2);
  });

  it.each([
    ['network', () => Promise.reject(new Error('network down'))],
    ['5xx', () => Promise.resolve(jsonResponse({ code: 'internal_error' }, 500))],
  ])(
    'shows a retry alert on submit %s error while preserving selection and name',
    async (_label, failedResponse) => {
      setViewerTimeZone('UTC');
      let attempts = 0;
      const baseFetch = stubDetailFetch();
      const fetchMock = vi.fn((input: RequestInfo | URL, _init?: RequestInit) => {
        if (String(input) === '/api/bookings') {
          attempts += 1;
          if (attempts === 1) {
            return failedResponse();
          }
          return Promise.resolve(jsonResponse(booking, 201));
        }
        return baseFetch(input);
      });
      vi.stubGlobal('fetch', fetchMock);

      renderAt('/booking/1');
      await screen.findByRole('heading', { name: 'Intro call' });
      fireEvent.click(
        screen.getByRole('button', { name: 'Monday, 21 December 2026, 2 slots' }),
      );
      const dialog = await screen.findByRole('dialog');
      fireEvent.click(
        within(dialog).getByRole('button', {
          name: 'Monday, 21 December 2026, 08:00–08:30, UTC',
        }),
      );
      fireEvent.change(screen.getByRole('textbox', { name: 'Your name' }), {
        target: { value: 'Ada Lovelace' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));

      expect(await screen.findByText('Could not confirm booking')).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Your name' })).toHaveValue('Ada Lovelace');

      fireEvent.click(
        screen.getByRole('button', { name: 'Monday, 21 December 2026, 2 slots' }),
      );
      const reopened = await screen.findByRole('dialog');
      expect(
        within(reopened).getByRole('button', {
          name: 'Monday, 21 December 2026, 08:00–08:30, UTC',
        }),
      ).toHaveAttribute('aria-pressed', 'true');
      fireEvent.keyDown(reopened, { key: 'Escape', code: 'Escape' });
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
      expect(
        await screen.findByRole('heading', { name: "You're booked!" }),
      ).toBeInTheDocument();
      expect(attempts).toBe(2);
    },
  );
});
