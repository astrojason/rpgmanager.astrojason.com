"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { Deity } from "@/types/interfaces";
import { safeImageSrc } from "@/utils/sanitize";
import type { Dispatch,SetStateAction } from "react";

export function alignmentChipClass(alignment?: string): string {
  const a = (alignment || "").toLowerCase();
  if (a.includes("good")) return "grim-chip is-alive";
  if (a.includes("evil")) return "grim-chip is-deceased";
  return "grim-chip is-unknown";
}

export function Search({ searchTerm, setSearchTerm, isAdmin, setHiddenOnly, hiddenOnly, hiddenCount }: {
  searchTerm: string;
  setSearchTerm: Dispatch<SetStateAction<string>>;
  isAdmin: boolean;
  setHiddenOnly: Dispatch<SetStateAction<boolean>>;
  hiddenOnly: boolean;
  hiddenCount: number;
}) {
  return (
    <section className="flex gap-3 items-stretch mb-5.5">
      <div className="relative flex-1 min-w-70">
        <input
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          placeholder="Seek a name, a domain, a power…"
          className="w-full bg-grim-bg-3 border border-grim-line-2 text-grim-ink font-body text-xl pt-3 pr-4 pb-3 pl-10.5 outline-none"
        />
        <span
          className="absolute left-3.5 text-grim-gold-2 text-2xl"
          style={{ top: "50%", transform: "translateY(-50%)" }}
        >✦</span>
      </div>
      {isAdmin && (
        <button
          onClick={() => setHiddenOnly(v => !v)}
          className={`grim-btn ${hiddenOnly ? "is-blood" : "is-ghost"} py-1.5 px-3 border ${hiddenOnly ? "border-grim-blood-2" : "border-grim-line"} ${hiddenOnly ? "" : "bg-transparent"}`}
        >
          Hidden Only
          <span className="grim-mono text-sm opacity-70 ml-1.5">{hiddenCount}</span>
        </button>
      )}
    </section>
  );
}

export function DeityCard({ deity, router, isAdmin }: {
  deity: Deity;
  router: ReturnType<typeof useRouter>;
  isAdmin: boolean;
}) {
  return (
    <div
      key={deity.id}
      onClick={() => router.push(`/campaign/deities/${deity.id}`)}
      className="grim-tome py-4 px-4.5 cursor-pointer border border-grim-line flex items-center gap-3.5 relative"
      style={{ transition: "transform 0.15s ease, border-color 0.15s ease" }}
      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)"; (e.currentTarget as HTMLElement).style.borderColor = "var(--grim-gold-2)"; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.transform = ""; (e.currentTarget as HTMLElement).style.borderColor = "var(--grim-line)"; }}
    >
      {deity.hidden && isAdmin && (
        <span className="grim-mono absolute top-2 right-2.5 text-xs tracking-wider-3 text-grim-blood-2 uppercase">hidden</span>
      )}
      {/* Avatar */}
      <div className="w-14 h-14 rounded-full overflow-hidden border border-grim-gold-2 shrink-0 relative bg-grim-bg-3">
        {safeImageSrc(deity.image) ? (
          <Image src={safeImageSrc(deity.image)!} alt={deity.name} fill className="object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center font-display text-3xl text-grim-gold-2">✦</div>
        )}
      </div>
      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="font-display text-2xl text-grim-gold leading-none tracking-normal truncate">
          {deity.name}
        </div>
        {deity.domain && (
          <div className="grim-mono text-xs text-grim-gold-2 tracking-wider-3 uppercase mt-0.75">
            {deity.domain}
          </div>
        )}
        {deity.alignment && (
          <div className="mt-1.5">
            <span className={`${alignmentChipClass(deity.alignment)} text-xs py-0.5 px-1.5`}>{deity.alignment}</span>
          </div>
        )}
      </div>
    </div>
  );
}
