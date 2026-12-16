"use client";

import { CheckList } from "@/components/campaign/formFields";
import NpcFormModal from "@/components/campaign/NpcFormModal";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { NPC,Deity,UserNote,SessionRecap } from "@/types/interfaces";
import { renderMarkdownWithLinks,AutoLinkEntity } from "@/utils/markdown";
import UserNotesEditor from "@/components/UserNotesEditor";
import { safeImageSrc } from "@/utils/sanitize";
import Link from "next/link";
import { statusChipClass } from "@/utils/chipClass";
import type { Dispatch,SetStateAction } from "react";

export function EditNpcModal({ showEditForm, isAdmin, editingNPC, setEditingNPC, linkEntities, userId, error, setError, handleSaveNPC, setShowEditForm, linkableNpcs }: {
  showEditForm: boolean;
  isAdmin: boolean;
  editingNPC: Partial<NPC>;
  setEditingNPC: Dispatch<SetStateAction<Partial<NPC>>>;
  linkEntities: ({ id: string; name: string; type: "pc"; url: string; } | { id: string; name: string; type: "faction"; url: string; } | { id: string; name: string; type: "deity"; url: string; })[];
  userId: string | undefined;
  error: string;
  setError: Dispatch<SetStateAction<string>>;
  handleSaveNPC: (data: Partial<NPC>) => Promise<void>;
  setShowEditForm: Dispatch<SetStateAction<boolean>>;
  linkableNpcs: { id: string; name: string; }[];
}) {
  return (
    showEditForm && isAdmin && (
      <NpcFormModal
        title="Edit Dossier"
        submitLabel="Save Changes"
        value={editingNPC}
        onChange={setEditingNPC}
        linkEntities={linkEntities}
        userId={userId}
        isAdmin={isAdmin}
        error={error}
        onDismissError={() => setError("")}
        onSubmit={() => handleSaveNPC(editingNPC)}
        onClose={() => { setShowEditForm(false); setEditingNPC({}); setError(""); }}
      >
        <CheckList
          label="Linked NPCs"
          filterPlaceholder="Filter souls…"
          options={linkableNpcs}
          selected={editingNPC.linked_npcs}
          onChange={(linked_npcs) => setEditingNPC({ ...editingNPC, linked_npcs })}
        />
      </NpcFormModal>
    )
  );
}

export function PortraitLightbox({ showFullImage, setShowFullImage, selectedNpcImage, displayName, npc }: {
  showFullImage: boolean;
  setShowFullImage: Dispatch<SetStateAction<boolean>>;
  selectedNpcImage: string | undefined;
  displayName: (n: NPC) => string;
  npc: NPC;
}) {
  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center transition-opacity duration-300 bg-grim-backdrop/85 ${showFullImage ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
      onClick={() => setShowFullImage(false)}
    >
      <div
        className={`relative max-w-3xl w-full transform transition-transform duration-300 ${showFullImage ? "scale-100" : "scale-90"}`}
        onClick={(e) => e.stopPropagation()}
      >
        {selectedNpcImage ? (
          <Image src={selectedNpcImage} alt={displayName(npc) || ""} width={900} height={600} className={`object-contain rounded shadow-2xl transition-all duration-300 ${showFullImage ? "opacity-100 scale-100" : "opacity-0 scale-90"}`} />
        ) : (
          <div className={`w-full h-150 grim-img-slot is-portrait flex items-center justify-center text-5xl transition-all duration-300 text-grim-ink-4 ${showFullImage ? "opacity-100 scale-100" : "opacity-0 scale-90"}`}>?</div>
        )}
        <button className="grim-btn is-ghost absolute top-2 right-2" onClick={() => setShowFullImage(false)}>Close</button>
      </div>
    </div>
  );
}

