"use client";

import type { CalendarCategory, CalendarEvent } from "@/types/interfaces";
import { NPC,Quest,SessionRecap,UserNote } from "@/types/interfaces";
import { safeImageSrc } from "@/utils/sanitize";
import Image from "next/image";
import Link from "next/link";
import { statusChipClass } from "@/utils/chipClass";
import { dayStart,getCategoryColor } from "@/utils/calendar";
import type { Dispatch,SetStateAction } from "react";

export interface ChapterData {
  title: string;
  arc: string;
  lastUpdated?: string;
}

export const ROMAN_NUMERALS: [number, string][] = [
  [1000, "m"], [900, "cm"], [500, "d"], [400, "cd"],
  [100, "c"], [90, "xc"], [50, "l"], [40, "xl"],
  [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"],
];

export function toRoman(num: number): string {
  let n = num;
  let result = "";
  for (const [value, symbol] of ROMAN_NUMERALS) {
    while (n >= value) {
      result += symbol;
      n -= value;
    }
  }
  return result;
}

export interface NextSessionData {
  date: string;
  agenda: string;
  reminders: string[];
  currentGameDate: string;
  location?: string;
  notes?: string;
  lastUpdated?: string;
  isSkipped?: boolean;
  skipReason?: string;
}

export const QUICK_LINKS = [
  { sigil: "⌬", title: "Forge VTT",     sub: "Virtual tabletop",  tint: "ember",  href: "https://azorians-bounty.forge-vtt.com/" },
  { sigil: "✠", title: "D&D Beyond",    sub: "Sheets & spells",    tint: "arcane", href: "https://www.dndbeyond.com/campaigns/4659028" },
  { sigil: "☾", title: "Session Recap", sub: "Last night's tale",  tint: "gold",   href: "/campaign/recaps" },
  { sigil: "⚔", title: "Pronunciations",sub: "Name guide",         tint: "blood",  href: "/campaign/pronunciations" },
];

export const HOUSE_RULES = [
  {
    roman: "I",
    label: "Of Natural Twenties",
    title: '"I got a nat 20 on my attack roll!"',
    body: "Upon a critical strike, add the dice's maximum to what thou hast already rolled. A dagger of 1d4+3 then deals 1d4+7; sneak attack of 3d6 adds +18. The blade is doubled in mercy, not in chance.",
  },
  {
    roman: "II",
    label: "Of Inspiration",
    title: '"How do I use my inspiration?"',
    body: "Earned through recap or roleplay. On checks & saves it sets thy result to 20 + thy modifier. In combat, wield it as advantage for thyself or an ally, or disadvantage upon the foe.",
  },
  {
    roman: "III",
    label: "Of Healing Draughts",
    title: '"And the healing potions?"',
    body: "Quaffed in combat as a bonus action: roll the dice. Quaffed at thy leisure: take the maximum. Save thy potions for the quiet moments — they reward patience.",
  },
];

export function sigilStyle(tint: string): { className: string; style: React.CSSProperties } {
  const gradients: Record<string, string> = {
    ember: "linear-gradient(180deg, oklch(0.40 0.12 40), oklch(0.25 0.08 35))",
    arcane: "linear-gradient(180deg, oklch(0.30 0.10 285), oklch(0.20 0.06 290))",
    blood: "linear-gradient(180deg, oklch(0.38 0.16 22), oklch(0.25 0.12 22))",
  };
  const borderClasses: Record<string, string> = {
    ember: "border-grim-ember",
    arcane: "border-grim-arcane",
    blood: "border-grim-blood-2",
  };
  const background = gradients[tint] ?? "linear-gradient(180deg, oklch(0.45 0.10 80), oklch(0.30 0.08 78))";
  const borderClass = borderClasses[tint] ?? "border-grim-gold-2";
  return {
    className: `w-11 h-11 shrink-0 flex items-center justify-center font-display text-4xl border ${borderClass}`,
    style: { borderRadius: 1, color: "oklch(0.92 0.05 70)", boxShadow: "inset 0 1px 0 oklch(0.90 0.10 80 / 0.2)", background },
  };
}

export function toPlainText(md: string): string {
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/#{1,6}\s+/g, '')
    .replace(/[*_]{1,3}([^*_\n]+)[*_]{1,3}/g, '$1')
    .replace(/`+[^`\n]*`+/g, '')
    .replace(/^\s*[-*+>]+\s+/gm, '')
    .replace(/\n+/g, ' ')
    .trim();
}

export function questRailState(status: string) {
  if (status === 'active') return 'ember';
  if (status === 'onhold') return 'arcane';
  return 'dim';
}

export function questMeta(status: string) {
  if (status === 'active') return 'in motion';
  if (status === 'onhold') return 'stalled';
  if (status === 'completed') return 'completed';
  if (status === 'failed') return 'failed';
  return status;
}

export function questDescription(quest: Quest): string {
  if (!quest.notes || quest.notes.length === 0) return '';
  const last = quest.notes[quest.notes.length - 1];
  const raw = typeof last === 'string' ? last : (last as UserNote).content;
  return toPlainText(raw).slice(0, 120);
}

export function statusLabel(status?: string) {
  if (!status) return "unknown";
  const s = status.toLowerCase();
  if (s === "alive") return "alive";
  if (s === "deceased") return "deceased";
  return "unknown";
}

export function Masthead({ isDM, setEditingChapter, chapterData, chapterSession }: {
  isDM: boolean;
  setEditingChapter: Dispatch<SetStateAction<boolean>>;
  chapterData: ChapterData | null;
  chapterSession: { sessionNumber: number; roman: string; };
}) {
  return (
    <header className="flex items-end justify-between gap-6 mb-7">
      <div>
        <div className="grim-page-eyebrow">Codex of the Dungeon Master</div>
        <h1 className="grim-page-title">Azorian&apos;s Bounty</h1>
        <p className="grim-page-sub">Welcome, scrivener. The candles are lit and the ink is wet — your campaign awaits.</p>
      </div>
      <div className="text-right pb-1.5">
        <div className="flex items-center justify-end gap-2 mb-1">
          <div className="grim-label">Chapter</div>
          {isDM && (
            <button className="grim-btn is-ghost py-0.5 px-1.5 text-xs" onClick={() => setEditingChapter(true)} title="Edit chapter">✎</button>
          )}
        </div>
        <div className="font-display text-4xl text-grim-gold leading-none">
          {chapterData?.title || "Untitled Chapter"}
        </div>
        <div className="grim-mono text-sm text-grim-ink-3 tracking-widest-2 mt-1">
          <span title={`Session ${chapterSession.sessionNumber}`} className="cursor-help">
            session {chapterSession.roman}
          </span>
          {chapterData?.arc && <> · {chapterData.arc}</>}
        </div>
      </div>
    </header>
  );
}

export function Summons({ sessionDateStr, sessionData, currentGameDate }: {
  sessionDateStr: string;
  sessionData: NextSessionData | null;
  currentGameDate: string | null;
}) {
  return (
    <div className="grim-parchment rounded-none m-0 min-h-65 py-8 px-10">
      <div className="flex justify-between items-start mb-3.5">
        <div>
          <div className="grim-mono text-sm tracking-widest-4 text-grim-parchment-eyebrow uppercase">
            By order of the Master
          </div>
          <div className="font-display text-6xl text-grim-blood leading-none mt-1">
            A Summoning
          </div>
        </div>
        <div className="grim-seal">✦</div>
      </div>

      <div className="font-body text-xl mt-3" style={{ color: "oklch(0.28 0.03 50)", lineHeight: 1.6 }}>
        {sessionDateStr ? (
          <>Hark and attend! The party is bid to gather upon{" "}
          <b className="font-head">{sessionDateStr}</b>
          {sessionData?.location ? (
            <>, that we may continue the bloody business of <i>{sessionData.location}</i>.</>
          ) : (
            <>, that we may continue the party&apos;s bloody business.</>
          )}</>
        ) : (
          <>The next session date is yet to be proclaimed. Watch the skies, adventurer.</>
        )}
      </div>

      <div className="flex gap-7 mt-5.5 pt-4" style={{ borderTop: "1px dashed oklch(0.55 0.08 50 / 0.5)" }}>
        <div>
          <div className="grim-mono text-xs tracking-widest-4 text-grim-parchment-eyebrow uppercase">Game Date</div>
          <div className="font-display text-2xl text-grim-parchment-ink-3 mt-0.5" style={{ lineHeight: 1.2 }}>
            {currentGameDate ?? "—"}
          </div>
        </div>
        {sessionData?.location && (
          <div>
            <div className="grim-mono text-xs tracking-widest-4 text-grim-parchment-eyebrow uppercase">Location</div>
            <div className="font-display text-2xl text-grim-parchment-ink-3 mt-0.5" style={{ lineHeight: 1.2 }}>
              {sessionData.location}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function Countdown({ daysUntil, sessionData, sessionDateStr, latestRecap }: {
  daysUntil: number | null;
  sessionData: NextSessionData | null;
  sessionDateStr: string;
  latestRecap: SessionRecap | null;
}) {
  return (
    <div className="py-7 px-8 flex flex-col gap-4" style={{ background: "linear-gradient(180deg, oklch(0.16 0.035 290), oklch(0.12 0.030 295))" }}>
      <div className="flex items-center justify-between">
        <div className="grim-h-section m-0">The Vigil Approaches</div>
        <div className="flex items-center gap-1.5">
          <span className="grim-flame"/>
          <span className="grim-mono text-sm tracking-widest-2 text-grim-ember-2 uppercase">active</span>
        </div>
      </div>

      <div className="flex gap-3.5 items-baseline">
        <div className="font-display text-8xl text-grim-ember-2" style={{ lineHeight: 0.85, textShadow: "0 0 30px oklch(0.72 0.165 48 / 0.5)" }}>
          {daysUntil !== null && !sessionData?.isSkipped ? daysUntil : "—"}
        </div>
        <div>
          <div className="font-head text-2xl text-grim-gold tracking-wider">
            {sessionData?.isSkipped ? "skipped" : daysUntil === 0 ? "today!" : daysUntil === 1 ? "day hence" : "days hence"}
          </div>
          <div className="grim-mono text-sm text-grim-ink-3 tracking-wider-4 mt-0.5">
            {sessionDateStr || "date TBD"}
          </div>
        </div>
      </div>

      {latestRecap && (
        <div className="bg-grim-bg-overlay border border-grim-line py-3.5 px-4" style={{ borderRadius: 1 }}>
          <div className="grim-label mb-1.5">Where we left the party</div>
          <div className="font-body text-lg text-grim-ink italic mb-2" style={{ lineHeight: 1.55 }}>
            {toPlainText(latestRecap.recap).slice(0, 220).trimEnd()}…
          </div>
          <Link href="/campaign/recaps" className="grim-link text-sm font-head tracking-wider-2 uppercase">
            {latestRecap.title} ›
          </Link>
        </div>
      )}

      <div className="flex gap-2">
        <Link href="/campaign/next-session" className="grim-btn is-ember no-underline">
          View Session Details
        </Link>
      </div>
    </div>
  );
}

export function QuickAccess() {
  return (
    <section className="mb-7">
      <h2 className="grim-h-section">The Sigils of Quick Passage</h2>
      <div className="grid grid-cols-4 gap-3.5">
        {QUICK_LINKS.map((s, i) => {
          const sigil = sigilStyle(s.tint);
          return (
          <a key={i} href={s.href} target={s.href.startsWith("http") ? "_blank" : undefined} rel={s.href.startsWith("http") ? "noopener noreferrer" : undefined}
            className="grim-tome p-4.5 no-underline text-inherit cursor-pointer flex gap-3.5 items-center">
            <div className={sigil.className} style={sigil.style}>{s.sigil}</div>
            <div className="flex-1 min-w-0">
              <div className="font-head text-lg tracking-widest text-grim-ink uppercase">{s.title}</div>
              <div className="grim-mono text-sm tracking-wider-3 text-grim-ink-3 uppercase mt-0.5">{s.sub}</div>
            </div>
            <span className="text-grim-ink-4 font-display text-2xl">›</span>
          </a>
          );
        })}
      </div>
    </section>
  );
}

export function LatelyBeheld({ recentNPCs, isAdmin, isDM }: {
  recentNPCs: NPC[];
  isAdmin: boolean;
  isDM: boolean;
}) {
  return (
    <section className="grim-tome">
      <div className="grim-tome-head">
        <h3 className="grim-tome-title">Lately Beheld</h3>
        <span className="grim-tome-sub">NPCs the party has met</span>
      </div>
      <div className="grim-stack gap-2.5">
        {recentNPCs.map((npc, i) => {
          const imgSrc = safeImageSrc(npc.image);
          const nameIsHidden = Boolean(npc.nameHidden || npc.hide_name);
          const showRealName = !nameIsHidden || isAdmin || isDM;
          const name = showRealName ? (npc.name || npc.aka || "Unknown") : (npc.display_name || npc.aka || "Unknown");
          return (
            <Link key={npc.id} href={`/campaign/npcs/${npc.id}`} className="no-underline text-inherit">
              <div className={`flex gap-3 items-center pt-1.5 px-0 ${i < recentNPCs.length - 1 ? "pb-2.5 border-b border-dashed border-grim-line" : "pb-0"}`}>
                <div className="w-10 h-10 rounded-full shrink-0 overflow-hidden border border-grim-line relative">
                  {imgSrc ? (
                    <Image src={imgSrc} alt={name} fill className="object-cover object-top"/>
                  ) : (
                    <div className="grim-img-slot is-portrait w-full h-full"/>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-1.5">
                    <div className="font-head text-lg text-grim-ink tracking-wide truncate">{name}</div>
                    {nameIsHidden && (isAdmin || isDM) && (
                      <span className="grim-chip text-xs py-0.25 px-1.5 shrink-0 bg-grim-name-hidden-bg text-grim-gold-2 border border-grim-gold-2">name hidden</span>
                    )}
                    {npc.pronunciation && !nameIsHidden && <div className="font-body text-sm text-grim-ink-4 italic shrink-0">({npc.pronunciation})</div>}
                  </div>
                  <div className="grim-mono text-sm tracking-wider-2 text-grim-ink-3 uppercase truncate">
                    {[npc.race, npc.location].filter(Boolean).join(" · ")}
                  </div>
                </div>
                <span className={`${statusChipClass(npc.status)} shrink-0 text-sm`}>
                  {statusLabel(npc.status)}
                </span>
              </div>
            </Link>
          );
        })}
        <Link href="/campaign/npcs" className="grim-link font-head text-base tracking-wider-3 uppercase self-start mt-1">
          All souls in the codex ›
        </Link>
      </div>
    </section>
  );
}

export function ActiveThreads({ activeQuests }: {
  activeQuests: Quest[];
}) {
  return (
    <section className="grim-tome">
      <div className="grim-tome-head">
        <h3 className="grim-tome-title">Active Threads</h3>
        <span className="grim-tome-sub">quests in motion</span>
      </div>
      <div className="grim-stack gap-3.5">
        {activeQuests.length === 0 ? (
          <p className="font-body text-lg text-grim-ink-4 italic m-0">
            No threads are in motion.
          </p>
        ) : activeQuests.map((q, i) => {
          const state = questRailState(q.status);
          const desc = questDescription(q);
          return (
            <Link key={q.id} href={`/campaign/quests/${q.id}`} className={`flex gap-3 items-start pb-3 no-underline ${i < activeQuests.length - 1 ? "border-b border-dashed border-grim-line" : ""}`}>
              <div
                className={`w-1 self-stretch mt-1 shrink-0 ${state === "ember" ? "bg-grim-ember" : state === "arcane" ? "bg-grim-arcane" : "bg-grim-line-2"}`}
                style={{ boxShadow: state !== "dim" ? `0 0 8px ${state === "ember" ? "var(--grim-ember)" : "var(--grim-arcane)"}` : "none" }}
              />
              <div className="flex-1">
                <div className="font-head text-lg tracking-wide text-grim-ink">{q.name}</div>
                <div className="grim-mono text-sm tracking-wider-3 text-grim-ink-4 uppercase mt-0.5">{questMeta(q.status)}</div>
                {desc && <div className="text-lg text-grim-ink-2 italic mt-1.5" style={{ lineHeight: 1.45 }}>{desc}</div>}
              </div>
            </Link>
          );
        })}
        <Link href="/campaign/quests" className="grim-link font-head text-base tracking-wider-3 uppercase self-start">
          Unfurl all threads ›
        </Link>
      </div>
    </section>
  );
}

export function Reckoning({ reckoning }: {
  reckoning: { monthName: string; daysInMonth: number; weekdayNames: string[]; currentDay: number; yearLabel: string; todayOrdinal: number; upcoming: { event: CalendarEvent; ordinal: number; }[]; categories: CalendarCategory[]; } | null;
}) {
  return (
    <section className="grim-tome mb-7">
      <div className="grim-tome-head">
        <h3 className="grim-tome-title">The Reckoning</h3>
        <span className="grim-tome-sub">{reckoning ? `${reckoning.monthName} · ${reckoning.yearLabel}` : "—"}</span>
      </div>
      {reckoning ? (
        <>
          <div className="grid grid-cols-10 gap-0.75 mb-3.5">
            {reckoning.weekdayNames.map((d, i) => (
              <div key={i} className="grim-mono text-xs tracking-wider text-grim-ink-4 text-center uppercase pb-1 border-b border-grim-line">{d}</div>
            ))}
            {Array.from({ length: reckoning.daysInMonth }).map((_, i) => {
              const day = i + 1;
              const isToday = day === reckoning.currentDay;
              return (
                <div
                  key={i}
                  className={`h-6 flex flex-col items-center justify-center font-display text-sm relative ${isToday ? "bg-grim-ember-2" : "bg-transparent"}`}
                  style={{ color: isToday ? "oklch(0.20 0.03 40)" : "var(--grim-ink-2)", borderRadius: 1 }}
                >
                  {day}
                </div>
              );
            })}
          </div>
          <div className="grim-stack gap-1.5 text-lg">
            {reckoning.upcoming.length === 0 ? (
              <p className="font-body text-lg text-grim-ink-4 italic m-0">No upcoming events are recorded.</p>
            ) : reckoning.upcoming.map(({ event, ordinal }) => {
              const color = getCategoryColor(event.category, reckoning.categories);
              return (
                <div key={event.id} className="flex items-baseline gap-2">
                  <span className="grim-mono text-sm tracking-wider-2" style={{ color }}>{dayStart(event.date.day)} ▸</span>
                  <span className="text-grim-ink">
                    {event.name}
                    {ordinal === reckoning.todayOrdinal && <span className="grim-dim"> — today</span>}
                  </span>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <p className="font-body text-lg text-grim-ink-4 italic m-0">Calendar data unavailable.</p>
      )}
    </section>
  );
}

export function HouseRules() {
  return (
    <section className="grim-parchment mt-1.5">
      <div className="flex justify-between items-baseline mb-3.5">
        <div>
          <div className="grim-mono text-sm tracking-widest-4 text-grim-parchment-eyebrow uppercase">Of the House</div>
          <div className="font-display text-5xl leading-none" style={{ color: "oklch(0.25 0.05 30)" }}>Rules of the Table</div>
        </div>
        <span className="grim-mono text-sm tracking-widest-2 uppercase" style={{ color: "oklch(0.45 0.05 40)" }}>Three Edicts</span>
      </div>

      <div className="grid grid-cols-3 gap-6 text-grim-parchment-ink-3">
        {HOUSE_RULES.map((rule, i) => (
          <div key={i}>
            <div className="font-display text-3xl text-grim-blood mb-1.5">
              {rule.roman}. {rule.label}
            </div>
            <p className="text-lg m-0" style={{ lineHeight: 1.55 }}>{rule.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
