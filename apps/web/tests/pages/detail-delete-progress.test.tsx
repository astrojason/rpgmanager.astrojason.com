import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const push = vi.fn();
let finishDelete: (res: Response) => void;

vi.mock('next/navigation', () => ({ useParams: () => ({ id: 'd1' }), useRouter: () => ({ push }) }));
vi.mock('@/utils/adminCheck', () => ({ useIsAdmin: () => true, useIsDM: () => true }));
vi.mock('@/utils/role', async (actual) => ({ ...(await actual<object>()), useEffectiveUserId: () => 'u1' }));
vi.mock('@/utils/referrerTracking', () => ({ usePageTracking: () => {} }));
vi.mock('@/components/MarkdownEditor', () => ({ default: () => null }));
vi.mock('@/utils/fetchJson', () => ({
  fetchJson: async (url: string) => (url === '/api/data/deities' ? [{ id: 'd1', name: 'Vessa', notes: [] }] : []),
}));
vi.mock('@/utils/authFetch', () => ({
  authFetch: () => new Promise<Response>((resolve) => { finishDelete = resolve; }),
}));

describe('deleting from a detail page', () => {
  it('keeps the dialog open and busy until the delete finishes', async () => {
    const { default: Page } = await import('@/app/campaign/deities/[id]/page');
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    render(<QueryClientProvider client={client}><Page /></QueryClientProvider>);
    await screen.findAllByText('Vessa');

    fireEvent.click(screen.getByRole('button', { name: /strike|delete/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

    expect(screen.getByRole('button', { name: /working/i })).toBeDisabled();
    finishDelete(new Response('{}', { status: 200 }));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/campaign/deities'));
  });
});