export function TopBar({ router, displayName, npc, isDM, isAdmin, dmMode, setDmMode, startEditing, handleDeleteNPC }: {
  router: ReturnType<typeof useRouter>;
  displayName: (n: NPC) => string;
  npc: NPC;
  isDM: boolean;
  isAdmin: boolean;
  dmMode: boolean;
  setDmMode: Dispatch<SetStateAction<boolean>>;
  startEditing: () => void;
  handleDeleteNPC: () => void;
}) {
  return (
    <div className="flex items-center justify-between mb-7">
      <div className="grim-row gap-4.5">
        <button className="grim-btn is-ghost" onClick={() => router.push("/campaign/npcs")}>
          ‹ Back to the Codex
        </button>
        <div className="grim-mono text-sm text-grim-ink-3 tracking-widest-2">
          codex / npcs / {displayName(npc).toLowerCase()}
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
          <>
            <button className="grim-btn is-ghost" onClick={startEditing}>Edit</button>
            <button className="grim-btn is-blood" onClick={handleDeleteNPC}>Strike</button>
          </>
        )}
      </div>
    </div>
  );
}

export function Portrait({ hasValidImage, npc, setShowFullImage, displayName }: {
  hasValidImage: (src?: string | null | undefined) => boolean;
  npc: NPC;
  setShowFullImage: Dispatch<SetStateAction<boolean>>;
  displayName: (n: NPC) => string;
}) {
  return (
    <div className="relative shrink-0">
      {hasValidImage(npc.image) ? (
        <div
          className="w-70 h-90 relative border border-grim-gold-2 cursor-pointer"
          onClick={() => setShowFullImage(true)}
        >
          <Image
            src={safeImageSrc(npc.image)!}
            alt={displayName(npc) || ""}
            fill
            className="object-cover object-top"
            style={{ filter: npc.status?.toLowerCase() === "deceased" ? "grayscale(0.6)" : "none" }}
          />
          <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 70%, oklch(0.10 0.025 290 / 0.5))" }} />
          <div className="absolute bottom-2.5 left-2.5 right-2.5 py-1 px-2 border border-grim-gold-2 flex justify-between" style={{ background: "oklch(0.10 0.02 290 / 0.75)" }}>
            <span className="grim-mono text-xs tracking-widest-2 text-grim-gold uppercase">portrait · click to enlarge</span>
            <span className="grim-mono text-sm text-grim-ink-3">↗</span>
          </div>
        </div>
      ) : (
        <div className="grim-img-slot is-portrait w-70 h-90 border border-grim-gold-2">
          <div>
            <div className="font-display text-5xl text-grim-ink-4">?</div>
            <div className="mt-2 text-sm tracking-widest-2 uppercase text-grim-ink-4">no likeness on file</div>
          </div>
        </div>
      )}
      <div className="absolute -top-2.5 -left-2.5" style={{ transform: "rotate(-5deg)" }}>
        <div className="grim-seal w-12 h-12 text-2xl">✦</div>
      </div>
    </div>
  );
}

export function NameHeading({ displayName, npc, isNameHidden, dmMode }: {
  displayName: (n: NPC) => string;
  npc: NPC;
  isNameHidden: (n: NPC) => boolean;
  dmMode: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <h1 className="font-display text-8xl text-grim-gold mt-0.5 mx-0 mb-1 tracking-normal" style={{ lineHeight: 0.9, textShadow: "0 0 36px oklch(0.72 0.165 48 / 0.22)" }}>
        {displayName(npc) || "Unknown"}
      </h1>
      {isNameHidden(npc) && dmMode && (
        <span className="grim-chip text-sm shrink-0 bg-grim-name-hidden-bg text-grim-gold-2 border border-grim-gold-2">name hidden from players</span>
      )}
    </div>
  );
}

