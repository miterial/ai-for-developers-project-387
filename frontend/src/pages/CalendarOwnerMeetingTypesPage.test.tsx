import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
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

describe('/admin meeting types', () => {
  it('shows the owner header, navigation, and create form', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(meetingTypes));
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/admin');

    expect(screen.getByRole('heading', { name: 'Calendar owner' })).toBeInTheDocument();
    const navigation = screen.getByRole('navigation', { name: 'Owner navigation' });
    const meetingTypesLink = within(navigation).getByRole('link', {
      name: 'Meeting types',
    });
    expect(meetingTypesLink).toHaveAttribute('href', '/admin');
    expect(meetingTypesLink).toHaveAttribute('aria-current', 'page');
    const upcomingLink = within(navigation).getByRole('link', {
      name: 'Upcoming bookings',
    });
    expect(upcomingLink).toHaveAttribute('href', '/admin/meetings');
    expect(upcomingLink).not.toHaveAttribute('aria-current');

    expect(
      screen.getByRole('heading', { name: 'Create meeting type' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Meeting types' })).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
    expect(screen.getByLabelText(/Description/)).toBeInTheDocument();
    expect(screen.getByLabelText('Duration in minutes')).toBeInTheDocument();
    expect(
      screen.getByText('Must fit the 09:00–18:00 working day'),
    ).toBeInTheDocument();
    const presets = screen.getByRole('group', { name: 'Preset durations' });
    expect(within(presets).getByRole('button', { name: '15 min' })).toBeInTheDocument();
    expect(within(presets).getByRole('button', { name: '30 min' })).toBeInTheDocument();
    expect(within(presets).getByRole('button', { name: '1 hour' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create meeting type' })).toBeInTheDocument();

    await screen.findByText('Intro call');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toBe('/api/meeting-types');
  });

  it('has no public links to owner routes from the landing and booking pages', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(meetingTypes)));

    const { unmount } = renderAt('/');
    expect(document.querySelector('a[href^="/admin"]')).toBeNull();
    unmount();

    renderAt('/booking');
    await screen.findByText('Intro call');
    expect(document.querySelector('a[href^="/admin"]')).toBeNull();
  });

  it('keeps redirecting unknown paths to the landing page', () => {
    renderAt('/admin/foo');

    expect(screen.getByRole('heading', { name: 'MeetMe' })).toBeInTheDocument();
  });

  it('lists meeting types in order with duration and optional description, without edit or delete controls', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(meetingTypes)));

    renderAt('/admin');

    expect(await screen.findByText('Intro call')).toBeInTheDocument();
    const listSection = screen.getByRole('region', { name: 'Meeting types' });
    const names = within(listSection)
      .getAllByText(/Intro call|Deep dive/)
      .map((element) => element.textContent);
    expect(names).toEqual(['Intro call', 'Deep dive']);
    expect(within(listSection).getByText('30 min')).toBeInTheDocument();
    expect(within(listSection).getByText('A short hello')).toBeInTheDocument();
    expect(within(listSection).getByText('60 min')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /edit/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /delete/i })).not.toBeInTheDocument();
  });

  it('shows a loading skeleton while the list loads', async () => {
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

    renderAt('/admin');

    expect(
      screen.getByRole('status', { name: 'Loading meeting types' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('No meeting types yet')).not.toBeInTheDocument();

    await act(async () => {
      resolveFetch?.(jsonResponse([]));
    });

    expect(await screen.findByText('No meeting types yet')).toBeInTheDocument();
  });

  it('shows an error alert and retries loading the list', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(jsonResponse(meetingTypes));
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/admin');

    expect(await screen.findByText('Could not load meeting types')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Intro call')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('validates fields on the client before submitting', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(meetingTypes));
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/admin');
    await screen.findByText('Intro call');

    fireEvent.click(screen.getByRole('button', { name: 'Create meeting type' }));

    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription(/Name is required/);
    expect(screen.getByLabelText('Duration in minutes')).toHaveAccessibleDescription(/Duration is required/);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'a'.repeat(201) },
    });
    fireEvent.change(screen.getByLabelText(/Description/), {
      target: { value: 'b'.repeat(2001) },
    });
    fireEvent.change(screen.getByLabelText('Duration in minutes'), { target: { value: '541' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create meeting type' }));

    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription(
      /Name must be at most 200 characters/,
    );
    expect(screen.getByLabelText(/Description/)).toHaveAccessibleDescription(
      /Description must be at most 2000 characters/,
    );
    expect(screen.getByLabelText('Duration in minutes')).toHaveAccessibleDescription(
      /Duration must be between 1 and 540 minutes/,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText('Duration in minutes'), { target: { value: '30.5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create meeting type' }));
    expect(screen.getByLabelText('Duration in minutes')).toHaveAccessibleDescription(
      /Duration must be a whole number/,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: '   ' } });
    fireEvent.change(screen.getByLabelText(/Description/), { target: { value: '   ' } });
    fireEvent.change(screen.getByLabelText('Duration in minutes'), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create meeting type' }));

    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription(/Name is required/);
    expect(screen.getByLabelText('Duration in minutes')).toHaveAccessibleDescription(
      /Duration must be between 1 and 540 minutes/,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('fills the duration from preset buttons and clears its validation error', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(meetingTypes));
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/admin');
    await screen.findByText('Intro call');

    fireEvent.click(screen.getByRole('button', { name: 'Create meeting type' }));
    expect(screen.getByLabelText('Duration in minutes')).toHaveAccessibleDescription(
      /Duration is required/,
    );

    const presets = screen.getByRole('group', { name: 'Preset durations' });
    fireEvent.click(within(presets).getByRole('button', { name: '15 min' }));
    expect(screen.getByLabelText('Duration in minutes')).toHaveValue('15');
    expect(
      screen.getByLabelText('Duration in minutes'),
    ).not.toHaveAccessibleDescription(/Duration is required/);

    fireEvent.click(within(presets).getByRole('button', { name: '30 min' }));
    expect(screen.getByLabelText('Duration in minutes')).toHaveValue('30');

    fireEvent.click(within(presets).getByRole('button', { name: '1 hour' }));
    expect(screen.getByLabelText('Duration in minutes')).toHaveValue('60');

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('disables the button while creating, allows duplicate names, resets the form, refetches the list, and announces success', async () => {
    const created = {
      id: 3,
      name: 'Intro call',
      description: null,
      durationMinutes: 45,
    };
    let resolvePost: ((response: Response) => void) | undefined;
    let getCalls = 0;
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === '/api/meeting-types' && init?.method === 'POST') {
        return new Promise<Response>((resolve) => {
          resolvePost = resolve;
        });
      }
      if (url === '/api/meeting-types') {
        getCalls += 1;
        return Promise.resolve(
          jsonResponse(getCalls === 1 ? meetingTypes : [...meetingTypes, created]),
        );
      }
      return Promise.reject(new Error(`Unexpected fetch: ${url}`));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/admin');
    await screen.findByText('Intro call');

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: '  Intro call  ' },
    });
    fireEvent.change(screen.getByLabelText(/Description/), {
      target: { value: '   ' },
    });
    fireEvent.change(screen.getByLabelText('Duration in minutes'), { target: { value: '45' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create meeting type' }));

    const createButton = screen.getByRole('button', { name: 'Create meeting type' });
    await waitFor(() => expect(createButton).toBeDisabled());
    expect(createButton).toHaveAttribute('data-loading', 'true');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(
      fetchMock.mock.calls.filter(
        ([, init]) => (init as RequestInit | undefined)?.method === 'POST',
      ),
    ).toHaveLength(1);

    const postCall = fetchMock.mock.calls.find(
      ([, init]) => (init as RequestInit | undefined)?.method === 'POST',
    );
    if (postCall === undefined) {
      throw new Error('Expected a POST request');
    }
    expect(postCall[0]).toBe('/api/meeting-types');
    const postInit = postCall[1] as RequestInit;
    expect(postInit.headers).toEqual({
      'Content-Type': 'application/json',
    });
    expect(JSON.parse(String(postInit.body))).toEqual({
      name: 'Intro call',
      description: null,
      durationMinutes: 45,
    });

    await act(async () => {
      resolvePost?.(jsonResponse(created, 201));
    });

    expect(await screen.findByText('Meeting type created')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('');
    expect(screen.getByLabelText(/Description/)).toHaveValue('');
    expect(screen.getByLabelText('Duration in minutes')).toHaveValue('');
    const listSection = screen.getByRole('region', { name: 'Meeting types' });
    expect(await within(listSection).findByText('45 min')).toBeInTheDocument();
    expect(
      within(listSection)
        .getAllByText(/^\d+ min$/)
        .map((element) => element.textContent),
    ).toEqual(['30 min', '60 min', '45 min']);
    expect(getCalls).toBe(2);
  });

  it('maps server validation errors to the matching fields and preserves entered values', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input) === '/api/meeting-types' && init?.method === 'POST') {
        return Promise.resolve(
          jsonResponse(
            {
              code: 'validation_failed',
              title: 'Validation failed',
              detail: 'Request validation failed',
              errors: {
                name: 'Server rejected the name',
                description: 'Server rejected the description',
                durationMinutes: 'Server rejected the duration',
              },
            },
            400,
          ),
        );
      }
      return Promise.resolve(jsonResponse(meetingTypes));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/admin');
    await screen.findByText('Intro call');

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Kept name' } });
    fireEvent.change(screen.getByLabelText(/Description/), {
      target: { value: 'Kept description' },
    });
    fireEvent.change(screen.getByLabelText('Duration in minutes'), { target: { value: '30' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create meeting type' }));

    expect(
      await screen.findByText('Server rejected the name'),
    ).toBeInTheDocument();
    expect(screen.getByText('Server rejected the description')).toBeInTheDocument();
    expect(screen.getByText('Server rejected the duration')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription(
      /Server rejected the name/,
    );
    expect(screen.getByLabelText(/Description/)).toHaveAccessibleDescription(
      /Server rejected the description/,
    );
    expect(screen.getByLabelText('Duration in minutes')).toHaveAccessibleDescription(
      /Server rejected the duration/,
    );
    expect(screen.getByLabelText('Name')).toHaveValue('Kept name');
    expect(screen.getByLabelText(/Description/)).toHaveValue('Kept description');
    expect(screen.getByLabelText('Duration in minutes')).toHaveValue('30');
    expect(screen.queryByText('Meeting type created')).not.toBeInTheDocument();
    expect(
      fetchMock.mock.calls.filter(
        ([, init]) => (init as RequestInit | undefined)?.method === 'POST',
      ),
    ).toHaveLength(1);
  });

  it('shows an Alert with Retry on network and server errors while preserving values', async () => {
    const created = {
      id: 3,
      name: 'Follow up',
      description: 'Follow up details',
      durationMinutes: 45,
    };
    let postAttempts = 0;
    let getCalls = 0;
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input) === '/api/meeting-types' && init?.method === 'POST') {
        postAttempts += 1;
        if (postAttempts === 1) {
          return Promise.reject(new Error('network'));
        }
        if (postAttempts === 2) {
          return Promise.resolve(
            jsonResponse(
              {
                code: 'validation_failed',
                title: 'Internal error',
                detail: 'Something went wrong',
              },
              500,
            ),
          );
        }
        return Promise.resolve(jsonResponse(created, 201));
      }
      if (String(input) === '/api/meeting-types') {
        getCalls += 1;
        return Promise.resolve(
          jsonResponse(getCalls === 1 ? meetingTypes : [...meetingTypes, created]),
        );
      }
      return Promise.reject(new Error(`Unexpected fetch: ${String(input)}`));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/admin');
    await screen.findByText('Intro call');

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: '  Follow up  ' } });
    fireEvent.change(screen.getByLabelText(/Description/), {
      target: { value: '  Follow up details  ' },
    });
    fireEvent.change(screen.getByLabelText('Duration in minutes'), { target: { value: '45' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create meeting type' }));

    expect(await screen.findByText('Could not create meeting type')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('  Follow up  ');
    expect(screen.getByLabelText(/Description/)).toHaveValue('  Follow up details  ');
    expect(screen.getByLabelText('Duration in minutes')).toHaveValue('45');

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => expect(postAttempts).toBe(2));
    expect(await screen.findByText('Could not create meeting type')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('  Follow up  ');
    expect(screen.getByLabelText('Duration in minutes')).toHaveValue('45');

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Meeting type created')).toBeInTheDocument();
    expect(await screen.findByText('45 min')).toBeInTheDocument();
    expect(postAttempts).toBe(3);
    for (const [, init] of fetchMock.mock.calls) {
      const requestInit = init as RequestInit | undefined;
      if (requestInit?.method === 'POST') {
        expect(JSON.parse(String(requestInit.body))).toEqual({
          name: 'Follow up',
          description: 'Follow up details',
          durationMinutes: 45,
        });
      }
    }
    expect(screen.getByLabelText('Name')).toHaveValue('');
  });
});
