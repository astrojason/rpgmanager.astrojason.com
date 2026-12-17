import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useRecordActions, useRecords } from '@/hooks/useRecords';
import { authFetch } from '@/utils/authFetch';

vi.mock('@/utils/authFetch', () => ({ authFetch: vi.fn() }));

const fetchMock = vi.mocked(authFetch);
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const setError = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useRecordActions('/api/data/things', setError), { wrapper });
  return { result, setError, invalidate, wrapper };
}

beforeEach(() => { fetchMock.mockReset(); });

describe('useRecords', () => {
  it('loads the list from the URL', async () => {
    fetchMock.mockResolvedValue(reply(200, [{ id: 'a' }]));
    const { wrapper } = setup();
    const { result } = renderHook(() => useRecords<{ id: string }>('/api/data/things'), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual([{ id: 'a' }]));
  });
});

describe('useRecordActions', () => {
  it('saves with PUT, refreshes the list and reports success', async () => {
    fetchMock.mockResolvedValue(reply(200, {}));
    const { result, setError, invalidate } = setup();
    let ok: boolean | undefined;
    await act(async () => { ok = await result.current.save({ id: 'a' }); });
    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith('/api/data/things', expect.objectContaining({ method: 'PUT', body: '{"id":"a"}' }));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['/api/data/things'] });
    expect(setError).toHaveBeenLastCalledWith('');
  });

  it('reports the status and server message when a save fails', async () => {
    fetchMock.mockResolvedValue(reply(500, { error: 'disk full' }));
    const { result, setError, invalidate } = setup();
    let ok: boolean | undefined;
    await act(async () => { ok = await result.current.save({ id: 'a' }); });
    expect(ok).toBe(false);
    expect(setError).toHaveBeenLastCalledWith(expect.stringMatching(/500.*disk full/));
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('saves notes with PATCH', async () => {
    fetchMock.mockResolvedValue(reply(200, {}));
    const { result } = setup();
    await act(async () => { await result.current.saveNotes('a', []); });
    expect(fetchMock).toHaveBeenCalledWith('/api/data/things', expect.objectContaining({ method: 'PATCH', body: '{"id":"a","notes":[]}' }));
  });

  it('deletes by id', async () => {
    fetchMock.mockResolvedValue(reply(200, {}));
    const { result } = setup();
    await act(async () => { await result.current.remove('a'); });
    expect(fetchMock).toHaveBeenCalledWith('/api/data/things?id=a', expect.objectContaining({ method: 'DELETE' }));
  });

  it('surfaces a network failure', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    const { result, setError } = setup();
    await act(async () => { await result.current.remove('a'); });
    expect(setError).toHaveBeenLastCalledWith(expect.stringContaining('offline'));
  });
});
