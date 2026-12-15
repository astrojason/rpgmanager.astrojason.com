import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const mockAuthFetch = vi.fn();
const downloads: { name: string; content: string; mime: string }[] = [];

vi.mock('@/utils/authFetch', () => ({ authFetch: (...a: unknown[]) => mockAuthFetch(...a) }));
vi.mock('@/utils/adminCheck', () => ({ useIsAdmin: () => false }));
vi.mock('@/utils/referrerTracking', () => ({ usePageTracking: () => {} }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/utils/download', () => ({
  downloadTextFile: (name: string, content: string, mime: string) => { downloads.push({ name, content, mime }); },
}));

const json = (body: unknown) => ({ ok: true, status: 200, json: async () => body });

function respond(session: Record<string, unknown>) {
  mockAuthFetch.mockImplementation(async (url: string) => {
    if (url.includes('next-session')) return json(session);
    return json(url.includes('calendar') ? null : []);
  });
}

async function renderPage() {
  const { default: Page } = await import('@/app/campaign/next-session/page');
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><Page /></QueryClientProvider>);
}

describe('next session: add to calendar', () => {
  beforeEach(() => { mockAuthFetch.mockReset(); downloads.length = 0; });

  it('downloads an .ics for the upcoming session', async () => {
    respond({ date: '2099-06-14', agenda: 'Raid the vault', location: 'Stormharbor', reminders: [], currentGameDate: '', isSkipped: false });
    await renderPage();
    fireEvent.click(await screen.findByRole('button', { name: /Add to calendar/ }));
    expect(downloads).toHaveLength(1);
    expect(downloads[0].name).toBe('session-2099-06-15.ics'); // 7pm Pacific is the next day in UTC
    expect(downloads[0].mime).toContain('text/calendar');
    expect(downloads[0].content).toContain('LOCATION:Stormharbor');
  });

  it('offers nothing to add when the session is skipped', async () => {
    respond({ date: '2099-06-14', agenda: '', reminders: [], currentGameDate: '', isSkipped: true, skipReason: 'flu' });
    await renderPage();
    await screen.findByText(/Session Adjourned/);
    expect(screen.queryByRole('button', { name: /Add to calendar/ })).toBeNull();
  });
});
