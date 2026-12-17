"use client";

import { useState,useEffect,useMemo } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { useIsAdmin } from "@/utils/adminCheck";
import {
daysUntil as calculateDaysUntil,
determineUpcomingSessionDate,parseSessionDate
} from "@/utils/nextSession";
import { authFetch } from "@/utils/authFetch";
import { fetchJson } from '@/utils/fetchJson';
import ErrorBlock,{ toErrorMessage } from "@/components/ErrorBlock";
import { assertOk } from "@/utils/httpError";
import { CalendarData,SessionRecap } from "@/types/interfaces";
import { NextSessionData,Countdown,QUICK_LINK_META,QuickLinks,LastTime,Agenda,Summons,Masthead,SkipDialog,EditDialog } from "./parts";

export default function NextSessionPage() {
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<Countdown>({ h: 0, m: 0, s: 0 });
  const isAdmin = useIsAdmin();
  const queryClient = useQueryClient();

  const { data: sessionData = null, isPending: loading } = useQuery<NextSessionData | null>({
    queryKey: ['/api/data/next-session'],
    queryFn: async () => {
      const r = await authFetch("/api/data/next-session");
      if (!r.ok) throw new Error("Failed to load session data");
      return r.json();
    },
  });

  const { data: calendarData = null } = useQuery<CalendarData | null>({
    queryKey: ['/api/data/calendar'],
    queryFn: () => fetchJson('/api/data/calendar'),
  });

  const { data: recaps = [] } = useQuery<SessionRecap[]>({
    queryKey: ['/api/data/session-recaps'],
    queryFn: () => fetchJson('/api/data/session-recaps'),
  });

  const currentGameDate = useMemo(() => {
    const cur = calendarData?.current;
    const months = calendarData?.static?.months ?? [];
    if (!cur || !cur.day || !cur.month || !cur.year) return sessionData?.currentGameDate ?? null;
    const monthName = months[cur.month - 1]?.name ?? `Month ${cur.month}`;
    return `${monthName} ${cur.day}, ${cur.year}`;
  }, [calendarData, sessionData?.currentGameDate]);

  const latestRecap = useMemo(() => {
    const sorted = [...recaps].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return sorted.length > 0 ? sorted[0] : null;
  }, [recaps]);

  const quickLinks = useMemo(() => [
    { ...QUICK_LINK_META[0], sub: latestRecap?.title ?? "No recap yet" },
    { ...QUICK_LINK_META[1], sub: "The fellowship" },
    { ...QUICK_LINK_META[2], sub: currentGameDate ?? "Date unknown" },
  ], [latestRecap, currentGameDate]);

  const storedSessionDate = useMemo(() => parseSessionDate(sessionData?.date), [sessionData?.date]);
  const upcomingSessionDate = useMemo(
    () => determineUpcomingSessionDate(sessionData, new Date()),
    [sessionData]
  );
  const daysUntil = useMemo(() => calculateDaysUntil(upcomingSessionDate, new Date()), [upcomingSessionDate]);

  // Live countdown ticker
  useEffect(() => {
    const target = upcomingSessionDate;
    if (!target) return;
    const tick = () => {
      const diff = target.getTime() - Date.now();
      if (diff <= 0) { setCountdown({ h: 0, m: 0, s: 0 }); return; }
      const total = Math.floor(diff / 1000);
      setCountdown({ h: Math.floor(total / 3600), m: Math.floor((total % 3600) / 60), s: total % 60 });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [upcomingSessionDate]);

  const displayDate = upcomingSessionDate ?? storedSessionDate;

  const weekdayLabel = useMemo(() => {
    if (!displayDate) return "Day Unknown";
    return new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", weekday: "long" }).format(displayDate);
  }, [displayDate]);

  const daysUntilLabel = useMemo(() => {
    if (sessionData?.isSkipped || daysUntil === null) return "—";
    return String(daysUntil);
  }, [daysUntil, sessionData?.isSkipped]);

  const daysHenceLabel = useMemo(() => {
    if (sessionData?.isSkipped) return "postponed";
    if (daysUntil === null) return "date tbd";
    if (daysUntil === 0) return "today!";
    if (daysUntil === 1) return "day hence";
    return "days hence";
  }, [daysUntil, sessionData?.isSkipped]);

  const [dialog, setDialog] = useState<"edit" | "skip" | null>(null);

  const putSession = async (updated: NextSessionData) => {
    const r = await authFetch("/api/data/next-session", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(updated) });
    await assertOk(r, "Update next session");
    await queryClient.invalidateQueries({ queryKey: ['/api/data/next-session'] });
  };

  const saveEdit = async (v: Record<string, string>) => {
    if (!sessionData) return;
    await putSession({ ...sessionData, location: v.location, agenda: v.agenda, notes: v.notes, lastUpdated: new Date().toISOString().split("T")[0] });
    setDialog(null);
  };

  const saveSkip = async (v: Record<string, string>) => {
    if (!sessionData) return;
    await putSession({ ...sessionData, isSkipped: true, skipReason: v.reason, lastUpdated: new Date().toISOString().split("T")[0] });
    setDialog(null);
  };

  const handleUnskip = async () => {
    if (!sessionData) return;
    const updated = { ...sessionData, isSkipped: false, skipReason: "", lastUpdated: new Date().toISOString().split("T")[0] };
    try {
      const r = await authFetch("/api/data/next-session", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(updated) });
      await assertOk(r, "Update next session");
      await queryClient.invalidateQueries({ queryKey: ['/api/data/next-session'] });
    } catch (e) { setError(toErrorMessage(e)); }
  };

  const handleAdvance = async () => {
    if (!sessionData) return;
    const current = new Date(sessionData.date);
    current.setDate(current.getDate() + 7);
    const updated = { ...sessionData, date: current.toISOString().split("T")[0], isSkipped: false, skipReason: "", lastUpdated: new Date().toISOString().split("T")[0] };
    try {
      const r = await authFetch("/api/data/next-session", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(updated) });
      await assertOk(r, "Update next session");
      await queryClient.invalidateQueries({ queryKey: ['/api/data/next-session'] });
    } catch (e) { setError(toErrorMessage(e)); }
  };

  if (loading) {
    return (
      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">
        <div className="flex items-center gap-3 text-grim-ink-3 font-mono text-base tracking-widest-2 uppercase">
          <span className="grim-flame" />
          Loading the summons&hellip;
        </div>
      </div>
    );
  }

  if (!sessionData) {
    return (
      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">
        {error && <ErrorBlock error={error} onDismiss={() => setError(null)} />}
        <div className="font-head text-2xl text-grim-blood-2 tracking-wider">
          The summons could not be retrieved.
        </div>
      </div>
    );
  }

  return (
    <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">
      <EditDialog dialog={dialog} sessionData={sessionData} saveEdit={saveEdit} setDialog={setDialog} />
      <SkipDialog dialog={dialog} sessionData={sessionData} saveSkip={saveSkip} setDialog={setDialog} />
      {error && <ErrorBlock error={error} onDismiss={() => setError(null)} />}

      {/* Masthead */}
      <Masthead isAdmin={isAdmin} setDialog={setDialog} sessionData={sessionData} handleUnskip={handleUnskip} handleAdvance={handleAdvance} />

      {/* Sealed summons + countdown */}
      <section className="grim-tome is-bordered mb-6.5 p-0 overflow-hidden">
        <div className="grid gap-0" style={{ gridTemplateColumns: "1.15fr 0.85fr" }}>

          {/* Parchment summons */}
          <Summons sessionData={sessionData} weekdayLabel={weekdayLabel} displayDate={displayDate} currentGameDate={currentGameDate} />

          {/* Dark countdown */}
          <Countdown sessionData={sessionData} daysUntilLabel={daysUntilLabel} daysHenceLabel={daysHenceLabel} daysUntil={daysUntil} countdown={countdown} />
        </div>
      </section>

      {/* Agenda + Notes */}
      <div className="grid grid-cols-2 gap-4.5 mb-6.5">
        <Agenda sessionData={sessionData} />

        <LastTime latestRecap={latestRecap} sessionData={sessionData} recaps={recaps} />
      </div>

      {/* Ornament divider */}
      <div className="grim-rule-ornament">
        <span className="grim-rule-ornament-glyph">❦</span>
      </div>

      {/* Quick links */}
      <QuickLinks quickLinks={quickLinks} />

    </div>
  );
}
