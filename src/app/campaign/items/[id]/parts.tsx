"use client";

import ItemFormModal from "@/components/campaign/ItemFormModal";
import { CheckList } from "@/components/campaign/formFields";
import { useRouter } from "next/navigation";
import { Item,NPC,PC,SessionRecap,UserNote } from "@/types/interfaces";
import { renderMarkdownWithLinks } from "@/utils/markdown";
import UserNotesEditor from "@/components/UserNotesEditor";
import Link from "next/link";
import type { Dispatch,SetStateAction } from "react";

export interface EntityItem { id: string; name: string; }

export function categoryChipStyle(category: string): { className: string; style?: React.CSSProperties } {
  const c = (category || "").toLowerCase();
  if (c.includes("magic")) return { className: "bg-grim-arcane-2/18 border border-grim-arcane-2/45 text-grim-arcane" };
  if (c.includes("artifact")) return { className: "bg-grim-ember/14 border border-grim-ember/45 text-grim-ember-2" };
  if (c.includes("journal")) return { className: "bg-grim-moss/14 border border-grim-moss/45 text-grim-moss" };
  return { className: "text-grim-gold", style: { background: "oklch(0.72 0.12 78 / 0.12)", border: "1px solid oklch(0.72 0.12 78 / 0.35)" } };
}

export function EditItemModal({ showEditForm, isAdmin, editingItem, setEditingItem, linkEntities, error, setError, handleSave, setShowEditForm, availableNpcs, availablePcs, locations }: {
  showEditForm: boolean;
  isAdmin: boolean;
  editingItem: Partial<Item>;
  setEditingItem: Dispatch<SetStateAction<Partial<Item>>>;
  linkEntities: ({ id: string; name: string; type: "npc"; url: string; } | { id: string; name: string; type: "pc"; url: string; } | { id: string; name: string; type: "location"; url: string; })[];
  error: string;
  setError: Dispatch<SetStateAction<string>>;
  handleSave: (data: Partial<Item>) => Promise<void>;
  setShowEditForm: Dispatch<SetStateAction<boolean>>;
  availableNpcs: EntityItem[];
  availablePcs: EntityItem[];
  locations: EntityItem[];
}) {
  return (
    showEditForm && isAdmin && (
      <ItemFormModal
        title="Amend the Ledger Entry"
        submitLabel="Save Changes"
        value={editingItem}
        onChange={setEditingItem}
        linkEntities={linkEntities}
        error={error}
        onDismissError={() => setError("")}
        onSubmit={() => handleSave(editingItem)}
        onClose={() => { setShowEditForm(false); setEditingItem({}); setError(""); }}
      >
        <CheckList label="Associated NPCs" options={availableNpcs} selected={editingItem.tagged_npcs} onChange={(tagged_npcs) => setEditingItem({ ...editingItem, tagged_npcs })} />
        <CheckList label="Associated PCs" options={availablePcs} selected={editingItem.tagged_pcs} onChange={(tagged_pcs) => setEditingItem({ ...editingItem, tagged_pcs })} />
        <CheckList label="Associated Locations" options={locations} selected={editingItem.tagged_locations} onChange={(tagged_locations) => setEditingItem({ ...editingItem, tagged_locations })} />
      </ItemFormModal>
    )
  );
}

export function TopBar({ router, item, isDM, isAdmin, dmMode, setDmMode, startEditing, handleDelete }: {
  router: ReturnType<typeof useRouter>;
  item: Item;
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
        <button className="grim-btn is-ghost" onClick={() => router.push("/campaign/items")}>
          ‹ Back to the Armoury
        </button>
        <div className="grim-mono text-sm text-grim-ink-3 tracking-widest-2">
          reliquary / {item.name.toLowerCase()}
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
            <button className="grim-btn is-blood" onClick={handleDelete}>Destroy</button>
          </>
        )}
      </div>
    </div>
  );
}

export function Hero({ item, isAdmin }: {
  item: Item;
  isAdmin: boolean;
}) {
  return (
    <section className="mb-7">
      <div className="grim-page-eyebrow">Ledger Entry — Reliquary</div>
      <h1 className="font-display text-8xl text-grim-gold mt-0.5 mx-0 mb-1.5 tracking-normal" style={{ lineHeight: 0.92, textShadow: "0 0 36px oklch(0.72 0.165 48 / 0.22)" }}>
        {item.name}
      </h1>
      {item.pronunciation && (
        <div className="font-body text-grim-ink-2 text-2xl">
          pronounced <b className="font-head tracking-widest">{item.pronunciation}</b>
        </div>
      )}
      <div className="flex gap-2 mt-3.5 flex-wrap items-center">
        <span className={`grim-chip text-sm ${categoryChipStyle(item.category).className}`} style={categoryChipStyle(item.category).style}>{item.category || "Item"}</span>
        {item.type_tag && (
          <span className="font-body italic text-lg text-grim-ink-3">
            {item.type_tag}
          </span>
        )}
        {item.hidden && isAdmin && (
          <span className="grim-chip is-blood text-sm">hidden from players</span>
        )}
      </div>
    </section>
  );
}

