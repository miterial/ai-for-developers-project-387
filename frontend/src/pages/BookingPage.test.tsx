import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { jsonResponse, renderAt } from '../test/utils';

const meetingTypes = [
  {
    id: 1,
    name: 'Intro call',
    description: 'A short hello',
    durationMinutes: 30,
  },
  {
    id: 2,
    name: 'Deep dive',
    description: null,
    durationMinutes: 60,
  },
];

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('/booking', () => {
  it('shows meeting type cards with name, duration, description and links', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(meetingTypes));
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/booking');

    expect(screen.getByRole('heading', { name: 'Book a meeting' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
    expect(await screen.findByText('Intro call')).toBeInTheDocument();
    expect(screen.getByText('30 min')).toBeInTheDocument();
    expect(screen.getByText('A short hello')).toBeInTheDocument();
    expect(screen.getByText('Deep dive')).toBeInTheDocument();
    expect(screen.getByText('60 min')).toBeInTheDocument();

    expect(screen.getByRole('link', { name: /Intro call/ })).toHaveAttribute(
      'href',
      '/booking/1',
    );
    expect(screen.getByRole('link', { name: /Deep dive/ })).toHaveAttribute(
      'href',
      '/booking/2',
    );
    expect(fetchMock).toHaveBeenCalledWith('/api/meeting-types');
  });

  it('shows a loading state while meeting types load', async () => {
    let resolveFetch: ((response: Response) => void) | undefined;
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/booking');

    expect(
      screen.getByRole('status', { name: 'Loading meeting types' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Loading meeting types')).toBeInTheDocument();
    expect(screen.queryByText('No meeting types yet')).not.toBeInTheDocument();

    await act(async () => {
      resolveFetch?.(jsonResponse([]));
    });

    expect(await screen.findByText('No meeting types yet')).toBeInTheDocument();
  });

  it('shows an empty state with a link home', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse([])));

    renderAt('/booking');

    expect(await screen.findByText('No meeting types yet')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Back to home' }));
    expect(screen.getByRole('heading', { name: 'MeetMe' })).toBeInTheDocument();
  });

  it('shows an error alert and retries the request', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(jsonResponse(meetingTypes));
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/booking');

    expect(await screen.findByText('Could not load meeting types')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Intro call')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
