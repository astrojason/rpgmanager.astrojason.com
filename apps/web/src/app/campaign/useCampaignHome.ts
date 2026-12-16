"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/firebase/client";
import type { CalendarData, NPC, Quest, SessionRecap } from "@/types/interfaces";
import { authFetch } from "@/utils/authFetch";
import { dayStart, ordinalDate, yearLabel } from "@/utils/calendar";
import { getRecentlyTaggedNpcs } from "@/utils/entityTags";
import { fetchJson } from "@/utils/fetchJson";
import { assertOk } from "@/utils/httpError";
import {
  daysUntil as calculateDaysUntil,
  determineUpcomingSessionDate,
  formatSessionDate,
  parseSessionDate,
} from "@/utils/nextSession";
import { latestSessionNumber } from "@/utils/sessionNumber";
import { toRoman, type ChapterData, type NextSessionData } from "./homeParts";

export function useSignedInOnly() {
  const router = useRouter();
  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) router.replace("/auth");
    });
    return () => unsubscribe();
  }, [router]);

}

/** The campaign chapter and the dialog that edits it. */
export function useChapter() {
  const queryClient = useQueryClient();
  const [chapterError, setChapterError] = useState<string | null>(null);

  const { data: chapterData = null } = useQuery<ChapterData | null>({
    queryKey: ['/api/data/campaign-chapter'],
    queryFn: () => fetchJson('/api/data/campaign-chapter'),
  });

  const [editingChapter, setEditingChapter] = useState(false);

  const saveChapter = async (values: Record<string, string>) => {
    const updated: ChapterData = { title: values.title, arc: values.arc, lastUpdated: new Date().toISOString().split("T")[0] };
    const r = await authFetch("/api/data/campaign-chapter", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(updated) });
    await assertOk(r, "Save chapter");
    await queryClient.invalidateQueries({ queryKey: ['/api/data/campaign-chapter'] });
    setEditingChapter(false);
  };

  return { chapterData, chapterError, setChapterError, editingChapter, setEditingChapter, saveChapter };
}

/** Recaps, people and quests: what has been happening. */
export function useCampaignRecords() {
  const { data: sessionData = null, error: sessionError } = useQuery<NextSessionData | null>({
    queryKey: ['/api/data/next-session'],
    queryFn: async () => {
      const r = await authFetch('/api/data/next-session');
      if (!r.ok) throw new Error(`Failed to load session (${r.status})`);
      return r.json();
    },
  });
  const { data: allNpcs = [], error: npcsError } = useQuery<NPC[]>({
    queryKey: ['/api/data/npcs'],
    queryFn: async () => {
      const r = await authFetch('/api/data/npcs');
      if (!r.ok) throw new Error(`Failed to load NPCs (${r.status})`);
      return r.json();
    },
  });
  const { data: allRecaps = [], error: recapsError } = useQuery<SessionRecap[]>({
    queryKey: ['/api/data/session-recaps'],
    queryFn: async () => {
      const r = await authFetch('/api/data/session-recaps');
      if (!r.ok) throw new Error(`Failed to load recaps (${r.status})`);
      return r.json();
    },
  });
  const { data: allQuests = [], error: questsError } = useQuery<Quest[]>({
    queryKey: ['/api/data/quests'],
    queryFn: async () => {
      const r = await authFetch('/api/data/quests');
      if (!r.ok) throw new Error(`Failed to load quests (${r.status})`);
      return r.json();
    },
  });

  const chapterSession = useMemo(() => {
    const sessionNumber = latestSessionNumber(allRecaps);
    return { sessionNumber, roman: toRoman(sessionNumber) };
  }, [allRecaps]);

  const latestRecap = useMemo(() => {
    const sorted = [...allRecaps].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return sorted.length > 0 ? sorted[0] : null;
  }, [allRecaps]);

  const recentNPCs = useMemo(() => {
    const sorted = [...allRecaps].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const tagged = getRecentlyTaggedNpcs(sorted, allNpcs);
    return tagged.length > 0 ? tagged : allNpcs.filter((n: NPC) => !n.hidden).slice(0, 6);
  }, [allRecaps, allNpcs]);

  const activeQuests = useMemo(() =>
    allQuests.filter((q: Quest) => q.status === 'active').slice(0, 4),
    [allQuests]
  );

  const queryError = sessionError || npcsError || recapsError || questsError;

  return { sessionData, allRecaps, chapterSession, latestRecap, recentNPCs, activeQuests, queryError };
}

export function useNextSessionDate(sessionData: NextSessionData | null) {
  const storedDate = useMemo(() => parseSessionDate(sessionData?.date), [sessionData?.date]);
  const upcomingDate = useMemo(() => determineUpcomingSessionDate(sessionData, new Date()), [sessionData]);
  const daysUntil = useMemo(() => calculateDaysUntil(upcomingDate, new Date()), [upcomingDate]);

  const sessionDateStr = formatSessionDate(upcomingDate ?? storedDate);

  return { daysUntil, sessionDateStr };
}

/** Today in the campaign's calendar, and what is coming up. */
export function useReckoning() {
  const { data: calendarData = null } = useQuery<CalendarData | null>({
    queryKey: ['/api/data/calendar'],
    queryFn: () => fetchJson('/api/data/calendar'),
  });

  const currentGameDate = useMemo(() => {
    const cur = calendarData?.current;
    const months = calendarData?.static?.months ?? [];
    if (!cur || !cur.day || !cur.month || !cur.year) return null;
    const monthName = months[cur.month - 1]?.name ?? `Month ${cur.month}`;
    return `${monthName} ${cur.day}, ${cur.year}`;
  }, [calendarData]);

  const reckoning = useMemo(() => {
    if (!calendarData) return null;
    const { current, static: staticData, events, categories } = calendarData;
    const months = staticData.months;
    const weekdays = staticData.weekdays;
    const monthData = months[current.month - 1];
    if (!monthData) return null;
    const todayOrdinal = ordinalDate(current.month, current.day, current.year, months);
    const upcoming = events
      .filter((e) => !e.dmOnly)
      .map((e) => ({ event: e, ordinal: ordinalDate(e.date.month, dayStart(e.date.day), e.date.year, months) }))
      .filter((e) => e.ordinal >= todayOrdinal)
      .sort((a, b) => a.ordinal - b.ordinal)
      .slice(0, 3);
    return {
      monthName: monthData.name,
      daysInMonth: monthData.length,
      weekdayNames: weekdays.map((w) => w.name),
      currentDay: current.day,
      yearLabel: yearLabel(current.year),
      todayOrdinal,
      upcoming,
      categories,
    };
  }, [calendarData]);

  return { currentGameDate, reckoning };
}
