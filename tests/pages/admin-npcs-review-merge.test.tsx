import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const mockAuthFetch = vi.fn();
const store = new Map<string, string>();

vi.mock('@/utils/authFetch', () => ({ authFetch: (...a: unknown[]) => mockAuthFetch(...a) }));
vi.mock('@/utils/fetchJson', () => ({ fetchJson: async (url: string) => (await mockAuthFetch(url)).json() }));
vi.mock('@/components/MarkdownEditor', () => ({ default: () => null }));
vi.mock('@/components/ImageUploadField', () => ({ default: () => null }));

const npcs = [
  { id: '1', name: 'Alaira', race: 'Human', location: 'Port', status: 'alive', factions: ['f1'], notes: [] },
  { id: '2', name: 'Borin', race: 'Dwarf', location: 'Hills', status: 'dead', aka: 'The Anvil', factions: ['f2'], notes: [] },
];

async function open() {
  mockAuthFetch.mockImplementation(async (url: string) => ({
    ok: true,
    text: async () => '',
    json: async () => (url.startsWith('/api/data/npcs') ? npcs : []),
  }));
  const { default: Page } = await import('@/app/admin/data/npcs/page');
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  render(<QueryClientProvider client={client}><Page /></QueryClientProvider>);
  await screen.findByText('Alaira');
}

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  mockAuthFetch.mockReset();
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  });
});

describe('admin NPC review mode', () => {
  it('walks through the NPCs, remembers progress and can reset it', async () => {
    await open();
    press('Review');
    expect(screen.getByText('Reviewing 1 of 2 · Done: 0')).toBeInTheDocument();

    press(/Done & Next/);
    expect(screen.getByText('Reviewing 2 of 2 · Done: 1')).toBeInTheDocument();
    expect(store.get('npcReviewDoneIds')).toBe('["1"]');
    expect(store.get('npcReviewCursorId')).toBe('2');

    press(/Done & Next/);
    expect(screen.getByText('Review complete!')).toBeInTheDocument();
    expect(screen.queryByText(/Reviewing/)).not.toBeInTheDocument();

    press('Reset');
    press('Cancel');
    expect(store.has('npcReviewDoneIds')).toBe(true);

    press('Reset');
    expect(screen.getByRole('dialog')).toHaveTextContent('2 NPCs marked done');
    press('Confirm');
    expect(store.has('npcReviewDoneIds')).toBe(false);
    expect(screen.getByText('Review progress reset')).toBeInTheDocument();
  });

  it('skips without marking done and can be exited', async () => {
    await open();
    press('Review');
    press('Skip');
    expect(screen.getByText('Reviewing 2 of 2 · Done: 0')).toBeInTheDocument();
    press('Exit');
    expect(screen.queryByText(/Reviewing/)).not.toBeInTheDocument();
  });
});

describe('admin NPC merge', () => {
  it('saves the chosen fields into the kept NPC, then deletes the absorbed one', async () => {
    await open();
    fireEvent.click(screen.getByText('Alaira'));
    press('Merge');
    fireEvent.change(screen.getByDisplayValue('Select NPC…'), { target: { value: '2' } });
    fireEvent.click(screen.getAllByRole('radio', { name: 'Other' })[3]); // race
    expect(mockAuthFetch.mock.calls.filter(([, o]) => o?.method)).toHaveLength(0);

    press(/Confirm Merge/);
    await screen.findByText('Merged successfully');
    const writes = mockAuthFetch.mock.calls.filter(([, o]) => o?.method);
    expect(writes.map(([url, o]) => `${o.method} ${url}`)).toEqual(['PUT /api/data/npcs', 'DELETE /api/data/npcs?id=2']);
    expect(JSON.parse(writes[0][1].body)).toMatchObject({ id: '1', name: 'Alaira', race: 'Dwarf', aka: 'The Anvil', factions: ['f1', 'f2'] });
    await waitFor(() => expect(screen.queryByText('Merge Souls')).not.toBeInTheDocument());
  });
});
