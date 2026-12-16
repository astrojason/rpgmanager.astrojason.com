"use client";

import { useEffect, useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import type { PC } from "@/types/interfaces";

export interface Player {
  uid: string;
  email: string;
  displayName?: string;
}

/** The accounts a PC can be assigned to. Firebase Functions can't go in useQuery, so an effect. */
export function usePlayers(onError: (message: string) => void) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const listUsers = httpsCallable(getFunctions(), "listUsers");
    listUsers()
      .then((result) => { setPlayers(result.data as Player[]); setLoaded(true); })
      .catch((error) => onError(error instanceof Error ? error.message : "Failed to load users"));
  }, [onError]);

  // Until the user list arrives (or if it fails) we can't tell who the player is, so don't claim "Unknown".
  const playerLabel = (pc: PC) => {
    const player = players.find((p) => p.uid === pc.player);
    if (player) return player.displayName || player.email;
    return loaded ? "Unknown Player" : "Loading player…";
  };

  return { players, playerLabel };
}
