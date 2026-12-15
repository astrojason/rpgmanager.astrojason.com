import { describe, expect, it } from 'vitest';
import nextConfig from '../../next.config';

describe('next.config security headers', () => {
  it('sends hardening headers on every route', async () => {
    const rules = await nextConfig.headers!();
    const all = rules.find(r => r.source === '/:path*');
    const names = all!.headers.map(h => h.key);
    expect(names).toEqual(expect.arrayContaining(['X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy', 'Permissions-Policy']));
    expect(all!.headers.find(h => h.key === 'X-Frame-Options')!.value).toBe('DENY');
  });
});
