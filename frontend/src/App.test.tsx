import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { jsonResponse, renderAt, setViewerTimeZone } from './test/utils';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('App', () => {
  it('describes the service on the landing page', () => {
    renderAt('/');

    expect(screen.getByRole('heading', { name: 'MeetMe' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'How it works' })).toBeInTheDocument();
    expect(screen.getByText('Pick a meeting type')).toBeInTheDocument();
    expect(screen.getByText('Pick a free slot')).toBeInTheDocument();
    expect(screen.getByText('Book the slot')).toBeInTheDocument();
  });

  it('leads from the landing page to the booking page', async () => {
    setViewerTimeZone('UTC');
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse([]));
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/');

    fireEvent.click(screen.getByRole('link', { name: 'Book a meeting' }));

    expect(screen.getByRole('heading', { name: 'Book a meeting' })).toBeInTheDocument();
    expect(await screen.findByText('No meeting types yet')).toBeInTheDocument();
  });

  it('redirects unknown paths to the landing page', () => {
    renderAt('/foo');

    expect(screen.getByRole('heading', { name: 'MeetMe' })).toBeInTheDocument();
  });
});
