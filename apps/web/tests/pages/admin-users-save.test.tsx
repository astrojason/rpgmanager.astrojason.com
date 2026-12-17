import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const callable = vi.fn();
const authFetch = vi.fn();
const pcs = [{ id: 'p1', name: 'Aria', player: null }, { id: 'p2', name: 'Borin', player: 'u1' }];

vi.mock('firebase/functions', () => ({
  getFunctions: () => ({}),
  httpsCallable: (_: unknown, name: string) => (data: unknown) => callable(name, data),
}));
vi.mock('@/utils/authFetch', () => ({ authFetch: (...a: unknown[]) => authFetch(...a) }));
vi.mock('@/utils/fetchJson', () => ({ fetchJson: async () => pcs }));

const user = { uid: 'u1', email: 'pat@example.test', displayName: 'Pat', role: 'player' };

async function openEditor() {
  const { default: Page } = await import('@/app/admin/users/page');
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  render(<QueryClientProvider client={client}><Page /></QueryClientProvider>);
  fireEvent.click(await screen.findByRole('button', { name: /edit/i }));
}

const save = () => fireEvent.click(screen.getByRole('button', { name: /save/i }));

beforeEach(() => {
  callable.mockReset().mockImplementation(async (name: string) => (name === 'listUsers' ? { data: [user] } : {}));
  authFetch.mockReset().mockResolvedValue({ ok: true });
});

describe('admin users: saving a user', () => {
  it('sends only what changed', async () => {
    await openEditor();
    const [role, character] = screen.getAllByRole('combobox');
    fireEvent.change(screen.getByDisplayValue('Pat'), { target: { value: 'Patricia' } });
    fireEvent.change(role, { target: { value: 'dm' } });
    fireEvent.change(character, { target: { value: 'p1' } });
    save();

    await waitFor(() => expect(screen.getByText(/Character assignment updated to Aria/)).toBeInTheDocument());
    expect(callable).toHaveBeenCalledWith('setUserDisplayName', { uid: 'u1', displayName: 'Patricia' });
    expect(callable).toHaveBeenCalledWith('setUserRole', { uid: 'u1', role: 'dm' });
    expect(JSON.parse(authFetch.mock.calls[0][1].body)).toEqual([
      { id: 'p1', name: 'Aria', player: 'u1' },
      { id: 'p2', name: 'Borin', player: null },
    ]);
  });

  it('sends nothing when nothing changed', async () => {
    await openEditor();
    save();
    await waitFor(() => expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument());
    expect(callable.mock.calls.every(([name]) => name === 'listUsers')).toBe(true);
    expect(authFetch).not.toHaveBeenCalled();
  });
});
