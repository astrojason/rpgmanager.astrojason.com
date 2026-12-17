import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ConfirmModal from '@/components/ConfirmModal';

const button = (name: RegExp) => screen.getByRole('button', { name });

describe('ConfirmModal', () => {
  it('stays busy, with both buttons off, until the work finishes', async () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn(() => new Promise<void>(() => {}));
    const { container } = render(<ConfirmModal message="Delete?" onConfirm={onConfirm} onCancel={onCancel} />);

    fireEvent.click(button(/confirm/i));

    expect(button(/working/i)).toBeDisabled();
    expect(button(/cancel/i)).toBeDisabled();
    fireEvent.click(button(/working/i));
    fireEvent.click(container.firstChild as Element);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('shows the failure and lets you try again', async () => {
    const onConfirm = vi.fn().mockRejectedValue(new Error('disk full'));
    render(<ConfirmModal message="Delete?" onConfirm={onConfirm} onCancel={vi.fn()} />);

    fireEvent.click(button(/confirm/i));

    expect(await screen.findByText(/disk full/)).toBeInTheDocument();
    expect(button(/confirm/i)).toBeEnabled();
  });

  it('does not show a busy state for work that is already done', () => {
    render(<ConfirmModal message="Reset?" onConfirm={vi.fn()} onCancel={vi.fn()} />);
    fireEvent.click(button(/confirm/i));
    expect(button(/confirm/i)).toBeEnabled();
  });

  it('keeps the dialog open when its failure toast is dismissed', async () => {
    const onCancel = vi.fn();
    render(<ConfirmModal message="Delete?" onConfirm={vi.fn().mockRejectedValue(new Error('disk full'))} onCancel={onCancel} />);
    fireEvent.click(button(/confirm/i));
    fireEvent.click(await screen.findByRole('button', { name: /dismiss error/i }));
    expect(screen.queryByText(/disk full/)).toBeNull();
    expect(onCancel).not.toHaveBeenCalled();
  });
});
