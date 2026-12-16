import { execFileSync } from 'child_process';
import { NextResponse } from 'next/server';
import { readFileSync } from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

export async function GET() {
  const pkg = JSON.parse(readFileSync(path.join(process.cwd(), 'package.json'), 'utf-8'));

  // Deployed builds often have no .git directory. The version is still known, so report the
  // history problem alongside it (the page shows it) rather than failing the whole response.
  let log: string;
  try {
    // No shell, so the | separators reach git. The pathspec keeps the other apps' commits out while
    // keeping this app's history from before it moved to apps/web.
    log = execFileSync(
      'git',
      ['log', '--pretty=format:%h|%s|%ad', '--date=short', '-n', '50', '--', ':(top)', ':(top,exclude)apps/dnd_rag'],
      { cwd: process.cwd() }
    ).toString().trim();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Changelog: git log failed', error);
    return NextResponse.json({ version: pkg.version, entries: [], error: `Could not read git history: ${message}` });
  }

  const entries = log.split('\n').filter(Boolean).map(line => {
    const [hash, ...rest] = line.split('|');
    const date = rest.pop() ?? '';
    const message = rest.join('|');
    return { hash, message, date };
  });

  return NextResponse.json({ version: pkg.version, entries });
}
