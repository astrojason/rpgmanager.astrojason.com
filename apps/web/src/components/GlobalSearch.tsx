"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useQueries } from "@tanstack/react-query";
import { fetchJson } from "@/utils/fetchJson";
import { searchEntities, type SearchSources } from "@/utils/globalSearch";

export const OPEN_GLOBAL_SEARCH_EVENT = "open-global-search";

const SOURCES = [
  ["npcs", "/api/data/npcs"],
  ["pcs", "/api/data/pcs"],
  ["locations", "/api/data/locations"],
  ["quests", "/api/data/quests"],
  ["items", "/api/data/items"],
  ["factions", "/api/data/factions"],
  ["deities", "/api/data/deities"],
  ["lore", "/api/data/lore"],
  ["recaps", "/api/data/session-recaps"],
] as const;

/** Cmd/Ctrl+K palette: one box that searches every kind of campaign record. */
// Kept outside the component so the result is only rebuilt when a query changes.
function combineSources(results: { data?: unknown[]; isPending: boolean }[]) {
  const sources: Record<string, unknown> = {};
  SOURCES.forEach(([key], i) => { sources[key] = results[i].data ?? []; });
  return { pending: results.some(r => r.isPending), sources: sources as SearchSources };
}

export default function GlobalSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(o => !o);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_GLOBAL_SEARCH_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_GLOBAL_SEARCH_EVENT, onOpen);
    };
  }, []);

  // Data is only fetched once the palette is opened, and shares the cache the pages use.
  const { pending, sources } = useQueries({
    queries: SOURCES.map(([, url]) => ({
      queryKey: [url],
      queryFn: () => fetchJson<unknown[]>(url),
      enabled: open,
    })),
    combine: combineSources,
  });
  const loading = open && pending;

  const hits = useMemo(() => searchEntities(sources, query), [sources, query]);

  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);

  const close = () => { setOpen(false); setQuery(""); setActive(0); };
  const go = (href: string) => { close(); router.push(href); };

  if (!open || pathname.startsWith("/auth")) return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); setActive(a => Math.min(a + 1, hits.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(a => Math.max(a - 1, 0)); }
    else if (e.key === "Enter" && hits[active]) { e.preventDefault(); go(hits[active].href); }
  };

  return (
    <div className="grim-modal-backdrop items-start pt-[12vh]" onClick={close}>
      <div
        className="relative w-[min(40rem,92vw)] bg-grim-bg-2 border border-grim-line-2"
        role="dialog"
        aria-modal="true"
        aria-label="Search the codex"
        onClick={e => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <input
          ref={inputRef}
          value={query}
          onChange={e => { setQuery(e.target.value); setActive(0); }}
          placeholder="Search NPCs, places, quests, items, lore, recaps…"
          aria-label="Search"
          className="w-full bg-grim-bg-3 border-b border-grim-line-2 text-grim-ink font-body text-xl py-3.5 px-4 outline-none"
        />
        <ul role="listbox" className="m-0 p-0 list-none max-h-[55vh] overflow-y-auto">
          {hits.map((h, i) => (
            <li
              key={`${h.kind}-${h.id}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onClick={() => go(h.href)}
              className={`flex items-baseline gap-3 py-2.5 px-4 cursor-pointer transition-colors odd:bg-gray-500/10 hover:bg-gray-500/20 ${i === active ? "bg-gray-500/30" : ""}`}
            >
              <span className="grim-label w-20 shrink-0">{h.kind}</span>
              <span className="text-grim-ink font-body text-xl">{h.title}</span>
              {h.subtitle && <span className="text-grim-ink-3 font-body text-base truncate">{h.subtitle}</span>}
            </li>
          ))}
        </ul>
        {query.trim().length >= 2 && !loading && hits.length === 0 && (
          <div className="py-6 px-4 text-grim-ink-3 font-body text-lg">Nothing in the codex matches “{query.trim()}”.</div>
        )}
        {query.trim().length < 2 && !loading && (
          <div className="py-4 px-4 text-grim-ink-4 grim-mono text-sm tracking-widest-2 uppercase">Type two or more letters · ↑↓ to choose · Enter to open · Esc to close</div>
        )}
        {loading && (
          <div className="absolute inset-x-0 bottom-0 py-2 px-4 flex items-center gap-3 bg-grim-bg-2/90 text-grim-ink-3 grim-mono text-sm tracking-widest-2 uppercase">
            <span className="grim-flame" /> Consulting the codex…
          </div>
        )}
      </div>
    </div>
  );
}
