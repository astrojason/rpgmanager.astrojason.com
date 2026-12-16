// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { confirmDialog, showToast } from '../src/ui.js';

const toasts = () => [...document.querySelectorAll('.toast')];
const button = label => [...document.querySelectorAll('button')].find(b => b.textContent === label);

beforeEach(() => { document.body.innerHTML = ''; vi.useFakeTimers(); });
afterEach(() => vi.useRealTimers());

describe('showToast', () => {
  it('keeps errors until dismissed, with the full message and a copy button', () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const long = 'x'.repeat(300);
    showToast(long);
    vi.advanceTimersByTime(60_000);
    expect(toasts()).toHaveLength(1);
    expect(toasts()[0].textContent).toContain(long);
    button('Copy').click();
    expect(writeText).toHaveBeenCalledWith(long);
    button('✕').click();
    expect(toasts()).toHaveLength(0);
  });
  it('dismisses a confirmation after 3 seconds', () => {
    showToast('Saved', 'success');
    vi.advanceTimersByTime(3000);
    expect(toasts()).toHaveLength(0);
  });
  it('stacks, but does not repeat an error that is already showing', () => {
    showToast('one');
    showToast('two');
    showToast('one');
    expect(toasts()).toHaveLength(2);
  });
});

describe('confirmDialog', () => {
  it('does nothing when cancelled', () => {
    const onConfirm = vi.fn();
    confirmDialog({ message: 'Delete "Bob"?', onConfirm });
    expect(document.body.textContent).toContain('Delete "Bob"?');
    button('Cancel').click();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(document.querySelector('.modal-overlay')).toBeNull();
  });
  it('disables its buttons while working and closes when done', async () => {
    let finish;
    confirmDialog({ message: 'Delete?', onConfirm: () => new Promise(r => { finish = r; }) });
    button('Delete').click();
    expect(button('Deleting…').disabled).toBe(true);
    expect(button('Cancel').disabled).toBe(true);
    finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(document.querySelector('.modal-overlay')).toBeNull();
  });
  it('stays open and shows the failure', async () => {
    confirmDialog({ message: 'Delete?', onConfirm: async () => { throw new Error('disk full'); } });
    button('Delete').click();
    await vi.advanceTimersByTimeAsync(0);
    expect(document.querySelector('.modal-overlay')).not.toBeNull();
    expect(toasts()[0].textContent).toContain('disk full');
    expect(button('Delete').disabled).toBe(false);
  });
});