export function StatusChips({ npc, router, getFactionName }: {
  npc: NPC;
  router: ReturnType<typeof useRouter>;
  getFactionName: (factionId: string) => string;
}) {
  return (
    <div className="flex gap-2 mt-4 flex-wrap">
      <span className={statusChipClass(npc.status)}>{npc.status || "Unknown"}</span>
      {npc.race && <span className="grim-chip">{npc.race}{npc.gender ? ` · ${npc.gender}` : ""}</span>}
      {npc.factions && npc.factions.length > 0 && npc.factions.map((fid) => (
        <button
          key={fid}
          className="grim-chip is-faction cursor-pointer border border-grim-gold-2/45"
          onClick={() => router.push(`/campaign/factions/${fid}`)}
        >
          ⚑ {getFactionName(fid)}
        </button>
      ))}
      {npc.location && <span className="grim-chip is-arcane">last seen · {npc.location}</span>}
    </div>
  );
}

export function StatStrip({ npc }: {
  npc: NPC;
}) {
  return (
    <div className="grid grid-cols-3 mt-5.5 border-t border-b border-grim-line py-3 px-0">
      {[
        ["Race", npc.race || "—"],
        ["Gender", npc.gender || "—"],
        ["Location", npc.location || "—"],
      ].map(([k, v], i) => (
        <div key={k} className={i === 0 ? "pl-0" : "pl-4 border-l border-grim-line"}>
          <div className="grim-label">{k}</div>
          <div className="font-display text-2xl text-grim-gold mt-0.75" style={{ lineHeight: 1.15 }}>{v}</div>
        </div>
      ))}
    </div>
  );
}

export function Background({ npc, isAdmin, autoLinkEntities }: {
  npc: NPC;
  isAdmin: boolean;
  autoLinkEntities: AutoLinkEntity[];
}) {
  return (
    npc.background && (
      <section className="grim-tome">
        <div className="grim-tome-head">
          <h3 className="grim-tome-title">Background</h3>
          <span className="grim-tome-sub">history &amp; origin</span>
        </div>
        <div className="prose dark:prose-invert max-w-none prose-sm text-grim-ink-2 font-body text-xl" style={{ lineHeight: 1.65 }} dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(npc.background || "", isAdmin, autoLinkEntities) }} />
      </section>
    )
  );
}

export function RoleplayingNotes({ isDM, isAdmin, npc, autoLinkEntities }: {
  isDM: boolean;
  isAdmin: boolean;
  npc: NPC;
  autoLinkEntities: AutoLinkEntity[];
}) {
  return (
    (isDM || isAdmin) && npc.roleplaying_notes && (
      <section className="grim-tome border border-grim-arcane/35" style={{ background: "linear-gradient(180deg, oklch(0.16 0.04 285 / 0.4), oklch(0.13 0.03 290 / 0.25))" }}>
        <div className="grim-tome-head border-grim-arcane/25">
          <h3 className="grim-tome-title text-grim-arcane">Roleplaying Notes</h3>
          <span className="grim-tome-sub">dm-facing · hidden from players</span>
        </div>
        <div className="prose dark:prose-invert max-w-none prose-sm text-grim-ink-2 font-body text-xl" style={{ lineHeight: 1.65 }} dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(npc.roleplaying_notes || "", isAdmin, autoLinkEntities) }} />
      </section>
    )
  );
}

