"use client";

import { useSyncExternalStore } from "react";
import ErrorBlock from "@/components/ErrorBlock";
import { dismissQueryError, getQueryErrors, subscribeQueryErrors } from "@/lib/queryClient";

/** Floating (overlay, no layout shift) stack of copyable errors from failed data loads. */
export default function QueryErrorBanner() {
  const errors = useSyncExternalStore(subscribeQueryErrors, getQueryErrors, getQueryErrors);
  if (errors.length === 0) return null;
  return (
    <div className="fixed bottom-4 left-4 z-[1100] w-[min(36rem,calc(100vw-2rem))] max-h-[60vh] overflow-y-auto">
      {errors.map(e => (
        <ErrorBlock key={e.id} error={e.message} onDismiss={() => dismissQueryError(e.id)} />
      ))}
    </div>
  );
}
