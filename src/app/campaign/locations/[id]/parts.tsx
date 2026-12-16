"use client";

import { useRouter } from "next/navigation";
import { renderMarkdown } from "@/utils/markdown";
import { stripExteriorLabel } from "@/utils/locations";
import { Location,SessionRecap,UserNote } from "@/types/interfaces";
import UserNotesEditor from "@/components/UserNotesEditor";
import Link from "next/link";
import type { Dispatch,SetStateAction } from "react";

export function TopBar({ router, location, isDM, isAdmin, dmMode, setDmMode }: {
  router: ReturnType<typeof useRouter>;
  location: Location;
  isDM: boolean;
  isAdmin: boolean;
  dmMode: boolean;
  setDmMode: Dispatch<SetStateAction<boolean>>;
}) {
  return (
    <div className="flex items-center justify-between mb-5.5">
      <div className="grim-row gap-4.5">
        <button className="grim-btn is-ghost" onClick={() => router.push("/campaign/locations")}>
          ‹ Back to the Map
        </button>
        <div className="grim-mono text-sm text-grim-ink-3 tracking-widest-2">
          codex / locations / {location.name.toLowerCase()}
        </div>
      </div>
      <div className="grim-row gap-2">
        {(isDM || isAdmin) && (
          <button
            className={`grim-btn${dmMode ? " is-ember" : " is-ghost"}`}
            onClick={() => setDmMode(!dmMode)}
          >
            <span className="grim-flame w-1.5 h-1.5" />
            {dmMode ? "DM Sight · ON" : "DM Sight · OFF"}
          </button>
        )}
        {isAdmin && (
          <button className="grim-btn is-ghost" onClick={() => router.push("/admin/data/locations")}>
            Edit
          </button>
        )}
      </div>
    </div>
  );
}

