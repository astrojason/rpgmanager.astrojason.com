'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import ErrorBlock, { toErrorMessage } from '@/components/ErrorBlock';
import { fetchJson } from '@/utils/fetchJson';

type ChangelogData = {
  version: string;
  entries: { hash: string; message: string; date: string }[];
  error?: string;
};

export default function ChangelogPage() {
  const [data, setData] = useState<ChangelogData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    fetchJson<ChangelogData>('/api/changelog').then(setData).catch(e => setLoadError(toErrorMessage(e)));
  }, []);

  if (loadError) return <div className="p-8 max-w-180"><ErrorBlock error={loadError} /></div>;
  if (!data) return <div className="grim-mono p-8 text-grim-ink-4">Loading...</div>;

  return (
    <div className="p-8 max-w-180">
      <div className="flex items-baseline gap-4 mb-6">
        <Link
          href="/campaign"
          className="grim-mono text-base text-grim-ink-3 no-underline tracking-widest"
        >
          ← Back
        </Link>
        <h1 className="font-display text-3xl text-grim-gold m-0">
          Changelog
        </h1>
        <span className="grim-mono text-lg text-grim-ink-3 tracking-widest">
          v{data.version}
        </span>
      </div>
      {data.error && <ErrorBlock error={data.error} />}
      <ul className="list-none p-0 m-0">
        {data.entries.map(e => (
          <li
            key={e.hash}
            className="grim-mono flex items-baseline gap-3 py-2 border-b border-grim-line text-lg odd:bg-gray-500/10 hover:bg-gray-500/20 transition-colors"
          >
            <span className="text-grim-ink-4 min-w-22 shrink-0">{e.date}</span>
            <code className="text-grim-gold shrink-0">{e.hash}</code>
            <span className="text-grim-ink-2">{e.message}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