export function MasterNotes({ isDM, isAdmin, dmMode, npc }: {
  isDM: boolean;
  isAdmin: boolean;
  dmMode: boolean;
  npc: NPC;
}) {
  return (
    (isDM || isAdmin) && (
      dmMode ? (
        npc.gm_notes ? (
          <section className="grim-tome border border-grim-arcane" style={{ background: "linear-gradient(180deg, oklch(0.18 0.05 285), oklch(0.13 0.04 290))" }}>
            <div className="grim-tome-head border-grim-arcane/30">
              <h3 className="grim-tome-title text-grim-arcane">★ Master&apos;s Marginalia</h3>
              <span className="grim-tome-sub">hidden from the party</span>
            </div>
            <div className="prose dark:prose-invert max-w-none prose-sm text-grim-ink font-body text-lg" style={{ lineHeight: 1.6 }} dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(npc.gm_notes || "", true) }} />
          </section>
        ) : isAdmin ? (
          <section className="grim-tome border border-dashed border-grim-arcane/50 text-center py-5.5 px-5 text-grim-ink-4">
            <div className="font-display text-3xl text-grim-arcane/60">~ no marginalia ~</div>
            <div className="grim-mono text-sm tracking-widest-2 uppercase mt-1">Edit to add DM notes</div>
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

export function PartyNotes({ npc, handleUpdateNPCNotes, userId, isAdmin, linkEntities }: {
  npc: NPC;
  handleUpdateNPCNotes: (updatedNotes: UserNote[]) => Promise<void>;
  userId: string | undefined;
  isAdmin: boolean;
  linkEntities: ({ id: string; name: string; type: "pc"; url: string; } | { id: string; name: string; type: "faction"; url: string; } | { id: string; name: string; type: "deity"; url: string; })[];
}) {
  return (
    <section className="grim-tome">
      <div className="grim-tome-head">
        <h3 className="grim-tome-title">Party Notes</h3>
        <span className="grim-tome-sub">field observations</span>
      </div>
      <UserNotesEditor
        notes={npc.notes || []}
        onChange={handleUpdateNPCNotes}
        currentUser={userId}
        isAdmin={isAdmin}
        linkEntities={linkEntities}
      />
    </section>
  );
}

export function DevotionList({ deities, dmMode }: {
  deities: Deity[];
  dmMode: boolean;
}) {
  return (
    deities.length > 0 && (
      <section className="grim-tome">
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
                  {d.hidden && dmMode && <span className="grim-chip is-blood text-xs py-0 px-1.5">hidden</span>}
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

export function ConnectedSouls({ npc, allNpcs, dmMode, hasValidImage, displayName, isNameHidden }: {
  npc: NPC;
  allNpcs: NPC[];
  dmMode: boolean;
  hasValidImage: (src?: string | null | undefined) => boolean;
  displayName: (n: NPC) => string;
  isNameHidden: (n: NPC) => boolean;
}) {
  return (
    (() => {
      const linkedNpcs = (npc.linked_npcs ?? [])
        .map(lid => allNpcs.find(n => String(n.id) === lid))
        .filter((n): n is NPC => n !== undefined && (!n.hidden || dmMode));
      return linkedNpcs.length > 0 ? (
        <section className="grim-tome">
          <div className="grim-tome-head">
            <h3 className="grim-tome-title">Connected Souls</h3>
            <span className="grim-tome-sub">{linkedNpcs.length} {linkedNpcs.length === 1 ? "connection" : "connections"}</span>
          </div>
          <div className="grim-stack gap-2">
            {linkedNpcs.map(linked => (
              <Link key={linked.id} href={`/campaign/npcs/${linked.id}`} className="no-underline text-inherit block">
                <div className="flex items-center gap-2.5 py-1.5 px-0 border-b border-dashed border-grim-line">
                  {hasValidImage(linked.image) && (
                    <Image src={safeImageSrc(linked.image)!} alt={displayName(linked)} width={28} height={36} className="object-cover object-top border border-grim-gold-2 shrink-0" />
                  )}
                  <div>
                    <div className="flex items-baseline gap-1.5">
                      <div className="font-head text-lg text-grim-gold tracking-wide">{displayName(linked)}</div>
                      {linked.hidden && dmMode && <span className="grim-chip is-blood text-xs py-0 px-1.5">hidden</span>}
                      {isNameHidden(linked) && dmMode && <span className="grim-chip text-xs py-0 px-1.5 bg-grim-name-hidden-bg text-grim-gold-2 border border-grim-gold-2">name hidden</span>}
                    </div>
                    {linked.race && <div className="grim-mono text-sm text-grim-ink-4 tracking-widest">{linked.race}</div>}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null;
    })()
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
