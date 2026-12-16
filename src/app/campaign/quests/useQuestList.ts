"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useDeepLink } from "@/hooks/useDeepLink";
import type { Quest, SessionRecap } from "@/types/interfaces";
import { authFetch } from "@/utils/authFetch";
import { normalizeQuestNotes } from "@/utils/questUtils";

/** The quests, how they are being searched, and the one a link points at. */
export function useQuestList() {
  const [searchTerm, setSearchTerm] = useState("");
  const { data: questsData = [], isPending: loading } = useQuery<Quest[]>({
    queryKey: ['/api/data/quests'],
    queryFn: async () => {
      const res = await authFetch('/api/data/quests');
      if (!res.ok) throw new Error('Failed to load quests');
      return res.json();
    },
  });
  const { data: recapsData = [] } = useQuery<SessionRecap[]>({
    queryKey: ['/api/data/session-recaps'],
    queryFn: async () => {
      const res = await authFetch('/api/data/session-recaps');
      if (!res.ok) throw new Error('Failed to load recaps');
      return res.json();
    },
  });

  const [activeFilter, setActiveFilter] = useState("active");
  const [activeQuest, setActiveQuest] = useState<string | null>(null);
  const questRefs = useRef<Record<string, HTMLElement | null>>({});
  const registerQuest = (key: string, el: HTMLElement | null) => { questRefs.current[key] = el; };
  const searchParams = useSearchParams();

  const linked = useDeepLink(searchParams, "quest", questsData.length > 0, (questId) => {
    const quest = questsData.find(q => q.id === questId);
    // If the quest is not visible under the current filter, switch to "all"
    if (quest && activeFilter !== "all" && quest.status !== activeFilter) setActiveFilter("all");
    setActiveQuest(questId);
  });

  useEffect(() => {
    if (!linked) return;
    const timer = setTimeout(() => {
      questRefs.current[linked.id]?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
    return () => clearTimeout(timer);
  }, [linked]);

  const filteredQuests = questsData.filter((quest) => {
    const matchesSearch =
      !searchTerm.trim() ||
      quest.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      normalizeQuestNotes(quest).some((note) =>
        note.content.toLowerCase().includes(searchTerm.toLowerCase())
      );
    const matchesFilter =
      activeFilter === "all" || quest.status === activeFilter;
    return matchesSearch && matchesFilter;
  });

  const countFor = (filterId: string) => {
    if (filterId === "all") return questsData.length;
    return questsData.filter(q => q.status === filterId).length;
  };

  return {
    questsData, recapsData, loading, searchTerm, setSearchTerm, activeFilter, setActiveFilter,
    activeQuest, registerQuest, filteredQuests, countFor,
  };
}
