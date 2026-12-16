import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const mockAuthFetch = vi.fn();
let routeId = '1';

vi.mock('@/utils/authFetch', () => ({ authFetch: (...a: unknown[]) => mockAuthFetch(...a) }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useParams: () => ({ id: routeId }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/firebase/client', () => ({ auth: {} }));
vi.mock('firebase/auth', () => ({
  onAuthStateChanged: (_auth: unknown, cb: (u: unknown) => void) => { cb({ uid: 'u1' }); return () => {}; },
}));
vi.mock('@/utils/adminCheck', () => ({ useIsAdmin: () => true }));
vi.mock('@/utils/role', () => ({ useIsDM: () => true }));
vi.mock('@/utils/referrerTracking', () => ({ usePageTracking: () => {} }));
vi.mock('@/lib/useEffectiveUserId', () => ({ useEffectiveUserId: () => 'u1' }));
vi.mock('@/components/UserNotesEditor', () => ({ default: () => null }));
vi.mock('@/components/MarkdownEditor', () => ({
  default: ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
    <textarea data-testid={`md-${label}`} value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}));
vi.mock('@/components/EntityTagPicker', () => ({
  default: ({ onNpcsChange }: { onNpcsChange: (ids: string[]) => void }) => (
    <button type="button" onClick={() => onNpcsChange(['1'])}>tag npc</button>
  ),
}));

const data: Record<string, unknown[]> = {
  '/api/data/npcs': [
    { id: '1', name: 'Alaira', race: 'Human', status: 'Alive', factions: [] },
    { id: '2', name: 'Borin', race: 'Dwarf', status: 'Alive', factions: [], hidden: true },
  ],
  '/api/data/pcs': [{ id: 'p1', name: 'Cael' }],
  '/api/data/deities': [{ id: '1', name: 'Umberlee', domain: 'Sea', status: 'active' }],
  '/api/data/items': [{ id: '1', name: 'Tide Stone', category: 'Artifact' }],
  '/api/data/locations': [{ id: 'l1', name: 'Port', locations: [] }],
  '/api/data/session-recaps': [{ id: '1', date: '2026-01-02', title: 'The Storm', recap: 'It rained.', tagged_npcs: ['2'] }],
};

beforeEach(() => {
  routeId = '1';
  mockAuthFetch.mockReset();
  mockAuthFetch.mockImplementation(async (url: string) => ({
    ok: true,
    text: async () => '',
    json: async () => data[url] ?? [],
  }));
});

async function open(page: Promise<{ default: React.ComponentType }>) {
  const { default: Page } = await page;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  render(<QueryClientProvider client={client}><Page /></QueryClientProvider>);
}

/** The control belonging to a visible field label, however the label is marked up. */
function control(label: string, selector = 'input, select'): HTMLElement {
  const matches = screen.getAllByText(label, { selector: 'label, span, div' });
  const text = matches.find((el) => el.closest('form')) ?? matches[0];
  const wrapper = text.closest('label');
  return (wrapper?.querySelector(selector) ?? text.parentElement!.querySelector(selector))!;
}
const type = (label: string, value: string) => fireEvent.change(control(label), { target: { value } });
const write = (editor: string, value: string) => fireEvent.change(screen.getByTestId(`md-${editor}`), { target: { value } });
const click = async (name: string | RegExp) => fireEvent.click(await screen.findByRole('button', { name }));
const tick = (name: string | RegExp) => fireEvent.click(screen.getByRole('checkbox', { name }));

async function sent(method: string) {
  await waitFor(() => expect(mockAuthFetch.mock.calls.some(([, o]) => o?.method === method)).toBe(true));
  const [url, options] = mockAuthFetch.mock.calls.find(([, o]) => o?.method === method)!;
  return { url, body: JSON.parse(options.body) };
}

describe('campaign NPC forms', () => {
  it('posts a new NPC', async () => {
    await open(import('@/app/campaign/npcs/page'));
    await click('+ Inscribe New');
    type('Name', 'Dara');
    type('Race', 'Elf');
    type('Status', 'Deceased');
    write('Description', 'Tall.');
    tick('Hidden from players');
    await click('Inscribe Soul');
    const { url, body } = await sent('POST');
    expect(url).toBe('/api/data/npcs');
    expect(body).toMatchObject({ name: 'Dara', race: 'Elf', status: 'Deceased', description: 'Tall.', hidden: true });
    await waitFor(() => expect(screen.queryByText('Inscribe New Soul')).not.toBeInTheDocument());
  });

  it('puts an edited NPC with its linked souls', async () => {
    await open(import('@/app/campaign/npcs/[id]/page'));
    await click('Edit');
    type('Name', 'Alaira II');
    write('Background', 'Born at sea.');
    tick('Borin');
    tick('Name hidden');
    await click('Save Changes');
    expect((await sent('PUT')).body).toMatchObject({ id: '1', name: 'Alaira II', background: 'Born at sea.', linked_npcs: ['2'], nameHidden: true });
  });
});

describe('campaign deity forms', () => {
  it('posts a new deity', async () => {
    await open(import('@/app/campaign/deities/page'));
    await click('+ Record New');
    type('Name', 'Talos');
    type('Alignment', 'Chaotic Evil');
    write('Description', 'Storms.');
    await click('Record Divinity');
    expect((await sent('POST')).body).toMatchObject({ name: 'Talos', alignment: 'Chaotic Evil', description: 'Storms.', status: 'active' });
  });

  it('puts an edited deity with its followers', async () => {
    await open(import('@/app/campaign/deities/[id]/page'));
    await click('Edit');
    type('Domain', 'Tides');
    type('Symbol', 'A wave');
    write('Tenets', 'Fear the sea.');
    tick('Alaira');
    tick('Cael');
    await click('Save Changes');
    expect((await sent('PUT')).body).toMatchObject({ id: '1', domain: 'Tides', symbol: 'A wave', tenets: 'Fear the sea.', follower_npcs: ['1'], follower_pcs: ['p1'] });
  });
});

describe('campaign item forms', () => {
  it('posts a new item', async () => {
    await open(import('@/app/campaign/items/page'));
    await click('+ Catalogue New');
    type('Name', 'Cutlass');
    type('Category', 'Weapon');
    write('Properties', '+1');
    await click('Catalogue Relic');
    expect((await sent('POST')).body).toMatchObject({ name: 'Cutlass', category: 'Weapon', properties: '+1' });
  });

  it('puts an edited item with its associations', async () => {
    await open(import('@/app/campaign/items/[id]/page'));
    await click('Edit');
    type('Name', 'Storm Stone');
    tick('Alaira');
    tick('Cael');
    tick('Port');
    await click('Save Changes');
    expect((await sent('PUT')).body).toMatchObject({ id: '1', name: 'Storm Stone', tagged_npcs: ['1'], tagged_pcs: ['p1'], tagged_locations: ['l1'] });
  });
});

describe('campaign recaps', () => {
  it('posts a new recap signed by the author', async () => {
    await open(import('@/app/campaign/recaps/page'));
    await click('+ Inscribe Recap');
    type('Date', '2026-02-03');
    type('Title', 'Landfall');
    write('Recap', 'Land ho.');
    await click('tag npc');
    await click('Inscribe to Chronicle');
    expect((await sent('POST')).body).toMatchObject({ date: '2026-02-03', title: 'Landfall', recap: 'Land ho.', author: 'u1', tagged_npcs: ['1'] });
  });

  it('puts a recap edited in the list, and shows who is tagged', async () => {
    await open(import('@/app/campaign/recaps/page'));
    expect(await screen.findByRole('link', { name: /Borin\s*\(hidden\)/ })).toHaveAttribute('href', '/campaign/npcs/2');
    await click('Edit');
    fireEvent.change(screen.getByDisplayValue('The Storm'), { target: { value: 'The Gale' } });
    write('Recap', 'It blew.');
    await click('Save');
    expect((await sent('PUT')).body).toMatchObject({ id: '1', title: 'The Gale', recap: 'It blew.' });
  });

  it('puts a recap edited on its own page, and shows who is tagged', async () => {
    await open(import('@/app/campaign/recaps/[id]/page'));
    expect(await screen.findByRole('link', { name: /Borin\s*\(hidden\)/ })).toHaveAttribute('href', '/campaign/npcs/2');
    await click('Edit');
    await click('tag npc');
    await click('Save');
    expect((await sent('PUT')).body).toMatchObject({ id: '1', title: 'The Storm', tagged_npcs: ['1'] });
  });
});
