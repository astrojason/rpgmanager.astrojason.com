import { errorText } from './errors.js';

function element(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function toastStack() {
  let stack = document.getElementById('toast-stack');
  if (!stack) {
    stack = element('div', 'toast-stack');
    stack.id = 'toast-stack';
    document.body.appendChild(stack);
  }
  return stack;
}

/** Errors stay until dismissed and can be copied; confirmations leave after 3 seconds. */
export function showToast(message, type = 'error') {
  const stack = toastStack();
  if (type === 'error' && [...stack.children].some(t => t.dataset.message === message)) return;
  const toast = element('div', `toast toast-${type}`);
  toast.dataset.message = message;
  toast.appendChild(element('div', 'toast-message', message));
  if (type === 'error') {
    const copy = element('button', 'toast-button', 'Copy');
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(message);
        copy.textContent = 'Copied';
      } catch (e) {
        showToast(`Could not copy: ${errorText(e)}`);
      }
    });
    toast.appendChild(copy);
  } else {
    setTimeout(() => toast.remove(), 3000);
  }
  const close = element('button', 'toast-button', '✕');
  close.title = 'Dismiss';
  close.addEventListener('click', () => toast.remove());
  toast.appendChild(close);
  stack.appendChild(toast);
}

/** In-app replacement for window.confirm before a delete. */
export function confirmDialog({ message, onConfirm, confirmLabel = 'Delete', busyLabel = 'Deleting…' }) {
  const overlay = element('div', 'modal-overlay confirm-overlay');
  overlay.style.display = 'flex';
  const modal = element('div', 'modal');
  const actions = element('div', 'modal-actions');
  const cancel = element('button', 'btn btn-ghost', 'Cancel');
  const confirm = element('button', 'btn btn-danger', confirmLabel);
  cancel.addEventListener('click', () => overlay.remove());
  confirm.addEventListener('click', async () => {
    cancel.disabled = confirm.disabled = true;
    confirm.textContent = busyLabel;
    try {
      await onConfirm();
      overlay.remove();
    } catch (e) {
      showToast(`${confirmLabel} failed: ${errorText(e)}`);
      cancel.disabled = confirm.disabled = false;
      confirm.textContent = confirmLabel;
    }
  });
  actions.append(cancel, confirm);
  modal.append(element('div', 'modal-body', message), actions);
  overlay.appendChild(modal);
  document.body.appendChild(overlay);
}
