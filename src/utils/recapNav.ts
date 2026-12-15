interface NavRecap {
  id?: string;
  date: string;
  title: string;
  session_number?: number | null;
}

/** The recaps either side of `id` in play order (date, then session number). Recaps without an id are skipped. */
export function adjacentRecaps<T extends NavRecap>(all: T[], id: string): { prev: T | null; next: T | null } {
  const ordered = all
    .filter(r => !!r.id)
    .sort((a, b) =>
      new Date(a.date).getTime() - new Date(b.date).getTime() ||
      (a.session_number ?? 0) - (b.session_number ?? 0)
    );
  const i = ordered.findIndex(r => r.id === id);
  if (i === -1) return { prev: null, next: null };
  return { prev: ordered[i - 1] ?? null, next: ordered[i + 1] ?? null };
}
