import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const authFetch = vi.fn();
const quest = { id: 'q1', name: 'Find the Stone', status: 'active', notes: [{ id: 'n1', content: 'Old note', author: 'u1', timestamp: '2026-01-01T00:00:00.000Z' }] };

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(), useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/utils/authFetch', () => ({ authFetch: (...a: unknown[]) => authFetch(...a) }));
vi.mock('@/utils/adminCheck', () => ({ useIsAdmin: () => true }));
vi.mock('@/utils/role', () => ({ useIsDM: () => true }));
vi.mock('@/lib/useEffectiveUserId', () => ({ useEffectiveUserId: () => 'u1' }));
vi.mock('@/components/AuthorDisplay', () => ({ default: () => null }));
vi.mock('@/components/MarkdownEditor', () => ({
  default: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <textarea aria-label="note" value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}));

let putStatus = 200;
const notesSent = () => JSON.parse(authFetch.mock.calls.filter(([, init]) => init?.method === 'PUT').at(-1)![1].body).notes;

beforeEach(() => {
  putStatus = 200;
  authFetch.mockReset().mockImplementation(async (url: string, init?: RequestInit) => ({
    ok: init?.method ? putStatus === 200 : true,
    status: init?.method ? putStatus : 200,
    text: async () => '',
    json: async () => (url === '/api/data/quests' ? [quest] : []),
  }));
});

async function open() {
  const { default: Page } = await import('@/app/campaign/quests/page');
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  render(<QueryClientProvider client={client}><Page /></QueryClientProvider>);
  await screen.findByText('Old note');
}

const type = (value: string) => fireEvent.change(screen.getByLabelText('note'), { target: { value } });

describe('quest notes', () => {
  it('adds a note after the existing ones', async () => {
    await open();
    fireEvent.click(screen.getByText('+ Add note'));
    type('  New note  ');
    fireEvent.click(screen.getByRole('button', { name: 'Add Note' }));
    await waitFor(() => expect(screen.queryByLabelText('note')).not.toBeInTheDocument());
    expect(notesSent().map((n: { content: string }) => n.content)).toEqual(['Old note', 'New note']);
  });

  it('edits a note', async () => {
    await open();
    fireEvent.click(screen.getByText('edit'));
    type('Changed');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByLabelText('note')).not.toBeInTheDocument());
    expect(notesSent()).toEqual([expect.objectContaining({ id: 'n1', content: 'Changed', author: 'u1' })]);
  });

  it('asks before deleting a note', async () => {
    await open();
    fireEvent.click(screen.getByText('delete'));
    expect(screen.getByRole('dialog')).toHaveTextContent('Old note');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(authFetch.mock.calls.some(([, init]) => init?.method === 'PUT')).toBe(false);

    fireEvent.click(screen.getByText('delete'));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(authFetch.mock.calls.some(([, init]) => init?.method === 'PUT')).toBe(true));
    expect(notesSent()).toEqual([]);
  });

  it('shows that a save is running and blocks a second one', async () => {
    await open();
    authFetch.mockImplementation(() => new Promise(() => {}));
    fireEvent.click(screen.getByText('edit'));
    type('Changed');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled();
  });

  it('keeps the editor open and says why a save failed', async () => {
    await open();
    putStatus = 500;
    fireEvent.click(screen.getByText('edit'));
    type('Changed');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText(/Failed to update note/)).toBeInTheDocument();
    expect(screen.getByLabelText('note')).toBeInTheDocument();
  });
});
