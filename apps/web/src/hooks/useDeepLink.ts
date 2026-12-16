"use client";

import { useState } from "react";

/**
 * Calls `follow` with the `name` query parameter, once per navigation, as soon as the data is ready.
 * Returns the link last followed, so the caller can scroll to it in an effect.
 */
export function useDeepLink(
  params: { get: (name: string) => string | null },
  name: string,
  ready: boolean,
  follow: (id: string) => void,
) {
  const [followed, setFollowed] = useState<{ id: string; params: unknown } | null>(null);
  const id = params.get(name);

  // Adjusting state during render, rather than in an effect.
  if (id && ready && followed?.params !== params) {
    setFollowed({ id, params });
    follow(id);
  }

  return followed;
}
