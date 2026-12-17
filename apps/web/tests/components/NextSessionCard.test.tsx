import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import NextSessionCard from '@/components/NextSessionCard';

const useIsAdminMock = vi.fn();

vi.mock('@/utils/adminCheck', () => ({
  useIsAdmin: () => useIsAdminMock(),
}));

const createTestClient = () => new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 0, gcTime: 0 } },
});

function renderWithClient(ui: React.ReactElement) {
  return render(
    <QueryClientProvider client={createTestClient()}>{ui}</QueryClientProvider>
  );
}

describe('NextSessionCard', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    useIsAdminMock.mockReturnValue(false);
    global.fetch = vi.fn();
    
  });

  afterEach(() => {
    global.fetch = originalFetch;
    
  });

  it('shows unavailable state when fetch fails', async () => {
    (global.fetch as any).mockResolvedValueOnce({ headers: new Headers(), ok: false });

    renderWithClient(<NextSessionCard />);

    await waitFor(() => {
      expect(screen.getByText(/Session Data Unavailable/)).toBeInTheDocument();
    });
  });

  it('renders upcoming session details and allows skipping for admin', async () => {
    useIsAdminMock.mockReturnValue(true);
    const sessionBase = {
      date: '2035-01-01',
      agenda: 'Quest planning',
      reminders: ['bring snacks'],
      currentGameDate: 'Day 10',
    };
    (global.fetch as any)
      .mockResolvedValueOnce({ headers: new Headers(), ok: true, json: async () => ({ ...sessionBase, isSkipped: false }) }) // initial GET
      .mockResolvedValueOnce({ headers: new Headers(), ok: true }) // PUT
      .mockResolvedValueOnce({ headers: new Headers(), ok: true, json: async () => ({ ...sessionBase, isSkipped: true, skipReason: 'busy' }) }); // refetch GET

    renderWithClient(<NextSessionCard />);

    await waitFor(() => expect(screen.getByText(/Next Session/)).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: /Skip/ }));
    fireEvent.change(screen.getByLabelText(/Reason/), { target: { value: 'busy' } });
    fireEvent.click(screen.getByRole('button', { name: 'Skip session' }));

    await waitFor(() => expect(screen.getByText(/Session Skipped/)).toBeInTheDocument());
    expect(global.fetch).toHaveBeenCalledWith('/api/data/next-session', expect.objectContaining({ method: 'PUT' }));
  });

  it('resumes session when already skipped', async () => {
    useIsAdminMock.mockReturnValue(true);
    const sessionBase = {
      date: '2035-01-01',
      agenda: 'Quest planning',
      reminders: ['bring snacks'],
      currentGameDate: 'Day 10',
    };
    (global.fetch as any)
      .mockResolvedValueOnce({ headers: new Headers(), ok: true, json: async () => ({ ...sessionBase, isSkipped: true, skipReason: 'weather' }) }) // initial GET
      .mockResolvedValueOnce({ headers: new Headers(), ok: true }) // PUT
      .mockResolvedValueOnce({ headers: new Headers(), ok: true, json: async () => ({ ...sessionBase, isSkipped: false, skipReason: '' }) }); // refetch GET

    renderWithClient(<NextSessionCard />);

    await waitFor(() => expect(screen.getByText(/Session Skipped/)).toBeInTheDocument());

    fireEvent.click(screen.getByText(/Resume/));

    await waitFor(() => expect(screen.getByText(/Next Session/)).toBeInTheDocument());
  });
});

describe('NextSessionCard error surfacing', () => {
  const originalFetch = global.fetch;
  beforeEach(() => { useIsAdminMock.mockReturnValue(true); global.fetch = vi.fn();  });
  afterEach(() => { global.fetch = originalFetch;  });

  it('shows the load failure detail in a copyable error block', async () => {
    (global.fetch as any).mockResolvedValueOnce({ headers: new Headers(), ok: false, status: 500 });
    renderWithClient(<NextSessionCard />);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/Failed to load session data/);
  });

  it('leaves the error to the toast, with no error card behind it', async () => {
    (global.fetch as any).mockResolvedValueOnce({ headers: new Headers(), ok: false, status: 500 });
    const { container } = renderWithClient(<NextSessionCard />);
    await screen.findByRole('alert');
    expect(container.innerHTML).not.toMatch(/red-\d/);
  });

  it('shows the server error when skipping fails', async () => {
    (global.fetch as any)
      .mockResolvedValueOnce({ headers: new Headers(), ok: true, json: async () => ({ date: '2035-01-01', agenda: 'x', reminders: [], currentGameDate: 'Day 1', isSkipped: false }) })
      .mockResolvedValueOnce({ headers: new Headers(), ok: false, status: 500, statusText: 'Server Error', text: async () => 'write denied' });
    renderWithClient(<NextSessionCard />);
    await waitFor(() => expect(screen.getByText(/Next Session/)).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /Skip/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Skip session' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('write denied');
  });
});
