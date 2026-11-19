import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ImageUploadField from '@/components/ImageUploadField';

// A plain delegate (not the vi.fn itself) so a deliberately rejecting mock isn't flagged by vitest.
const impl = vi.hoisted(() => ({ current: (..._a: unknown[]): Promise<Response> => Promise.reject(new Error('unset')) }));
const authFetchMock = vi.hoisted(() => vi.fn());
vi.mock('@/utils/authFetch', () => ({ authFetch: (...a: unknown[]) => impl.current(...a) }));

const pickFile = (file: File) => {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(input, { target: { files: [file] } });
};
const png = new File([new Uint8Array(5)], 'a.png', { type: 'image/png' });

describe('ImageUploadField', () => {
  beforeEach(() => {
    authFetchMock.mockReset();
    impl.current = (...a) => authFetchMock(...a);
  });

  it('edits the url by typing', () => {
    const onChange = vi.fn();
    render(<ImageUploadField label="Image" folder="npcs" value="" onChange={onChange} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'https://x/y.png' } });
    expect(onChange).toHaveBeenCalledWith('https://x/y.png');
  });

  it('uploads the chosen file and reports the returned url', async () => {
    authFetchMock.mockResolvedValue(new Response(JSON.stringify({ url: 'https://cdn/a.png' }), { status: 200 }));
    const onChange = vi.fn();
    render(<ImageUploadField label="Image" folder="npcs" value="" onChange={onChange} />);
    pickFile(png);
    await waitFor(() => expect(onChange).toHaveBeenCalledWith('https://cdn/a.png'));
    const [url, init] = authFetchMock.mock.calls[0];
    expect(url).toBe('/api/data/upload');
    expect(init.method).toBe('POST');
    expect((init.body as FormData).get('folder')).toBe('npcs');
  });

  it('shows the server error in a copyable error block and keeps the value', async () => {
    authFetchMock.mockResolvedValue(new Response(JSON.stringify({ error: 'File too large' }), { status: 413 }));
    const onChange = vi.fn();
    render(<ImageUploadField label="Image" folder="npcs" value="keep" onChange={onChange} />);
    pickFile(png);
    expect(await screen.findByRole('alert')).toHaveTextContent('File too large');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('shows network failures instead of swallowing them', async () => {
    impl.current = async () => { throw new Error('network down'); };
    render(<ImageUploadField label="Image" folder="npcs" value="" onChange={vi.fn()} />);
    pickFile(png);
    expect(await screen.findByRole('alert')).toHaveTextContent('network down');
  });
});
