"use client";

import { useSyncExternalStore } from "react";
import ErrorBlock from "@/components/ErrorBlock";
import { dismissQueryError, getQueryErrors, subscribeQueryErrors } from "@/lib/queryClient";

/** Copyable error toasts for failed data loads. */
export default function QueryErrorBanner() {
  const errors = useSyncExternalStore(subscribeQueryErrors, getQueryErrors, getQueryErrors);
  if (errors.length === 0) return null;
  return (
    <>
      {errors.map(e => (
        <ErrorBlock key={e.id} error={e.message} onDismiss={() => dismissQueryError(e.id)} />
      ))}
    </>
  );
}
