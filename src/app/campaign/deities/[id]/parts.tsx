"use client";

import DeityFormModal from "@/components/campaign/DeityFormModal";
import { CheckList,ModalInput,ModalMarkdown } from "@/components/campaign/formFields";
import { useRouter } from "next/navigation";
import { Deity,NPC,PC,UserNote,SessionRecap,Quest } from "@/types/interfaces";
import { renderMarkdownWithLinks } from "@/utils/markdown";
import UserNotesEditor from "@/components/UserNotesEditor";
import Link from "next/link";
import type { Dispatch,SetStateAction } from "react";

export function alignmentChipClass(alignment?: string): string {
  const a = (alignment || "").toLowerCase();
  if (a.includes("good")) return "grim-chip is-alive";
  if (a.includes("evil")) return "grim-chip is-deceased";
  return "grim-chip is-unknown";
}

export function EditDeityModal({ showEditForm, isAdmin, editingDeity, setEditingDeity, linkEntities, error, setError, handleSave, setShowEditForm, npcs, pcs }: {
  showEditForm: boolean;
  isAdmin: boolean;
  editingDeity: Partial<Deity>;
  setEditingDeity: Dispatch<SetStateAction<Partial<Deity>>>;
  linkEntities: ({ id: string; name: string; type: "npc"; url: string; } | { id: string; name: string; type: "pc"; url: string; } | { id: string; name: string; type: "quest"; url: string; })[];
  error: string | null;
  setError: Dispatch<SetStateAction<string | null>>;
  handleSave: (data: Partial<Deity>) => Promise<void>;
  setShowEditForm: Dispatch<SetStateAction<boolean>>;
  npcs: NPC[];
  pcs: PC[];
}) {
  return (
    showEditForm && isAdmin && (
      <DeityFormModal
        title="Amend the Compendium Entry"
        submitLabel="Save Changes"
        value={editingDeity}
        onChange={setEditingDeity}
        linkEntities={linkEntities}
        error={error}
        onDismissError={() => setError(null)}
        onSubmit={() => handleSave(editingDeity)}
        onClose={() => { setShowEditForm(false); setEditingDeity({}); setError(null); }}
      >
        <ModalInput label="Symbol" value={editingDeity.symbol} onChange={(symbol) => setEditingDeity({ ...editingDeity, symbol })} />
        <ModalMarkdown label="Church" value={editingDeity.church} onChange={(church) => setEditingDeity({ ...editingDeity, church })} rows={3} linkEntities={linkEntities} />
        <ModalMarkdown label="Garments" value={editingDeity.garments} onChange={(garments) => setEditingDeity({ ...editingDeity, garments })} rows={3} linkEntities={linkEntities} />
        <ModalMarkdown label="Tenets" value={editingDeity.tenets} onChange={(tenets) => setEditingDeity({ ...editingDeity, tenets })} rows={4} linkEntities={linkEntities} />
        <ModalMarkdown label="Lore" value={editingDeity.lore} onChange={(lore) => setEditingDeity({ ...editingDeity, lore })} rows={5} linkEntities={linkEntities} />
        <CheckList
          label="Notable Followers — NPCs"
          options={npcs.filter(n => !n.hidden).map(n => ({ id: String(n.id), name: n.name || n.aka || String(n.id) }))}
          selected={editingDeity.follower_npcs}
          onChange={(follower_npcs) => setEditingDeity({ ...editingDeity, follower_npcs })}
        />
        <CheckList
          label="Notable Followers — PCs"
          options={pcs.map(p => ({ id: String(p.id), name: p.name }))}
          selected={editingDeity.follower_pcs}
          onChange={(follower_pcs) => setEditingDeity({ ...editingDeity, follower_pcs })}
        />
      </DeityFormModal>
    )
  );
}

export function TopBar({ router, deity, isDM, isAdmin, dmMode, setDmMode, startEditing, handleDelete }: {
  router: ReturnType<typeof useRouter>;
  deity: Deity;
  isDM: boolean;
  isAdmin: boolean;
  dmMode: boolean;
  setDmMode: Dispatch<SetStateAction<boolean>>;
  startEditing: () => void;
  handleDelete: () => void;
}) {
  return (
    <div className="flex items-center justify-between mb-7">
      <div className="grim-row gap-4.5">
        <button className="grim-btn is-ghost" onClick={() => router.push("/campaign/deities")}>
          ‹ Back to the Pantheon
        </button>
        <div className="grim-mono text-sm text-grim-ink-3 tracking-widest-2">
          pantheon / {deity.name.toLowerCase()}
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
            <button className="grim-btn is-blood" onClick={handleDelete}>Strike</button>
          </>
        )}
      </div>
    </div>
  );
}

