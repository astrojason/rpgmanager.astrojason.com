"use client";

import { useState } from "react";

/** DM view is on for anyone allowed it, unless they've switched to the player view. */
export function useDmMode(allowed: boolean): [boolean, (on: boolean) => void] {
  const [playerView, setPlayerView] = useState(false);
  return [allowed && !playerView, (on) => setPlayerView(!on)];
}