export function Hero({ location, teaser }: {
  location: Location;
  teaser: string;
}) {
  return (
    <section className="relative mb-7 border border-grim-gold-2 overflow-hidden">
      <div className="grim-img-slot w-full h-75 rounded-none">
        <div className="font-display text-lg text-grim-ink-4 tracking-wider-3 uppercase">no image on file</div>
      </div>
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, oklch(0.10 0.02 290 / 0.25) 0%, transparent 35%, oklch(0.11 0.025 290 / 0.96) 100%)" }} />

      {/* Wax seal */}
      <div className="absolute top-4.5 left-4.5">
        <div className="grim-seal w-14 h-14 text-3xl">✦</div>
      </div>

      {/* Title block */}
      <div className="absolute left-7 right-7 bottom-5.5">
        <div className="grim-page-eyebrow mb-1">Gazetteer · A Place of the Bounty</div>
        <h1 className="font-display text-8xl text-grim-gold mt-0 mx-0 mb-1.5 tracking-normal" style={{ lineHeight: 0.88, textShadow: "0 0 40px oklch(0.72 0.165 48 / 0.30)" }}>
          {location.name}
        </h1>
        {(location.pronunciation || teaser) && (
          <div className="font-body text-grim-ink-2 text-2xl" style={{ maxWidth: "60ch" }}>
            {location.pronunciation && (
              <div>pronounced <b className="font-head tracking-widest text-grim-ink">{location.pronunciation}</b></div>
            )}
            {teaser && (
              <div className="grim-card-md" dangerouslySetInnerHTML={{ __html: renderMarkdown(teaser) }} />
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export function Detail({ location, parseMarkdown }: {
  location: Location;
  parseMarkdown: (markdown: string) => string;
}) {
  return (
    location.detail ? (
      <section className="grim-tome">
        <div className="grim-tome-head">
          <h3 className="grim-tome-title">The Chronicle</h3>
          <span className="grim-tome-sub">a full account of this place</span>
        </div>
        <div
          className="prose dark:prose-invert max-w-none prose-sm text-grim-ink-2 font-body text-xl"
          style={{ lineHeight: 1.65 }}
          dangerouslySetInnerHTML={{ __html: parseMarkdown(location.detail) }}
        />
      </section>
    ) : (
      <section className="grim-tome border border-dashed border-grim-line-2 text-center py-7 px-6 text-grim-ink-4">
        <div className="font-display text-4xl text-grim-ink-3">~ uncharted ~</div>
        <div className="grim-mono text-sm tracking-widest-2 uppercase mt-1">No further record in the codex</div>
      </section>
    )
  );
}

export function Districts({ subLocations, router }: {
  subLocations: Location[];
  router: ReturnType<typeof useRouter>;
}) {
  return (
    subLocations.length > 0 && (
      <section className="grim-tome">
        <div className="grim-tome-head">
          <h3 className="grim-tome-title">Notable Places</h3>
          <span className="grim-tome-sub">{subLocations.length} place{subLocations.length !== 1 ? "s" : ""} of note</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {subLocations.map((sub) => (
            <div
              key={sub.id}
              onClick={() => router.push(`/campaign/locations/${sub.id}`)}
              className="py-2.75 px-3.25 border border-grim-line bg-grim-bg-overlay/50 cursor-pointer relative"
            >
              <div className="font-head text-lg text-grim-ink tracking-wide mb-1">{sub.name}</div>
              {sub.pronunciation && (
                <div className="grim-mono text-xs text-grim-ember-2 tracking-wider-3 uppercase mb-1">{sub.pronunciation}</div>
              )}
              {stripExteriorLabel(sub.teaser) && (
                <div
                  className="grim-card-md text-base text-grim-ink-2"
                  style={{ lineHeight: 1.45 }}
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(stripExteriorLabel(sub.teaser)) }}
                />
              )}
            </div>
          ))}
        </div>
      </section>
    )
  );
}

export function Appearances({ appearances }: {
  appearances: SessionRecap[];
}) {
  return (
    appearances.length > 0 && (
      <section className="grim-tome">
        <div className="grim-tome-head">
          <h3 className="grim-tome-title">Session Appearances</h3>
          <span className="grim-tome-sub">{appearances.length} recap{appearances.length !== 1 ? "s" : ""}</span>
        </div>
        <div className="grim-stack gap-2">
          {appearances.map((r) => (
            <Link
              key={r.id ?? r.date}
              href={`/campaign/recaps/${r.id ?? r.date}`}
              className="no-underline text-inherit block"
            >
              <div className="flex items-baseline justify-between gap-2 py-1.5 px-0 border-b border-dashed border-grim-line">
                <span className="font-head text-lg text-grim-ink tracking-wide">{r.title}</span>
                <span className="grim-mono text-sm text-grim-ink-4 tracking-widest shrink-0">{r.date}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    )
  );
}

export function PartyNotes({ location, handleUpdateNotes, userId, isAdmin }: {
  location: Location;
  handleUpdateNotes: (notes: UserNote[]) => Promise<void>;
  userId: string | undefined;
  isAdmin: boolean;
}) {
  return (
    <section className="grim-tome">
      <div className="grim-tome-head">
        <h3 className="grim-tome-title">Party Notes</h3>
        <span className="grim-tome-sub">field observations</span>
      </div>
      <UserNotesEditor
        notes={location.notes || []}
        onChange={handleUpdateNotes}
        currentUser={userId}
        isAdmin={isAdmin}
      />
    </section>
  );
}

export function MasterNotes({ isDM, isAdmin, dmMode, location, parseMarkdown }: {
  isDM: boolean;
  isAdmin: boolean;
  dmMode: boolean;
  location: Location;
  parseMarkdown: (markdown: string) => string;
}) {
  return (
    (isDM || isAdmin) && (
        dmMode ? (
          location.gm_notes ? (
            <section className="grim-tome border border-grim-arcane" style={{ background: "linear-gradient(180deg, oklch(0.18 0.05 285), oklch(0.13 0.04 290))" }}>
              <div className="grim-tome-head border-grim-arcane/30">
                <h3 className="grim-tome-title text-grim-arcane">★ Master&apos;s Marginalia</h3>
                <span className="grim-tome-sub">hidden from the party</span>
              </div>
              <div
                className="prose dark:prose-invert max-w-none prose-sm text-grim-ink font-body text-lg"
                style={{ lineHeight: 1.6 }}
                dangerouslySetInnerHTML={{ __html: parseMarkdown(location.gm_notes) }}
              />
            </section>
          ) : isAdmin ? (
            <section className="grim-tome border border-dashed border-grim-arcane/50 text-center py-5.5 px-5 text-grim-ink-4">
              <div className="font-display text-3xl text-grim-arcane/60">~ no marginalia ~</div>
              <div className="grim-mono text-sm tracking-widest-2 uppercase mt-1">No DM notes for this location</div>
            </section>
          ) : null
        ) : (
          <section className="grim-tome border border-dashed border-grim-line-2 text-center py-5.5 px-5 text-grim-ink-4">
            <div className="font-display text-3xl text-grim-ink-3">~ sealed ~</div>
            <div className="grim-mono text-sm tracking-widest-2 uppercase mt-1">Master&apos;s marginalia hidden</div>
          </section>
        )
      )
  );
}
