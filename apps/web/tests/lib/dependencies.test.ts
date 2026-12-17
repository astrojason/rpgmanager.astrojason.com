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

describe('Node version', () => {
  // Vercel runs functions on the version declared here. A Node that cannot require() an ES module
  // fails every route that loads firebase-admin (jwks-rsa -> jose), so the declared range must
  // satisfy what the installed packages ask for.
  it('is declared, and satisfies the engines of firebase-admin and jwks-rsa', async () => {
    const { createRequire } = await import('module');
    const semver = createRequire(import.meta.url)('semver');
    const declared = (pkg as { engines?: { node?: string } }).engines?.node;
    expect(declared, 'package.json needs engines.node').toBeTruthy();
    const lowest = semver.minVersion(declared)!;
    for (const name of ['firebase-admin', 'jwks-rsa']) {
      const { engines } = JSON.parse(readFileSync(join(process.cwd(), 'node_modules', name, 'package.json'), 'utf8'));
      expect(semver.satisfies(lowest, engines.node), `${name} needs node ${engines.node}, got ${declared}`).toBe(true);
    }
  });
});
