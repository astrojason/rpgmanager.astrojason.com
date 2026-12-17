import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SuccessBlock from '@/components/SuccessBlock';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('SuccessBlock', () => {
  it('is a toast that dismisses itself after three seconds', () => {
    const { container } = render(<SuccessBlock message="Widget created." />);
    expect(container).toBeEmptyDOMElement();
    expect(document.getElementById('toast-stack')).toHaveTextContent('Widget created.');
    act(() => { vi.advanceTimersByTime(3000); });
    expect(screen.queryByText('Widget created.')).toBeNull();
  });

  it('can be dismissed, and shows again for the next message', () => {
    const { rerender } = render(<SuccessBlock message="Saved." />);
    fireEvent.click(screen.getByRole('button', { name: /dismiss/i }));
    expect(screen.queryByText('Saved.')).toBeNull();
    rerender(<SuccessBlock message="" />);
    rerender(<SuccessBlock message="Saved." />);
    expect(screen.getByText('Saved.')).toBeTruthy();
  });

  it('renders nothing when the message is empty', () => {
    render(<SuccessBlock message="" />);
    expect(screen.queryByRole('status')).toBeNull();
  });
});