export function NameHeading({ deity, isAdmin }: {
  deity: Deity;
  isAdmin: boolean;
}) {
  return (
    <div>
      <div className="grim-page-eyebrow">Compendium Entry — The Pantheon</div>
      <h1 className="font-display text-8xl text-grim-gold mt-0.5 mx-0 mb-1 tracking-normal" style={{ lineHeight: 0.9, textShadow: "0 0 36px oklch(0.72 0.165 48 / 0.22)" }}>
        {deity.name}
      </h1>
      {deity.pronunciation && (
        <div className="font-body text-grim-ink-2 text-2xl mt-1.5">
          pronounced <b className="font-head tracking-widest">{deity.pronunciation}</b>
        </div>
      )}
      <div className="flex gap-2 mt-3.5 flex-wrap">
        {deity.domain && <span className="grim-chip">{deity.domain}</span>}
        {deity.alignment && <span className={alignmentChipClass(deity.alignment)}>{deity.alignment}</span>}
        {deity.status && <span className="grim-chip is-unknown">{deity.status}</span>}
        {deity.hidden && isAdmin && <span className="grim-chip is-blood">hidden from players</span>}
      </div>
    </div>
  );
}

export function StatStrip({ deity }: {
  deity: Deity;
}) {
  return (
    <div className={`grid ${deity.symbol ? "grid-cols-4" : "grid-cols-3"} mt-5.5 border-t border-b border-grim-line py-3 px-0`}>
      {[
        ["Domain", deity.domain || "—"],
        ["Alignment", deity.alignment || "—"],
        ["Status", deity.status || "—"],
        ...(deity.symbol ? [["Symbol", deity.symbol]] : []),
      ].map(([k, v], i) => (
        <div key={k} className={i === 0 ? "pl-0" : "pl-4 border-l border-grim-line"}>
          <div className="grim-label">{k}</div>
          <div className="font-display text-xl text-grim-gold mt-0.75" style={{ lineHeight: 1.2 }}>{v}</div>
        </div>
      ))}
    </div>
  );
}

