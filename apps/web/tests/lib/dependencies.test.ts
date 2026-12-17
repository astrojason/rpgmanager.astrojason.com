// @vitest-environment node
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { builtinModules } from 'module';
import { describe, it, expect } from 'vitest';
import pkg from '../../package.json';

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

function packageName(specifier: string): string {
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? `${parts[0]}/${parts[1]}` : parts[0];
}

describe('package.json dependencies', () => {
  it('lists every package that src/ imports at runtime under dependencies', () => {
    const declared = new Set(Object.keys(pkg.dependencies));
    const missing = new Set<string>();
    for (const file of sourceFiles(join(process.cwd(), 'src'))) {
      const source = readFileSync(file, 'utf8');
      // `import type` is erased at build time, so it may stay a dev dependency.
      for (const [, specifier] of source.matchAll(/^(?:import|export)\s+(?!type\s)[^'"]*?from\s+['"]([^'"]+)['"]/gm)) {
        if (specifier.startsWith('.') || specifier.startsWith('@/')) continue;
        const name = packageName(specifier);
        if (!builtinModules.includes(name) && !name.startsWith('node:') && !declared.has(name)) missing.add(name);
      }
    }
    expect([...missing]).toEqual([]);
  });
});

describe('firebase-admin on Vercel', () => {
  // firebase-admin/auth -> jwks-rsa does require('jose'). Vercel's functions threw ERR_REQUIRE_ESM
  // for ESM-only jose 6 (firebase-admin 14), on Node 22 and 24 alike, so every authenticated API
  // route returned 500. Deployments with jose 4 (firebase-admin 12) were fine.
  it('resolves a jose that can be require()d', () => {
    const jose = JSON.parse(readFileSync(join(process.cwd(), 'node_modules', 'jose', 'package.json'), 'utf8'));
    const entry = JSON.stringify(jose.exports?.['.'] ?? jose.main);
    expect(jose.type === 'module' && !/"require"/.test(entry), `jose ${jose.version} is ES-module-only`).toBe(false);
  });
});
