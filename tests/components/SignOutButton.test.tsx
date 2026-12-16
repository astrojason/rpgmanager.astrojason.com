import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import SignOutButton from '@/components/SignOutButton';

vi.mock('@/firebase/client', () => ({ auth: {} }));
vi.mock('firebase/auth', () => ({ signOut: () => new Promise(() => {}) }));

describe('SignOutButton', () => {
  it('shows that sign-out is running and cannot be pressed twice', () => {
    render(<SignOutButton />);
    fireEvent.click(screen.getByRole('button', { name: /sign out/i }));
    expect(screen.getByRole('button', { name: /signing out/i })).toBeDisabled();
  });
});
