import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { jsonResponse, renderAt, setViewerTimeZone } from '../test/utils';

const bookings = [
  {
    id: 1,
    meetingTypeId: 1,
    meetingTypeName: 'Intro call',
    guestName: 'Ada Lovelace',
    startsAt: '2026-12-21T09:00:00Z',
    endsAt: '2026-12-21T09:30:00Z',
  },
  {
    id: 2,
    meetingTypeId: 2,
    meetingTypeName: 'Deep dive',
    guestName: 'Grace Hopper',
    startsAt: '2026-12-22T13:00:00Z',
    endsAt: '2026-12-22T14:00:00Z',
  },
];

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('/admin/meetings upcoming bookings', () => {
  it('shows owner navigation with upcoming bookings active, the table in Berlin time, and no actions', async () => {
    setViewerTimeZone('America/New_York');
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(bookings));
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/admin/meetings');

    expect(screen.getByRole('heading', { name: 'Calendar owner' })).toBeInTheDocument();
    const navigation = screen.getByRole('navigation', { name: 'Owner navigation' });
    const meetingTypesLink = within(navigation).getByRole('link', {
      name: 'Meeting types',
    });
    expect(meetingTypesLink).toHaveAttribute('href', '/admin');
    expect(meetingTypesLink).not.toHaveAttribute('aria-current');
    const upcomingLink = within(navigation).getByRole('link', {
      name: 'Upcoming bookings',
    });
    expect(upcomingLink).toHaveAttribute('href', '/admin/meetings');
    expect(upcomingLink).toHaveAttribute('aria-current', 'page');

    const table = await screen.findByRole('table');
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['Meeting type', 'Guest', 'Date', 'Time']);

    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(3);
    expect(
      within(rows[1])
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['Intro call', 'Ada Lovelace', 'Mon 21 Dec 2026', '10:00–10:30']);
    expect(
      within(rows[2])
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['Deep dive', 'Grace Hopper', 'Tue 22 Dec 2026', '14:00–15:00']);

    expect(screen.getByText('Times shown in Europe/Berlin')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toBe('/api/bookings');
    expect(
      screen.queryByRole('button', { name: /cancel|edit|delete/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /cancel|edit|delete/i })).not.toBeInTheDocument();
  });

  it('shows a loading skeleton and then the empty state', async () => {
    let resolveFetch: ((response: Response) => void) | undefined;
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            resolveFetch = resolve;
          }),
      ),
    );

    renderAt('/admin/meetings');

    expect(
      screen.getByRole('status', { name: 'Loading upcoming bookings' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('No upcoming bookings')).not.toBeInTheDocument();

    await act(async () => {
      resolveFetch?.(jsonResponse([]));
    });

    expect(await screen.findByText('No upcoming bookings')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows an error alert and retries loading', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(jsonResponse(bookings));
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/admin/meetings');

    expect(await screen.findByText('Could not load upcoming bookings')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('refreshes on demand when Refresh is pressed', async () => {
    const refreshedBooking = {
      ...bookings[0],
      id: 3,
      guestName: 'Alan Turing',
      startsAt: '2026-12-23T09:00:00Z',
      endsAt: '2026-12-23T09:30:00Z',
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(bookings))
      .mockResolvedValueOnce(jsonResponse([refreshedBooking]));
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/admin/meetings');
    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));

    expect(await screen.findByText('Alan Turing')).toBeInTheDocument();
    expect(screen.queryByText('Ada Lovelace')).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not poll or prune loaded booking rows as time passes', async () => {
    const pastBooking = {
      ...bookings[0],
      startsAt: '2020-01-01T09:00:00Z',
      endsAt: '2020-01-01T09:30:00Z',
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([pastBooking]));
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/admin/meetings');
    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument();

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });

    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('renders all booking columns as cards on narrow screens', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: query.includes('48em'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse([bookings[0]])));

    renderAt('/admin/meetings');

    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    for (const label of ['Meeting type', 'Guest', 'Date', 'Time']) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
    expect(screen.getByText('Intro call')).toBeInTheDocument();
    expect(screen.getByText('Mon 21 Dec 2026')).toBeInTheDocument();
    expect(screen.getByText('10:00–10:30')).toBeInTheDocument();
    expect(screen.getByText('Times shown in Europe/Berlin')).toBeInTheDocument();
  });
});
