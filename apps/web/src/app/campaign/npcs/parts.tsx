"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { NPC } from "@/types/interfaces";
import { renderMarkdown } from "@/utils/markdown";
import { safeImageSrc } from "@/utils/sanitize";
import { statusChipClass } from "@/utils/chipClass";
import type { Dispatch,SetStateAction } from "react";

export const PAGE_SIZE = 24;

export function SearchAndStatus({ searchTerm, setSearchTerm, FILTERS, setStatusFilter, statusFilter }: {
  searchTerm: string;
  setSearchTerm: Dispatch<SetStateAction<string>>;
  FILTERS: { id: string; label: string; count: number; }[];
  setStatusFilter: Dispatch<SetStateAction<string>>;
  statusFilter: string;
}) {
  return (
    <section className="flex gap-3 items-stretch mb-5.5">
      <div className="relative flex-1 min-w-70">
        <input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Seek a name, a face, a deed…"
          className="w-full bg-grim-bg-3 border border-grim-line-2 text-grim-ink font-body text-xl pt-3 pr-4 pb-3 pl-10.5 outline-none"
        />
        <span
          className="absolute left-3.5 text-grim-gold-2 text-2xl"
          style={{ top: "50%", transform: "translateY(-50%)" }}
        >✦</span>
      </div>
      <div className="flex gap-1 p-1 bg-grim-bg-3 border border-grim-line overflow-hidden">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setStatusFilter(f.id)}
            className={`grim-btn ${statusFilter === f.id ? "is-ember" : "is-ghost"} py-1.5 px-3 border ${statusFilter === f.id ? "border-grim-ember" : "border-transparent"} ${statusFilter === f.id ? "" : "bg-transparent"}`}
          >
            {f.label}
            <span className="grim-mono text-sm opacity-70 ml-0.5">{f.count}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

interface NpcCardProps {
  npc: NPC;
  router: ReturnType<typeof useRouter>;
  hasValidImage: (src?: string | null | undefined) => boolean;
  displayName: (npc: NPC) => string;
  isDM: boolean;
  isAdmin: boolean;
  isNameHidden: (npc: NPC) => boolean;
  getFactionName: (factionId: string) => string;
}

type PortraitProps = Pick<NpcCardProps, "npc" | "hasValidImage" | "displayName" | "isDM" | "isAdmin">;

function CardPortrait({ npc, hasValidImage, displayName, isDM, isAdmin }: PortraitProps) {
  return (
      <div className="relative aspect-square">
        {hasValidImage(npc.image) ? (
          <Image
            src={safeImageSrc(npc.image)!}
            alt={displayName(npc) || ""}
            fill
            className="object-cover object-top"
            style={{ filter: npc.status?.toLowerCase() === "deceased" ? "grayscale(0.7)" : "none" }}
          />
        ) : (
          <div className="grim-img-slot is-portrait w-full h-full" />
        )}
        <div className="absolute top-1.75 left-1.75 flex flex-col gap-0.75">
          <span className={`${statusChipClass(npc.status)} text-xs py-0.5 px-1.5`}>{npc.status || "Unknown"}</span>
          {npc.hidden && (isDM || isAdmin) && (
            <span className="grim-chip text-xs py-0.5 px-1.5 text-grim-arcane border border-grim-arcane" style={{ background: "oklch(0.25 0.06 285 / 0.85)" }}>hidden</span>
          )}
        </div>
      </div>
  );
}

type FootnoteProps = Pick<NpcCardProps, "npc" | "isDM" | "isAdmin" | "getFactionName">;

function CardFootnotes({ npc, isDM, isAdmin, getFactionName }: FootnoteProps) {
  return (
    <>
        {npc.factions && npc.factions.length > 0 && (
          <div className="mt-auto pt-1.75 border-t border-dashed border-grim-line">
            <div className="grim-mono text-xs text-grim-ink-4 tracking-wider-2 uppercase truncate">
              ⚑ {getFactionName(npc.factions[0])}
            </div>
          </div>
        )}
        {(isDM || isAdmin) && npc.roleplaying_notes && (
          <div className="mt-1.5 pt-1.5 border-t border-dashed border-grim-arcane/25">
            <div
              className="grim-card-md text-sm line-clamp-2"
              style={{ color: "oklch(0.70 0.12 285)", lineHeight: 1.4 }}
              dangerouslySetInnerHTML={{ __html: renderMarkdown(npc.roleplaying_notes) }}
            />
          </div>
        )}
    </>
  );
}

type CardBodyProps = Pick<NpcCardProps, "npc" | "displayName" | "isDM" | "isAdmin" | "isNameHidden" | "getFactionName">;

function CardBody({ npc, displayName, isDM, isAdmin, isNameHidden, getFactionName }: CardBodyProps) {
  return (
      <div className="pt-2.5 px-3 pb-3 flex flex-col justify-start">
        <div className="flex items-baseline gap-1.5 min-w-0">
          <div className="font-display text-2xl text-grim-gold leading-none tracking-normal truncate">
            {displayName(npc) || "Unknown"}
          </div>
          {isNameHidden(npc) && (isDM || isAdmin) && (
            <span className="grim-chip text-xs py-0.5 px-1.5 shrink-0 bg-grim-name-hidden-bg text-grim-gold-2 border border-grim-gold-2">name hidden</span>
          )}
        </div>
        {npc.pronunciation && !isNameHidden(npc) && (
          <div className="grim-mono text-xs text-grim-ink-4 tracking-wider-2 mt-0.5">
            ({npc.pronunciation})
          </div>
        )}
        <div className="grim-mono text-xs text-grim-ink-3 tracking-wider-3 uppercase mt-0.75 truncate">
          {npc.race}{npc.gender ? ` · ${npc.gender}` : ""}
        </div>
        {npc.location && (
          <div className="grim-mono text-xs text-grim-ink-4 tracking-widest mt-0.5 truncate">
            ⌖ {npc.location}
          </div>
        )}
        {npc.description && (
          <div
            className="grim-card-md is-quoted text-base text-grim-ink-2 mt-1.75 line-clamp-3"
            style={{ lineHeight: 1.4 }}
            dangerouslySetInnerHTML={{ __html: renderMarkdown(npc.description) }}
          />
        )}
        <CardFootnotes npc={npc} isDM={isDM} isAdmin={isAdmin} getFactionName={getFactionName} />
      </div>
  );
}

export function NpcCard({ npc, router, hasValidImage, displayName, isDM, isAdmin, isNameHidden, getFactionName }: NpcCardProps) {
  return (
    <div
      key={npc.id}
      onClick={() => router.push(`/campaign/npcs/${npc.id}`)}
      className="grim-tome p-0 overflow-hidden cursor-pointer grid border border-grim-line"
      style={{ gridTemplateColumns: "38% 1fr", transition: "transform 0.15s ease, border-color 0.15s ease" }}
      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)"; (e.currentTarget as HTMLElement).style.borderColor = "var(--grim-gold-2)"; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.transform = ""; (e.currentTarget as HTMLElement).style.borderColor = "var(--grim-line)"; }}
    >
      <CardPortrait npc={npc} hasValidImage={hasValidImage} displayName={displayName} isDM={isDM} isAdmin={isAdmin} />
      <CardBody npc={npc} displayName={displayName} isDM={isDM} isAdmin={isAdmin} isNameHidden={isNameHidden} getFactionName={getFactionName} />
    </div>
  );
}

export function Pagination({ totalPages, currentPage, setPage }: {
  totalPages: number;
  currentPage: number;
  setPage: Dispatch<SetStateAction<number>>;
}) {
  return (
    totalPages > 1 && (
      <div className="flex justify-center items-center gap-2.5 mt-5.5">
        <button
          className={`grim-btn is-ghost ${currentPage === 1 ? "opacity-40 cursor-default" : "opacity-100 cursor-pointer"}`}
          onClick={() => setPage(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
        >
          ‹ Prev
        </button>
        <span className="grim-mono text-sm tracking-wider-3 text-grim-ink-3 uppercase">
          Page {currentPage} of {totalPages}
        </span>
        <button
          className={`grim-btn is-ghost ${currentPage === totalPages ? "opacity-40 cursor-default" : "opacity-100 cursor-pointer"}`}
          onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages}
        >
          Next ›
        </button>
      </div>
    )
  );
}
