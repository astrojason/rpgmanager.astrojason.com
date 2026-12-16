"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { PC,Deity } from "@/types/interfaces";
import Link from "next/link";
import { statusChipClass } from "@/utils/chipClass";
import type { Dispatch,SetStateAction } from "react";

export function PortraitModal({ showFullImage, selectedImage, setShowFullImage, pc, showGif, fadeGif, selectedGif }: {
  showFullImage: boolean;
  selectedImage: string | undefined;
  setShowFullImage: Dispatch<SetStateAction<boolean>>;
  pc: PC;
  showGif: boolean;
  fadeGif: boolean;
  selectedGif: string | undefined;
}) {
  return (
    showFullImage && selectedImage && (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-grim-backdrop/85"
        onClick={() => setShowFullImage(false)}
      >
        <div
          className="relative w-full max-w-225 m-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="relative">
            <Image
              src={selectedImage}
              alt={pc.name || pc.nickname || ""}
              width={900}
              height={600}
              className={`object-contain w-full h-auto transition-opacity duration-[3000ms] ${showGif && fadeGif ? "opacity-0" : "opacity-100"}`}
            />
            {showGif && selectedGif && (
              <Image
                src={selectedGif}
                alt={pc.name || pc.nickname || ""}
                width={900}
                height={600}
                unoptimized
                className={`object-contain absolute top-0 left-0 w-full h-full transition-all duration-[3000ms] ${fadeGif ? "opacity-100 blur-0 drop-shadow-[0_0_32px_rgba(0,212,255,0.7)]" : "opacity-0 blur-md"}`}
              />
            )}
          </div>
          <button
            className="grim-btn is-ghost absolute top-2 right-2"
            onClick={() => setShowFullImage(false)}
          >
            ✕ Close
          </button>
        </div>
      </div>
    )
  );
}

export function PortraitPane({ selectedImage, pc, showGif, fadeGif, selectedGif, setShowFullImage }: {
  selectedImage: string | undefined;
  pc: PC;
  showGif: boolean;
  fadeGif: boolean;
  selectedGif: string | undefined;
  setShowFullImage: Dispatch<SetStateAction<boolean>>;
}) {
  return (
    <div className="relative aspect-square border border-grim-gold-2 overflow-hidden">
      {selectedImage ? (
        <>
          <Image
            src={selectedImage}
            alt={pc.name || pc.nickname || ""}
            fill
            className={`object-cover object-top transition-opacity duration-[3000ms] ${showGif && fadeGif ? "opacity-0" : "opacity-100"}`}
          />
          {showGif && selectedGif && (
            <Image
              src={selectedGif}
              alt={pc.name || pc.nickname || ""}
              fill
              unoptimized
              className={`object-cover object-top absolute top-0 left-0 w-full h-full transition-all duration-[3000ms] ${fadeGif ? "opacity-100 blur-0 drop-shadow-[0_0_32px_rgba(0,212,255,0.7)]" : "opacity-0 blur-md"}`}
            />
          )}
          <button
            className="grim-btn is-ghost absolute top-2.5 right-2.5 z-10 text-2xl py-1 px-2.5"
            onClick={() => setShowFullImage(true)}
            aria-label="View full image"
          >
            ⊙
          </button>
        </>
      ) : (
        <div className="grim-img-slot is-portrait w-full h-full" />
      )}
    </div>
  );
}

export function CharacterHeader({ pc }: {
  pc: PC;
}) {
  return (
    <div>
      <div className="grim-page-eyebrow mb-1.5">Dossier of a Fellow Traveller</div>
      <div className="flex gap-3 items-baseline flex-wrap">
        <h1 className="font-display text-7xl text-grim-gold m-0" style={{ lineHeight: 0.9, textShadow: "0 0 36px oklch(0.72 0.165 48 / 0.3)" }}>
          {pc.name}
        </h1>
        {pc.nickname && (
          <span className="font-body text-2xl text-grim-ink-2">
            &ldquo;{pc.nickname}&rdquo;
          </span>
        )}
      </div>
      <div className="font-head text-xl text-grim-ink tracking-wider mt-1.5">
        {pc.race} · {pc.class}
      </div>
    </div>
  );
}

export function OfThePerson({ pc }: {
  pc: PC;
}) {
  return (
    <section className="grim-tome">
      <div className="grim-tome-head">
        <h3 className="grim-tome-title">Of the Person</h3>
      </div>
      <div className="grim-stack gap-2.5 text-lg">
        {([
          ["Hometown", pc.hometown],
          ["Race", pc.race],
          ["Calling", pc.class],
        ] as [string, string][]).map(([k, v], i) => (
          <div key={i} className={`flex justify-between gap-3 pb-2 ${i < 2 ? "border-b border-dotted border-grim-line" : ""}`}>
            <span className="grim-mono text-sm tracking-wider-3 text-grim-ink-4 uppercase">{k}</span>
            <span className="font-head text-lg text-grim-ink text-right">{v || "—"}</span>
          </div>
        ))}
      </div>
      <div className="grim-rule" />
      <span className={statusChipClass(pc.status)}>
        {pc.status === "Deceased" ? "Departed" : pc.status || "Unknown"}
      </span>
    </section>
  );
}

export function Allegiances({ pc, router, getFactionName }: {
  pc: PC;
  router: ReturnType<typeof useRouter>;
  getFactionName: (factionId: string) => string;
}) {
  return (
    pc.factions && pc.factions.length > 0 && (
      <section className="grim-tome">
        <div className="grim-tome-head">
          <h3 className="grim-tome-title">Sworn Allegiances</h3>
        </div>
        <div className="flex gap-2.5 flex-wrap">
          {pc.factions.map((factionId) => (
            <button
              key={factionId}
              className="grim-chip is-faction cursor-pointer text-base py-1 px-3"
              onClick={() => router.push(`/campaign/factions/${factionId}`)}
            >
              ⚑ {getFactionName(factionId)}
            </button>
          ))}
        </div>
      </section>
    )
  );
}

export function DeityList({ deities, isAdmin, isDM }: {
  deities: Deity[];
  isAdmin: boolean;
  isDM: boolean;
}) {
  return (
    deities.length > 0 && (
      <section className="grim-tome mb-6">
        <div className="grim-tome-head">
          <h3 className="grim-tome-title">Divine Devotion</h3>
          <span className="grim-tome-sub">{deities.length === 1 ? "deity" : "deities"}</span>
        </div>
        <div className="grim-stack gap-2">
          {deities.map(d => (
            <Link key={d.id} href={`/campaign/deities/${d.id}`} className="no-underline text-inherit block">
              <div className="flex items-baseline justify-between gap-2 py-1.5 px-0 border-b border-dashed border-grim-line">
                <span className="flex items-baseline gap-1.5">
                  <span className="font-head text-lg text-grim-gold tracking-wide">✦ {d.name}</span>
                  {d.hidden && (isAdmin || isDM) && <span className="grim-chip is-blood text-xs py-0 px-1.5">hidden</span>}
                </span>
                <span className="grim-mono text-sm text-grim-ink-4 tracking-widest shrink-0">{d.domain || "—"}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    )
  );
}