export function Followers({ npcs, deity, pcs }: {
  npcs: NPC[];
  deity: Deity;
  pcs: PC[];
}) {
  return (
    (() => {
      const followerNpcs = npcs.filter(n => (deity.follower_npcs ?? []).includes(String(n.id)));
      const followerPcs = pcs.filter(p => (deity.follower_pcs ?? []).includes(String(p.id)));
      if (followerNpcs.length === 0 && followerPcs.length === 0) return null;
      return (
        <section className="grim-tome">
          <div className="grim-tome-head">
            <h3 className="grim-tome-title">Notable Followers</h3>
            <span className="grim-tome-sub">{followerNpcs.length + followerPcs.length} disciple{followerNpcs.length + followerPcs.length !== 1 ? "s" : ""}</span>
          </div>
          <div className="grim-stack gap-2">
            {followerNpcs.map(n => (
              <Link key={n.id} href={`/campaign/npcs/${n.id}`} className="no-underline text-inherit block">
                <div className="flex items-baseline justify-between gap-2 py-1.5 px-0 border-b border-dashed border-grim-line">
                  <span className="font-head text-lg text-grim-ink tracking-wide">{n.name || n.aka || "Unknown"}</span>
                  <span className="grim-mono text-sm text-grim-ink-4 tracking-widest shrink-0">{n.race || "NPC"}</span>
                </div>
              </Link>
            ))}
            {followerPcs.map(p => (
              <Link key={p.id} href={`/campaign/pcs/${p.id}`} className="no-underline text-inherit block">
                <div className="flex items-baseline justify-between gap-2 py-1.5 px-0 border-b border-dashed border-grim-line">
                  <span className="font-head text-lg text-grim-ember-2 tracking-wide">{p.name}</span>
                  <span className="grim-mono text-sm text-grim-ink-4 tracking-widest shrink-0">{p.class || "PC"}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      );
    })()
  );
}

export function Appearances({ linkedRecaps, linkedQuests, deity }: {
  linkedRecaps: SessionRecap[];
  linkedQuests: Quest[];
  deity: Deity;
}) {
  return (
    linkedRecaps.length === 0 && linkedQuests.length === 0 && !deity.lore && !deity.tenets && (deity.follower_npcs ?? []).length === 0 && (deity.follower_pcs ?? []).length === 0 ? (
      <section className="grim-tome border border-dashed border-grim-line-2 text-center py-7 px-6 text-grim-ink-4">
        <div className="font-display text-4xl text-grim-ink-3">~ unrecorded ~</div>
        <div className="grim-mono text-sm tracking-widest-2 uppercase mt-1">No record yet in the codex</div>
      </section>
    ) : (linkedRecaps.length > 0 || linkedQuests.length > 0) ? (
      <>
        {linkedRecaps.length > 0 && (
          <section className="grim-tome">
            <div className="grim-tome-head">
              <h3 className="grim-tome-title">Session Appearances</h3>
              <span className="grim-tome-sub">{linkedRecaps.length} recap{linkedRecaps.length !== 1 ? "s" : ""}</span>
            </div>
            <div className="grim-stack gap-2">
              {linkedRecaps.map(r => (
                <Link key={r.id ?? r.date} href={`/campaign/recaps/${r.id ?? r.date}`} className="no-underline text-inherit block">
                  <div className="flex items-baseline justify-between gap-2 py-1.5 px-0 border-b border-dashed border-grim-line">
                    <span className="font-head text-lg text-grim-ink tracking-wide">{r.title}</span>
                    <span className="grim-mono text-sm text-grim-ink-4 tracking-widest shrink-0">{r.date}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
        {linkedQuests.length > 0 && (
          <section className="grim-tome">
            <div className="grim-tome-head">
              <h3 className="grim-tome-title">Related Quests</h3>
              <span className="grim-tome-sub">{linkedQuests.length} quest{linkedQuests.length !== 1 ? "s" : ""}</span>
            </div>
            <div className="grim-stack gap-2">
              {linkedQuests.map(q => (
                <Link key={q.id} href={`/campaign/quests/${q.id}`} className="no-underline text-inherit block">
                  <div className="flex items-baseline justify-between gap-2 py-1.5 px-0 border-b border-dashed border-grim-line">
                    <span className="font-head text-lg text-grim-ink tracking-wide">{q.name}</span>
                    <span className="grim-chip text-xs">{q.status}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </>
    ) : null
  );
}

export function MasterNotes({ isDM, isAdmin, dmMode, deity }: {
  isDM: boolean;
  isAdmin: boolean;
  dmMode: boolean;
  deity: Deity;
}) {
  return (
    (isDM || isAdmin) && (
      dmMode ? (
        deity.gm_notes ? (
          <section className="grim-tome border border-grim-arcane" style={{ background: "linear-gradient(180deg, oklch(0.18 0.05 285), oklch(0.13 0.04 290))" }}>
            <div className="grim-tome-head border-grim-arcane/30">
              <h3 className="grim-tome-title text-grim-arcane">★ Master&apos;s Compendium</h3>
              <span className="grim-tome-sub">hidden from the party</span>
            </div>
            <div className="prose dark:prose-invert max-w-none prose-sm text-grim-ink font-body text-lg" style={{ lineHeight: 1.6 }} dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(deity.gm_notes, true) }} />
          </section>
        ) : isAdmin ? (
          <section className="grim-tome border border-dashed border-grim-arcane/50 text-center py-5.5 px-5 text-grim-ink-4">
            <div className="font-display text-3xl text-grim-arcane/60">~ no compendium notes ~</div>
            <div className="grim-mono text-sm tracking-widest-2 uppercase mt-1">Edit to add DM notes</div>
          </section>
        ) : null
      ) : (
        <section className="grim-tome border border-dashed border-grim-line-2 text-center py-5.5 px-5 text-grim-ink-4">
          <div className="font-display text-3xl text-grim-ink-3">~ sealed ~</div>
          <div className="grim-mono text-sm tracking-widest-2 uppercase mt-1">Master&apos;s compendium hidden</div>
        </section>
      )
    )
  );
}

export function PartyNotes({ deity, handleUpdateNotes, userId, isAdmin, linkEntities }: {
  deity: Deity;
  handleUpdateNotes: (notes: UserNote[]) => Promise<void>;
  userId: string | undefined;
  isAdmin: boolean;
  linkEntities: ({ id: string; name: string; type: "npc"; url: string; } | { id: string; name: string; type: "pc"; url: string; } | { id: string; name: string; type: "quest"; url: string; })[];
}) {
  return (
    <section className="grim-tome">
      <div className="grim-tome-head">
        <h3 className="grim-tome-title">Party Notes</h3>
        <span className="grim-tome-sub">field observations</span>
      </div>
      <UserNotesEditor
        notes={deity.notes || []}
        onChange={handleUpdateNotes}
        currentUser={userId}
        isAdmin={isAdmin}
        linkEntities={linkEntities}
      />
    </section>
  );
}
