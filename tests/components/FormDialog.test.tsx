import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import FormDialog from '@/components/FormDialog';

const fields = [{ name: 'reason', label: 'Reason' }];

describe('FormDialog', () => {
  it('submits the edited values', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<FormDialog title="Skip" fields={fields} initialValues={{ reason: 'old' }} onSubmit={onSubmit} onCancel={() => {}} />);
    fireEvent.change(screen.getByLabelText('Reason'), { target: { value: 'busy' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ reason: 'busy' }));
  });

  it('shows progress and disables the controls while saving', async () => {
    let resolve!: () => void;
    const onSubmit = vi.fn(() => new Promise<void>(r => { resolve = r; }));
    render(<FormDialog title="Skip" fields={fields} onSubmit={onSubmit} onCancel={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    const saving = await screen.findByRole('button', { name: 'Saving…' });
    expect(saving).toBeDisabled();
    expect(screen.getByLabelText('Reason')).toBeDisabled();
    resolve();
  });

  it('keeps the dialog open and shows the full error when saving fails', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('write denied'));
    render(<FormDialog title="Skip" fields={fields} onSubmit={onSubmit} onCancel={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('write denied');
    expect(screen.getByRole('button', { name: 'Save' })).not.toBeDisabled();
  });

  it('cancels without submitting', () => {
    const onSubmit = vi.fn();
    const onCancel = vi.fn();
    render(<FormDialog title="Skip" fields={fields} onSubmit={onSubmit} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
