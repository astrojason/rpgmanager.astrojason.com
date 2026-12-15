import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const downloads: { name: string; content: string }[] = [];
vi.mock('@/utils/download', () => ({ downloadTextFile: (name: string, content: string) => { downloads.push({ name, content }); } }));
const createBackup = vi.fn();
vi.mock('@/utils/backup', () => ({ createBackup: (...a: unknown[]) => createBackup(...a) }));

import BackupTile from '@/components/BackupTile';

beforeEach(() => { downloads.length = 0; createBackup.mockReset(); });

describe('BackupTile', () => {
  it('shows progress while gathering, then downloads the file and confirms', async () => {
    createBackup.mockImplementation(async ({ onProgress }) => {
      onProgress(3, 13);
      return { exportedAt: '2030-01-02T03:04:05.000Z', appVersion: '1', data: { npcs: [] } };
    });
    render(<BackupTile />);
    fireEvent.click(screen.getByRole('button', { name: /Download Backup/ }));
    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(downloads[0].name).toBe('campaign-backup-2030-01-02.json');
    expect(JSON.parse(downloads[0].content).data).toEqual({ npcs: [] });
    expect(await screen.findByText(/Backup saved as campaign-backup-2030-01-02.json/)).toBeInTheDocument();
  });

  it('disables the button while running', async () => {
    let finish!: () => void;
    createBackup.mockImplementation(() => new Promise(r => { finish = () => r({ exportedAt: '2030-01-02T00:00:00.000Z', appVersion: '1', data: {} }); }));
    render(<BackupTile />);
    fireEvent.click(screen.getByRole('button', { name: /Download Backup/ }));
    expect(await screen.findByRole('button', { name: /Gathering tomes/ })).toBeDisabled();
    finish();
    await waitFor(() => expect(downloads).toHaveLength(1));
  });

  it('shows the full error and downloads nothing when the backup fails', async () => {
    createBackup.mockRejectedValue(new Error('Backup aborted — 1 dataset(s) could not be read:\nnpcs: 500'));
    render(<BackupTile />);
    fireEvent.click(screen.getByRole('button', { name: /Download Backup/ }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('npcs: 500');
    expect(downloads).toHaveLength(0);
  });
});
