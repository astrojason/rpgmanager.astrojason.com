import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const mockAuthFetch = vi.fn();

vi.mock('@/utils/authFetch', () => ({ authFetch: (...a: unknown[]) => mockAuthFetch(...a) }));
vi.mock('@/utils/fetchJson', () => ({ fetchJson: async (url: string) => (await mockAuthFetch(url)).json() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/firebase/client', () => ({ auth: null }));
vi.mock('firebase/functions', () => ({
  getFunctions: () => ({}),
  httpsCallable: () => async () => ({ data: [{ uid: 'u1', email: 'player@example.com' }] }),
}));
vi.mock('@/components/MarkdownEditor', () => ({ default: () => null }));
vi.mock('@/components/UserNotesEditor', () => ({ default: () => null }));
vi.mock('@/components/EntityTagPicker', () => ({ default: () => null }));
vi.mock('@/components/ImageUploadField', () => ({ default: () => null }));

interface Case {
  page: string;
  endpoint: string;
  record: Record<string, unknown>;
  label: string;
  create: RegExp;
  newTitle: string;
  editTitle: string;
  emptyText: string;
}

const CASES: Case[] = [
  { page: 'deities', endpoint: '/api/data/deities', record: { id: '1', name: 'Vex' }, label: 'Vex', create: /New Deity/, newTitle: 'New Deity', editTitle: 'Edit Deity', emptyText: 'No deity selected' },
  { page: 'quests', endpoint: '/api/data/quests', record: { id: '1', name: 'Find Vex', notes: [], status: 'active' }, label: 'Find Vex', create: /New Errand/, newTitle: 'New Errand', editTitle: 'Edit Errand', emptyText: 'No errand selected' },
  { page: 'lore', endpoint: '/api/data/lore', record: { id: '1', title: 'Old War', content: 'It was long' }, label: 'Old War', create: /Add Lore/, newTitle: 'New Lore Entry', editTitle: 'Edit Lore Entry', emptyText: 'Nothing selected' },
  { page: 'timeline', endpoint: '/api/data/timeline', record: { id: '1', title: 'The Fall', date: '1482', description: 'fell' }, label: 'The Fall', create: /Mark Event/, newTitle: 'Mark New Event', editTitle: 'Edit Event', emptyText: 'Nothing selected' },
  { page: 'recaps', endpoint: '/api/data/session-recaps', record: { id: '1', title: 'Session One', date: '2026-01-02', recap: 'we met' }, label: 'Session One', create: /Inscribe Recap/, newTitle: 'Inscribe New Recap', editTitle: 'Edit Recap', emptyText: 'No recap selected' },
  { page: 'items', endpoint: '/api/data/items', record: { id: '1', name: 'Voidstone', category: 'Artifact' }, label: 'Voidstone', create: /Catalogue New/, newTitle: 'Catalogue New Relic', editTitle: 'Amend the Record', emptyText: 'No relic selected' },
  { page: 'factions', endpoint: '/api/data/factions', record: { id: 'f1', name: 'Stormseekers', type: 'Guild', location: 'Port', status: 'active', description: 'd', goals: 'g' }, label: 'Stormseekers', create: /Raise Banner/, newTitle: 'Raise New Banner', editTitle: 'Amend the Record', emptyText: 'No banner selected' },
  { page: 'locations', endpoint: '/api/data/locations', record: { id: '1', name: 'Eastport', teaser: 't', detail: 'd' }, label: 'Eastport', create: /Chart Location/, newTitle: 'Chart New Location', editTitle: 'Edit Location', emptyText: 'No location selected' },
  { page: 'pcs', endpoint: '/api/data/pcs', record: { id: '1', name: 'Brannic', race: 'Elf', class: 'Bard', hometown: 'Port', status: 'active' }, label: 'Brannic', create: /Add Character/, newTitle: 'New Character', editTitle: 'Edit Character', emptyText: 'No Character Selected' },
  { page: 'npcs', endpoint: '/api/data/npcs', record: { id: '1', name: 'Alaira', race: 'Human', location: 'Port', status: 'alive' }, label: 'Alaira', create: /Inscribe Soul/, newTitle: 'Inscribe a New Soul', editTitle: 'Amend the Record', emptyText: 'No soul selected' },
  {
    page: 'calendar', endpoint: '/api/data/calendar',
    record: { current: { day: 1, month: 1, year: 1 }, static: { months: [{ name: 'Frost' }] }, events: [{ id: 'e1', name: 'Feast', description: 'food', date: { day: 2, month: 1, year: 3 } }], categories: [] },
    label: 'Feast', create: /Add Event/, newTitle: 'Add New Event', editTitle: 'Edit Event', emptyText: 'Nothing selected',
  },
];

const pages: Record<string, () => Promise<{ default: React.ComponentType }>> = {
  deities: () => import('@/app/admin/data/deities/page'),
  quests: () => import('@/app/admin/data/quests/page'),
  lore: () => import('@/app/admin/data/lore/page'),
  timeline: () => import('@/app/admin/data/timeline/page'),
  recaps: () => import('@/app/admin/data/recaps/page'),
  items: () => import('@/app/admin/data/items/page'),
  factions: () => import('@/app/admin/data/factions/page'),
  locations: () => import('@/app/admin/data/locations/page'),
  pcs: () => import('@/app/admin/data/pcs/page'),
  npcs: () => import('@/app/admin/data/npcs/page'),
  calendar: () => import('@/app/admin/data/calendar/page'),
};

async function open(testCase: Case) {
  const isCalendar = testCase.page === 'calendar';
  mockAuthFetch.mockImplementation(async (url: string) => ({
    ok: true,
    text: async () => '',
    json: async () => {
      if (url.startsWith(testCase.endpoint)) return isCalendar ? testCase.record : [testCase.record];
      return [];
    },
  }));
  const { default: Page } = await pages[testCase.page]();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  render(<QueryClientProvider client={client}><Page /></QueryClientProvider>);
  await screen.findByText(testCase.label);
}

const click = (name: RegExp | string) => fireEvent.click(screen.getAllByRole('button', { name })[0]);

beforeEach(() => {
  mockAuthFetch.mockReset();
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} });
});

