import React from 'react';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const mockAuthFetch = vi.fn();

vi.mock('@/utils/authFetch', () => ({ authFetch: (...a: unknown[]) => mockAuthFetch(...a) }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/utils/adminCheck', () => ({ useIsAdmin: () => true }));
vi.mock('@/utils/role', () => ({ useIsDM: () => true }));
vi.mock('@/lib/useEffectiveUserId', () => ({ useEffectiveUserId: () => 'user1' }));
vi.mock('@/components/MarkdownEditor', () => ({ default: () => null }));

const quest = (id: string, name: string, extra: Record<string, unknown> = {}) => ({
  id, name, notes: [], status: 'active', gm_notes: '',
  tagged_npcs: [], tagged_locations: [], tagged_factions: [], tagged_deities: [],
  parent_id: null, parent_hidden: false, ...extra,
});

describe('quests list: sub-quest nesting', () => {
  beforeEach(() => {
    mockAuthFetch.mockReset();
    mockAuthFetch.mockImplementation(async (url?: string) => {
      if (String(url ?? '').includes('/api/data/quests')) {
        return {
          ok: true,
          json: async () => [
            quest('3', 'Sub Quest', { parent_id: '1' }),
            quest('2', 'Standalone Quest'),
            quest('1', 'Parent Quest'),
          ],
        };
      }
      return { ok: true, json: async () => [] };
    });
  });

  it('lists a sub-quest directly beneath its parent, indented', async () => {
    const { default: Page } = await import('@/app/campaign/quests/page');
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { container } = render(<QueryClientProvider client={qc}><Page /></QueryClientProvider>);
    await screen.findByText('Sub Quest');
    const rows = Array.from(container.querySelectorAll('section[data-quest-depth]'));
    expect(rows.map(r => [r.getAttribute('data-quest-depth'), r.querySelector('h2, h3, [class*="font-display"]')?.textContent])).toEqual([
      ['0', 'Standalone Quest'],
      ['0', 'Parent Quest'],
      ['1', 'Sub Quest'],
    ]);
  });
});