export function AssociatedSouls({ linkedNpcs, isAdmin, isDM }: {
  linkedNpcs: NPC[];
  isAdmin: boolean;
  isDM: boolean;
}) {
  return (
    linkedNpcs.length > 0 && (
      <section className="grim-tome">
        <div className="grim-tome-head">
          <h3 className="grim-tome-title">Associated Souls</h3>
          <span className="grim-tome-sub">{linkedNpcs.length} NPC{linkedNpcs.length !== 1 ? "s" : ""}</span>
        </div>
        <div className="grim-stack gap-2">
          {linkedNpcs.map(n => (
            <Link key={n.id} href={`/campaign/npcs/${n.id}`} className="no-underline text-inherit block">
              <div className="flex items-baseline justify-between gap-2 py-1.5 px-0 border-b border-dashed border-grim-line">
                <span className="flex items-baseline gap-1.5">
                  <span className="font-head text-lg text-grim-ink tracking-wide">{n.name || n.display_name || n.aka || "Unknown"}</span>
                  {n.hidden && (isAdmin || isDM) && <span className="grim-chip is-blood text-xs py-0 px-1.5">hidden</span>}
                  {(n.nameHidden || n.hide_name) && (isAdmin || isDM) && <span className="grim-chip text-xs py-0 px-1.5 bg-grim-name-hidden-bg text-grim-gold-2 border border-grim-gold-2">name hidden</span>}
                </span>
                <span className="grim-mono text-sm text-grim-ink-4 tracking-widest shrink-0">{n.race || "—"}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    )
  );
}

export function CarriedBy({ linkedPcs }: {
  linkedPcs: PC[];
}) {
  return (
    linkedPcs.length > 0 && (
      <section className="grim-tome">
        <div className="grim-tome-head">
          <h3 className="grim-tome-title">Carried By</h3>
          <span className="grim-tome-sub">{linkedPcs.length} PC{linkedPcs.length !== 1 ? "s" : ""}</span>
        </div>
        <div className="grim-stack gap-2">
          {linkedPcs.map(p => (
            <Link key={p.id} href={`/campaign/pcs/${p.id}`} className="no-underline text-inherit block">
              <div className="flex items-baseline justify-between gap-2 py-1.5 px-0 border-b border-dashed border-grim-line">
                <span className="font-head text-lg text-grim-ember-2 tracking-wide">{p.name}</span>
                <span className="grim-mono text-sm text-grim-ink-4 tracking-widest shrink-0">{p.class || "—"}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    )
  );
}

export function AssociatedPlaces({ linkedLocations }: {
  linkedLocations: EntityItem[];
}) {
  return (
    linkedLocations.length > 0 && (
      <section className="grim-tome">
        <div className="grim-tome-head">
          <h3 className="grim-tome-title">Associated Places</h3>
          <span className="grim-tome-sub">{linkedLocations.length} location{linkedLocations.length !== 1 ? "s" : ""}</span>
        </div>
        <div className="grim-stack gap-2">
          {linkedLocations.map(l => (
            <Link key={l.id} href={`/campaign/locations/${l.id}`} className="no-underline text-inherit block">
              <div className="flex items-center gap-2 py-1.5 px-0 border-b border-dashed border-grim-line">
                <span className="font-head text-lg text-grim-arcane tracking-wide">{l.name}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    )
  );
}

export function MasterNotes({ isDM, isAdmin, dmMode, item }: {
  isDM: boolean;
  isAdmin: boolean;
  dmMode: boolean;
  item: Item;
}) {
  return (
    (isDM || isAdmin) && (
      dmMode ? (
        item.gm_notes ? (
          <section className="grim-tome border border-grim-arcane" style={{ background: "linear-gradient(180deg, oklch(0.18 0.05 285), oklch(0.13 0.04 290))" }}>
            <div className="grim-tome-head border-grim-arcane/30">
              <h3 className="grim-tome-title text-grim-arcane">★ Master&apos;s Marginalia</h3>
              <span className="grim-tome-sub">hidden from the party</span>
            </div>
            <div className="prose dark:prose-invert max-w-none prose-sm text-grim-ink font-body text-lg" style={{ lineHeight: 1.6 }} dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(item.gm_notes, true) }} />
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

export function PartyNotes({ item, handleUpdateNotes, userId, isAdmin, linkEntities }: {
  item: Item;
  handleUpdateNotes: (notes: UserNote[]) => Promise<void>;
  userId: string | undefined;
  isAdmin: boolean;
  linkEntities: ({ id: string; name: string; type: "npc"; url: string; } | { id: string; name: string; type: "pc"; url: string; } | { id: string; name: string; type: "location"; url: string; })[];
}) {
  return (
    <section className="grim-tome">
      <div className="grim-tome-head">
        <h3 className="grim-tome-title">Party Notes</h3>
        <span className="grim-tome-sub">field observations</span>
      </div>
      <UserNotesEditor
        notes={item.notes || []}
        onChange={handleUpdateNotes}
        currentUser={userId}
        isAdmin={isAdmin}
        linkEntities={linkEntities}
      />
    </section>
  );
}

export function Appearances({ linkedRecaps }: {
  linkedRecaps: SessionRecap[];
}) {
  return (
    linkedRecaps.length > 0 && (
      <section className="grim-tome">
        <div className="grim-tome-head">
          <h3 className="grim-tome-title">Session Appearances</h3>
          <span className="grim-tome-sub">{linkedRecaps.length} recap{linkedRecaps.length !== 1 ? "s" : ""}</span>
        </div>
        <div className="grim-stack gap-2">
          {[...linkedRecaps].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(r => (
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
