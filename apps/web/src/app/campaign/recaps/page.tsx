"use client";

import { useState,useRef,useEffect } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { auth } from "@/firebase/client";
import { onAuthStateChanged,User } from "firebase/auth";
import { useRecapEntities,type Recap } from "@/components/campaign/recapEntities";
import { UserNote } from "@/types/interfaces";
import { useIsAdmin } from "@/utils/adminCheck";
import { authFetch } from "@/utils/authFetch";
import { sessionNumberFor } from "@/utils/sessionNumber";
import ErrorBlock,{ toErrorMessage } from "@/components/ErrorBlock";
import { SessionRail,RecapEntry,NewRecapForm,SearchAndSort } from "./parts";
import { useDeepLink } from "@/hooks/useDeepLink";

export default function RecapsPage() {
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [search, setSearch] = useState("");
  const [activeRecap, setActiveRecap] = useState<string | null>(null);
  const recapRefs = useRef<Record<string, HTMLElement | null>>({});
  const registerRecap = (key: string, el: HTMLElement | null) => { recapRefs.current[key] = el; };
  const searchParams = useSearchParams();
  const isAdmin = useIsAdmin();
  const [user, setUser] = useState<User | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newRecap, setNewRecap] = useState<Partial<Recap>>({ date: "", title: "", recap: "", tagged_npcs: [], tagged_locations: [], tagged_quests: [], tagged_items: [], tagged_factions: [], tagged_deities: [] });
  const [editingRecapId, setEditingRecapId] = useState<string | null>(null);
  const [editingRecap, setEditingRecap] = useState<Partial<Recap>>({});
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: allRecaps = [], isPending: loading } = useQuery<Recap[]>({
    queryKey: ['/api/data/session-recaps'],
    queryFn: async () => {
      const r = await authFetch("/api/data/session-recaps");
      if (!r.ok) throw new Error("Failed to load recaps");
      return r.json();
    },
  });
  const entities = useRecapEntities(isAdmin);

  useEffect(() => {
    if (!auth) return;
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsub();
  }, []);

  const linked = useDeepLink(searchParams, "recap", allRecaps.length > 0, setActiveRecap);

  useEffect(() => {
    if (!linked) return;
    const timer = setTimeout(() => {
      recapRefs.current[linked.id]?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
    return () => clearTimeout(timer);
  }, [linked]);

  // Assign session numbers based on chronological order (oldest = #1)
  const sessionNumbers = allRecaps.reduce(
    (acc, recap) => ({ ...acc, [recap.id || recap.date]: sessionNumberFor(recap, allRecaps) ?? 0 }),
    {} as Record<string, number>
  );

  const filteredRecaps = allRecaps
    .filter(
      (recap) =>
        recap.title.toLowerCase().includes(search.toLowerCase()) ||
        recap.recap.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) =>
      sortOrder === "desc"
        ? new Date(b.date).getTime() - new Date(a.date).getTime()
        : new Date(a.date).getTime() - new Date(b.date).getTime()
    );

  const handleJumpToRecap = (key: string) => {
    setActiveRecap(key);
    setTimeout(() => {
      recapRefs.current[key]?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const canEditRecap = (recap: Recap) => {
    const uid = user?.uid;
    return !!uid && (isAdmin || (recap.author && recap.author === uid));
  };

  const handleAddRecap = async () => {
    if (!user) return;
    try {
      const payload = { ...newRecap, author: user.uid } as Recap;
      const res = await authFetch("/api/data/session-recaps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed to add recap");
      await queryClient.invalidateQueries({ queryKey: ['/api/data/session-recaps'] });
      setShowAddForm(false);
      setNewRecap({ date: "", title: "", recap: "" });
    } catch (e) {
      setError(toErrorMessage(e));
    }
  };

  const handleStartEditRecap = (recap: Recap) => {
    if (!canEditRecap(recap)) return;
    setEditingRecapId(recap.id || null);
    setEditingRecap({ ...recap });
  };

  const handleSaveEditRecap = async () => {
    if (!editingRecapId) return;
    try {
      const res = await authFetch("/api/data/session-recaps", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingRecap),
      });
      if (!res.ok) throw new Error("Failed to save recap");
      await queryClient.invalidateQueries({ queryKey: ['/api/data/session-recaps'] });
      setEditingRecapId(null);
      setEditingRecap({});
    } catch (e) {
      setError(toErrorMessage(e));
    }
  };

  const handleUpdateRecapNotes = async (recap: Recap, updatedNotes: UserNote[]) => {
    try {
      const res = await authFetch("/api/data/session-recaps", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: recap.id, notes: updatedNotes }),
      });
      if (!res.ok) throw new Error("Failed to update notes");
      await queryClient.invalidateQueries({ queryKey: ['/api/data/session-recaps'] });
    } catch (e) {
      setError(toErrorMessage(e));
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex items-center gap-3 text-grim-ink-3 font-mono text-base tracking-widest-2 uppercase">
          <span className="grim-flame" />
          Consulting the chronicle&hellip;
        </div>
      </div>
    );
  }

  const totalCount = allRecaps.length;

  return (
    <div className="grid gap-0 h-full overflow-hidden" style={{ gridTemplateColumns: "1fr 300px" }}>

      {/* Chronicle column */}
      <div className="overflow-y-auto pt-9 pr-10 pb-20 pl-14">
        {error && <ErrorBlock error={error} onDismiss={() => setError(null)} />}

        {/* Page header */}
        <div className="flex justify-between items-end mb-5.5">
          <div>
            <div className="grim-page-eyebrow">The Remembered Road</div>
            <h1 className="grim-page-title">Chronicle of Sessions</h1>
            <p className="grim-page-sub">
              {totalCount} {totalCount === 1 ? "night" : "nights"} of peril, set down in ink while the memory was yet warm.
            </p>
          </div>
        </div>

        {/* Search + sort + add */}
        <SearchAndSort search={search} setSearch={setSearch} setSortOrder={setSortOrder} sortOrder={sortOrder} user={user} setShowAddForm={setShowAddForm} showAddForm={showAddForm} />

        {/* Add recap form */}
        <NewRecapForm showAddForm={showAddForm} newRecap={newRecap} setNewRecap={setNewRecap} entities={entities} isAdmin={isAdmin} handleAddRecap={handleAddRecap} />

        {/* Recap entries */}
        <div className="grim-stack gap-5.5">
          {filteredRecaps.length === 0 ? (
            <div className="text-center py-15 px-6 text-grim-ink-4">
              <div className="font-display text-5xl text-grim-ink-3 mb-2">
                ~ no sessions found ~
              </div>
              <div className="grim-mono text-sm tracking-widest-2 uppercase">
                Adjust your search
              </div>
            </div>
          ) : (
            filteredRecaps.map((recap) => {
              const recapKey = recap.id || recap.date;
              const sessionNo = sessionNumbers[recapKey];
              const isActive = activeRecap === recapKey;

              return (
                <RecapEntry key={recap.date} recap={recap} registerRecap={registerRecap} recapKey={recapKey} isActive={isActive} sessionNo={sessionNo} editingRecapId={editingRecapId} editingRecap={editingRecap} setEditingRecap={setEditingRecap} canEditRecap={canEditRecap} setEditingRecapId={setEditingRecapId} handleSaveEditRecap={handleSaveEditRecap} handleStartEditRecap={handleStartEditRecap} entities={entities} isAdmin={isAdmin} handleUpdateRecapNotes={handleUpdateRecapNotes} user={user} />
              );
            })
          )}
        </div>
      </div>

      {/* Session rail */}
      <SessionRail filteredRecaps={filteredRecaps} sessionNumbers={sessionNumbers} activeRecap={activeRecap} handleJumpToRecap={handleJumpToRecap} />
    </div>
  );
}
