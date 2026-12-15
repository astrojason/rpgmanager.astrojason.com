import { QueryCache, QueryClient } from '@tanstack/react-query';
import { toErrorMessage } from '@/components/ErrorBlock';

const MINUTE = 1000 * 60;
const DAY = MINUTE * 60 * 24;

/**
 * How long fetched data is trusted before a refetch on focus/mount. The DM edits during play, so
 * players must see changes within minutes — not a day later. Cached data still shows instantly.
 */
export const STALE_TIME_MS = 2 * MINUTE;

const NOT_SIGNED_IN = 'User is not authenticated';

export interface QueryErrorEntry { id: number; message: string }

let entries: QueryErrorEntry[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());

export function getQueryErrors(): QueryErrorEntry[] { return entries; }

export function subscribeQueryErrors(listener: () => void): () => void {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

export function pushQueryError(message: string) {
    if (entries.some(e => e.message === message)) return;
    entries = [...entries, { id: nextId++, message }];
    emit();
}

export function dismissQueryError(id: number) {
    entries = entries.filter(e => e.id !== id);
    emit();
}

export function clearQueryErrors() {
    entries = [];
    emit();
}

/** Every failed query lands in the error store so a failed load is always visible and copyable. */
export function createQueryClient(): QueryClient {
    return new QueryClient({
        queryCache: new QueryCache({
            onError: (error) => {
                // Signed-out visitors (e.g. the sign-in page, which also renders the sidebar) fail every
                // authenticated load by design; the auth guards redirect them, so that is not an error to show.
                if (error instanceof Error && error.message === NOT_SIGNED_IN) return;
                pushQueryError(toErrorMessage(error));
            },
        }),
        defaultOptions: {
            queries: {
                staleTime: STALE_TIME_MS,
                gcTime: DAY,
            },
        },
    });
}

export const queryClient = createQueryClient();
