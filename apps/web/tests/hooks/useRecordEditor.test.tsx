import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useRecordEditor } from '@/hooks/useRecordEditor';
import { authFetch } from '@/utils/authFetch';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/utils/authFetch', () => ({ authFetch: vi.fn() }));

const fetchMock = vi.mocked(authFetch);
const reply = (status: number) => new Response('{}', { status });
const record = { id: 'a', name: 'Vessa' };

function setup(current: typeof record | null = record) {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return renderHook(() => useRecordEditor({ url: '/api/data/things', listPath: '/campaign/things', noun: 'thing', record: current }), { wrapper }).result;
}

beforeEach(() => { fetchMock.mockReset(); push.mockReset(); });

describe('useRecordEditor', () => {
  it('opens the form on a copy and closes it after saving', async () => {
    fetchMock.mockResolvedValue(reply(200));
    const result = setup();
    act(() => result.current.startEditing());
    expect(result.current.showEditForm).toBe(true);
    expect(result.current.editing).toEqual(record);
    expect(result.current.editing).not.toBe(record);

    await act(() => result.current.save(result.current.editing));
    expect(result.current.showEditForm).toBe(false);
    expect(result.current.editing).toEqual({});
  });

  it('keeps the form open and reports a failed save', async () => {
    fetchMock.mockResolvedValue(reply(500));
    const result = setup();
    act(() => result.current.startEditing());
    await act(() => result.current.save(result.current.editing));
    expect(result.current.showEditForm).toBe(true);
    expect(result.current.error).toMatch(/500/);
  });

  it('asks before deleting, then returns to the list', async () => {
    fetchMock.mockResolvedValue(reply(200));
    const result = setup();
    act(() => result.current.askDelete());
    expect(result.current.confirmState?.message).toBe('Are you sure you want to delete this thing?');
    expect(fetchMock).not.toHaveBeenCalled();

    await act(async () => { await result.current.confirmState!.onConfirm(); });
    expect(push).toHaveBeenCalledWith('/campaign/things');
  });

  it('closes the dialog and stays put when the delete fails', async () => {
    fetchMock.mockResolvedValue(reply(500));
    const result = setup();
    act(() => result.current.askDelete());
    await act(async () => { await result.current.confirmState!.onConfirm(); });
    expect(result.current.confirmState).toBeNull();
    expect(push).not.toHaveBeenCalled();
  });

  it('does nothing without a record', async () => {
    const result = setup(null);
    act(() => { result.current.startEditing(); result.current.askDelete(); });
    await act(() => result.current.saveNotes([]));
    expect(result.current.showEditForm).toBe(false);
    expect(result.current.confirmState).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
