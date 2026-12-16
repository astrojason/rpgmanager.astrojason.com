import React from 'react';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const listUsers = vi.fn();

vi.mock('firebase/functions', () => ({ getFunctions: () => ({}), httpsCallable: () => listUsers }));
vi.mock('@/utils/authFetch', () => ({ authFetch: vi.fn() }));
vi.mock('@/utils/fetchJson', () => ({ fetchJson: async () => [] }));

async function open() {
  const { default: Page } = await import('@/app/admin/users/page');
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  render(<QueryClientProvider client={client}><Page /></QueryClientProvider>);
}

beforeEach(() => { listUsers.mockReset(); });

describe('admin users page', () => {
  it('lists the users once loaded', async () => {
    listUsers.mockResolvedValue({ data: [{ uid: 'u1', email: 'pat@example.test', displayName: 'Pat', role: 'dm' }] });
    await open();
    expect(await screen.findByText('pat@example.test')).toBeInTheDocument();
  });

  it('shows why loading failed', async () => {
    listUsers.mockRejectedValue(new Error('permission-denied'));
    await open();
    expect(await screen.findByText(/permission-denied/)).toBeInTheDocument();
  });
});
