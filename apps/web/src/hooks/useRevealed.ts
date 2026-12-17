"use client";

import { useEffect, useState } from "react";

/** Five seconds after `src` appears it is shown, and a moment later faded in. */
export function useRevealed(src: string | undefined) {
  const [state, setState] = useState<{ src: string; fade: boolean } | null>(null);

  useEffect(() => {
    if (!src) return;
    const show = setTimeout(() => setState({ src, fade: false }), 5000);
    const fade = setTimeout(() => setState({ src, fade: true }), 5100);
    return () => {
      clearTimeout(show);
      clearTimeout(fade);
      setState(null);
    };
  }, [src]);

  const current = src !== undefined && state?.src === src ? state : null;
  return { show: current !== null, fade: current?.fade ?? false };
}