describe.each(CASES)('admin $page page', (testCase) => {
  it('starts empty, shows the chosen record, and opens and cancels the edit form', async () => {
    await open(testCase);
    expect(screen.getByText(testCase.emptyText)).toBeInTheDocument();

    fireEvent.click(screen.getByText(testCase.label));
    expect(screen.queryByText(testCase.emptyText)).not.toBeInTheDocument();

    click(/^(✎ )?Edit$/i);
    expect(screen.getByText(testCase.editTitle)).toBeInTheDocument();

    click(/^(✕ )?Cancel$/);
    expect(screen.queryByText(testCase.editTitle)).not.toBeInTheDocument();
  });

  it('opens a blank form for a new record', async () => {
    await open(testCase);
    click(testCase.create);
    expect(screen.getByText(testCase.newTitle)).toBeInTheDocument();
  });

  it('filters the list by the search box', async () => {
    await open(testCase);
    fireEvent.change(screen.getByPlaceholderText(/search/i), { target: { value: 'zzzz' } });
    expect(screen.queryByText(testCase.label)).not.toBeInTheDocument();
  });

  it('asks before deleting and only then removes the record', async () => {
    await open(testCase);
    fireEvent.click(screen.getByText(testCase.label));
    const writes = () => mockAuthFetch.mock.calls.filter(([, options]) => options?.method);

    click(/^(✕ )?Delete$/);
    expect(writes()).toHaveLength(0);

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Confirm' }));
    const method = testCase.page === 'calendar' ? 'PUT' : 'DELETE';
    await waitFor(() => expect(writes().map(([, options]) => options.method)).toEqual([method]));
  });
});
