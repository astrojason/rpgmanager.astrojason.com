import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ErrorBlock from '@/components/ErrorBlock';

describe('ErrorBlock', () => {
  it('renders the full error message', () => {
    render(<ErrorBlock error="Something went catastrophically wrong" />);
    expect(screen.getByText('Something went catastrophically wrong')).toBeTruthy();
  });

  it('has a copy button', () => {
    render(<ErrorBlock error="test error" />);
    expect(screen.getByRole('button', { name: /copy/i })).toBeTruthy();
  });

  it('calls onDismiss when dismiss button clicked', () => {
    const dismiss = vi.fn();
    render(<ErrorBlock error="test error" onDismiss={dismiss} />);
    fireEvent.click(screen.getByRole('button', { name: /dismiss/i }));
    expect(dismiss).toHaveBeenCalledOnce();
  });

  it('says so when copying fails', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: () => Promise.reject(new Error('not allowed')) } });
    render(<ErrorBlock error="test error" />);
    fireEvent.click(screen.getByRole('button', { name: /copy/i }));
    expect(await screen.findByText(/Copy failed: not allowed/)).toBeTruthy();
    vi.unstubAllGlobals();
  });

  it('is a toast that can be dismissed even without a handler', () => {
    const { container } = render(<ErrorBlock error="test error" />);
    expect(container).toBeEmptyDOMElement();
    expect(document.getElementById('toast-stack')).toHaveTextContent('test error');
    fireEvent.click(screen.getByRole('button', { name: /dismiss/i }));
    expect(screen.queryByText('test error')).toBeNull();
  });
});
