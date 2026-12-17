import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import GlobalSearch, { OPEN_GLOBAL_SEARCH_EVENT } from '@/components/GlobalSearch';

const push = vi.fn();
let pathname = '/campaign';
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }), usePathname: () => pathname }));

const data: Record<string, unknown[]> = {
  '/api/data/npcs': [{ id: '1', name: 'Captain Mira', race: 'Human', status: 'alive' }],
  '/api/data/locations': [{ id: '4', name: 'Stormharbor', teaser: 'A port city' }],
};

const originalFetch = global.fetch;
beforeEach(() => {
  push.mockReset();
  pathname = '/campaign';
  global.fetch = vi.fn(async (url: RequestInfo | URL) =>
    new Response(JSON.stringify(data[String(url)] ?? []), { status: 200 })) as unknown as typeof fetch;
});
afterEach(() => { global.fetch = originalFetch; });

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><GlobalSearch /></QueryClientProvider>);
}

describe('GlobalSearch', () => {
  it('is closed until Ctrl+K, then focuses the search box', async () => {
    setup();
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText('Search')).toHaveFocus();
  });

  it('opens from the sidebar button event', async () => {
    setup();
    window.dispatchEvent(new Event(OPEN_GLOBAL_SEARCH_EVENT));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('finds records across kinds and navigates on Enter', async () => {
    setup();
    fireEvent.keyDown(window, { key: 'k', metaKey: true });
    const input = await screen.findByLabelText('Search');
    fireEvent.change(input, { target: { value: 'storm' } });
    const option = await screen.findByRole('option', { name: /Stormharbor/ });
    expect(option).toBeInTheDocument();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(push).toHaveBeenCalledWith('/campaign/locations/4');
  });

  it('says so when nothing matches', async () => {
    setup();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const input = await screen.findByLabelText('Search');
    fireEvent.change(input, { target: { value: 'zzzz' } });
    await waitFor(() => expect(screen.getByText(/Nothing in the codex matches/)).toBeInTheDocument());
  });

  it('closes on Escape', async () => {
    setup();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const input = await screen.findByLabelText('Search');
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('never opens on the sign-in page', () => {
    pathname = '/auth';
    setup();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
