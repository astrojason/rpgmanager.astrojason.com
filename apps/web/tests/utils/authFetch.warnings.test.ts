import { describe, expect, it, vi } from 'vitest';
import { authFetch } from '@/utils/authFetch';
import { clearQueryErrors, getQueryErrors } from '@/lib/queryClient';

vi.mock('@/firebase/client', () => ({ auth: {} }));

describe('authFetch data warnings', () => {
  it('shows the warnings a reply carries', async () => {
    clearQueryErrors();
    const header = encodeURIComponent(JSON.stringify(['A stored value was shown as empty: “x”']));
    global.fetch = vi.fn().mockResolvedValue(new Response('[]', { headers: { 'x-data-warnings': header } }));

    await authFetch('/api/data/npcs');

    expect(getQueryErrors().map((e) => e.message)).toEqual(['/api/data/npcs\nA stored value was shown as empty: “x”']);
  });
});
