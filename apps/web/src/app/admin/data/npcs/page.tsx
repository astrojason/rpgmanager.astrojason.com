"use client";

import { useState } from "react";
import ConfirmModal from "@/components/ConfirmModal";
import { useQuery } from "@tanstack/react-query";
import AdminPage, { AdminLoading, crudPageProps } from "@/components/admin/AdminPage";
import { AdminList, AdminRow, RowActions, RowMeta, RowTitle } from "@/components/admin/AdminList";
import { EmptyState } from "@/components/admin/AdminPanels";
import { toLinkEntities } from "@/hooks/useEntityOptions";
import { useListArrowNav } from "@/hooks/useListArrowNav";
import { fetchJson } from "@/utils/fetchJson";
import type { Faction, NPC, PC } from "@/types/interfaces";
import NpcDetail from "./NpcDetail";
import NpcForm from "./NpcForm";
import NpcMergeDialog from "./NpcMergeDialog";
import { useNpcCrud } from "./useNpcCrud";
import { useNpcReview } from "./useNpcReview";

const sortLabel = (n: NPC) => (n.name || (n.aka as string) || n.id || "").toLowerCase();

function useNpcRelations() {
  const factions = useQuery<Faction[]>({ queryKey: ["/api/data/factions"], queryFn: () => fetchJson("/api/data/factions") });
  const pcs = useQuery<PC[]>({ queryKey: ["/api/data/pcs"], queryFn: () => fetchJson("/api/data/pcs") });
  return { factions: factions.data ?? [], pcs: pcs.data ?? [], error: (factions.error ?? pcs.error)?.message ?? "" };
}

export default function NPCsManagementPage() {
  const crud = useNpcCrud();
  const review = useNpcReview(crud);
  const { factions, pcs, error } = useNpcRelations();
  const [merging, setMerging] = useState(false);
  const selected = crud.selected;
  const term = crud.searchTerm.toLowerCase();
  const npcs = crud.items
    .filter((n) => [n.name, n.aka as string | undefined, n.location, n.race].some((text) => text?.toLowerCase().includes(term)))
    .sort((a, b) => sortLabel(a).localeCompare(sortLabel(b)));

  useListArrowNav({ items: npcs, selected, getId: (n) => n.id, dataAttr: "data-npc-id", onSelect: crud.handleView });

  if (crud.loading) return <AdminLoading label="Consulting the codex…" />;

  const linkEntities = toLinkEntities({
    npc: crud.items.map((n) => ({ id: String(n.id), name: n.name || n.aka || String(n.id) })),
    pc: pcs.map((p) => ({ id: String(p.id), name: p.name })),
    faction: factions.map((f) => ({ id: String(f.id), name: f.name })),
  }, ["npc", "pc", "faction"]);

  const merged = (npc: NPC) => {
    crud.setSelected(npc);
    setMerging(false);
    crud.setSuccess("Merged successfully");
    setTimeout(() => crud.setSuccess(""), 2000);
  };

  return (
    <AdminPage
      {...crudPageProps(crud, error)}
      eyebrow="Behind the Screen · Souls"
      title="The Codex of Souls"
      subtitle="Tend the register of NPCs — names, factions, and their fates."
      actions={<HeaderActions review={review} onCreate={() => crud.handleCreate({ id: `npc-${Date.now()}`, name: "", display_name: "", race: "", gender: "", location: "", status: "alive", description: "", pronunciation: "", factions: [], hidden: false, nameHidden: false })} />}
      list={
        <AdminList search={crud.searchTerm} onSearch={crud.setSearchTerm} placeholder="✦ Search souls…"
          count={`${npcs.length} ${npcs.length === 1 ? "soul" : "souls"}`} emptyText="No souls found" isEmpty={npcs.length === 0}>
          {npcs.map((npc) => (
            <NpcRow key={npc.id} npc={npc} selected={selected?.id === npc.id} onSelect={() => crud.handleView(npc)}
              onEdit={() => crud.handleEdit(npc)} onDelete={() => crud.handleDelete(npc)} />
          ))}
        </AdminList>
      }
    >
      {review.active && selected && (
        <ReviewBar review={review} position={crud.items.findIndex((n) => n.id === selected.id) + 1} total={crud.items.length} />
      )}

      {crud.isCreating || crud.isEditing ? (
        <NpcForm crud={crud} factions={factions} linkEntities={linkEntities} />
      ) : selected ? (
        <NpcDetail npc={selected} factions={factions} onEdit={() => crud.handleEdit(selected)} onMerge={() => setMerging(true)} onDelete={() => crud.handleDelete(selected)} />
      ) : (
        <EmptyState icon="☥" title="No soul selected" text="Select a soul from the register to view, or inscribe a new one." />
      )}

      {merging && selected && (
        <NpcMergeDialog keep={selected} npcs={crud.items} factions={factions} onMerged={merged} onError={crud.setError} onClose={() => setMerging(false)} />
      )}
    </AdminPage>
  );
}

type Review = ReturnType<typeof useNpcReview>;

function HeaderActions({ review, onCreate }: { review: Review; onCreate: () => void }) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const reset = () => { review.reset(); setConfirmingReset(false); };

  return (
    <>
      {confirmingReset && (
        <ConfirmModal
          message={`Clear review progress? ${review.doneCount} ${review.doneCount === 1 ? "NPC" : "NPCs"} marked done will be forgotten.`}
          onConfirm={reset}
          onCancel={() => setConfirmingReset(false)}
        />
      )}
      <button onClick={() => review.start(false)} className="grim-btn" title="Go item by item">Review</button>
      {review.hasProgress && (
        <>
          <button onClick={() => review.start(true)} className="grim-btn is-ember" title="Resume where you left off">Resume</button>
          <button onClick={() => setConfirmingReset(true)} className="grim-btn is-blood" title="Clear review progress">Reset</button>
        </>
      )}
      <button className="grim-btn is-ember" onClick={onCreate}>+ Inscribe Soul</button>
    </>
  );
}

function ReviewBar({ review, position, total }: { review: Review; position: number; total: number }) {
  return (
    <div className="flex items-center justify-between mb-3 py-2.5 px-3.5 bg-grim-bg-3 border border-grim-line-2">
      <div className="font-mono text-sm tracking-wider-3 uppercase text-grim-ink-3">
        Reviewing {position} of {total} · Done: {review.doneCount}
      </div>
      <div className="flex gap-2">
        <button onClick={review.markDoneAndNext} className="grim-btn is-ember">✓ Done &amp; Next</button>
        <button onClick={review.skip} className="grim-btn">Skip</button>
        <button onClick={review.exit} className="grim-btn is-ghost">Exit</button>
      </div>
    </div>
  );
}

interface NpcRowProps {
  npc: NPC;
  selected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function NpcRow({ npc, selected, onSelect, onEdit, onDelete }: NpcRowProps) {
  return (
    <AdminRow data-npc-id={npc.id} selected={selected} onSelect={onSelect} actions={<RowActions onEdit={onEdit} onDelete={onDelete} />}>
      <RowTitle selected={selected}>{npc.name || (typeof npc.aka === "string" ? npc.aka : "")}</RowTitle>
      {npc.hidden && <span title="Hidden from players" className="text-sm text-grim-blood-2 font-mono tracking-widest mr-1.5">HIDDEN</span>}
      {npc.nameHidden && <span title="Name hidden from players" className="text-sm text-grim-gold-2 font-mono tracking-widest">NAME?</span>}
      {npc.race && <RowMeta>{npc.race}{npc.status ? ` · ${npc.status}` : ""}</RowMeta>}
    </AdminRow>
  );
}
