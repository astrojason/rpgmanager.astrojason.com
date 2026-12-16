"use client";

import Image from "next/image";
import AdminPage, { AdminLoading, crudPageProps } from "@/components/admin/AdminPage";
import { AdminList, AdminRow, RowActions, RowMeta, RowTitle } from "@/components/admin/AdminList";
import { DetailPanel, EmptyState } from "@/components/admin/AdminPanels";
import { toLinkEntities, useEntityOptions } from "@/hooks/useEntityOptions";
import { safeImageSrc } from "@/utils/sanitize";
import type { Deity } from "@/types/interfaces";
import DeityForm from "./DeityForm";
import { useDeityCrud } from "./useDeityCrud";

export default function DeitiesManagementPage() {
  const crud = useDeityCrud();
  const { options, error } = useEntityOptions(["npc", "pc"], { hideHiddenNpcs: true });
  const term = crud.searchTerm.toLowerCase();
  const deities = crud.items.filter((d) => [d.name, d.domain].some((text) => (text || "").toLowerCase().includes(term)));

  if (crud.loading) return <AdminLoading label="Consulting the divine compendium…" />;

  const linkEntities = toLinkEntities(
    { ...options, deity: crud.items.map((d) => ({ id: String(d.id), name: d.name })) },
    ["npc", "pc", "deity"],
  );

  return (
    <AdminPage
      {...crudPageProps(crud, error)}
      eyebrow="Behind the Screen · Pantheon"
      title="The Divine Compendium"
      subtitle="Manage the gods, ancient powers, and divine forces of the campaign."
      actions={
        <button className="grim-btn is-ember" onClick={() => crud.handleCreate({ name: "", domain: "", alignment: "", status: "active", description: "", hidden: false, notes: [] })}>
          + New Deity
        </button>
      }
      list={
        <AdminList search={crud.searchTerm} onSearch={crud.setSearchTerm} placeholder="Search deities…"
          count={`${deities.length} ${deities.length === 1 ? "deity" : "deities"}`} emptyText="No deities found" isEmpty={deities.length === 0}>
          {deities.map((d) => {
            const selected = crud.selected?.id === d.id;
            return (
              <AdminRow key={d.id} selected={selected} onSelect={() => crud.handleView(d)}
                actions={<RowActions onEdit={() => crud.handleEdit(d)} onDelete={() => crud.handleDelete(d)} />}>
                <RowTitle selected={selected}>{d.name}</RowTitle>
                {d.domain && <RowMeta>{d.domain}</RowMeta>}
                {d.hidden && <span className="grim-chip is-dead text-xs mt-1">hidden</span>}
              </AdminRow>
            );
          })}
        </AdminList>
      }
    >
      {crud.isCreating || crud.isEditing ? (
        <DeityForm crud={crud} options={options} linkEntities={linkEntities} />
      ) : crud.selected ? (
        <DeityDetail deity={crud.selected} onEdit={() => crud.handleEdit(crud.selected!)} onDelete={() => crud.handleDelete(crud.selected!)} />
      ) : (
        <EmptyState icon="✦" title="No deity selected" text="Choose a deity from the list, or create a new one." />
      )}
    </AdminPage>
  );
}

function DeityDetail({ deity, onEdit, onDelete }: { deity: Deity; onEdit: () => void; onDelete: () => void }) {
  const image = safeImageSrc(deity.image);
  const chips = [deity.domain, deity.status].filter(Boolean);
  return (
    <DetailPanel
      title={deity.name}
      meta={
        <>
          {image && (
            <span className="w-15 h-15 rounded-full overflow-hidden border border-grim-line shrink-0 relative inline-block">
              <Image src={image} alt={deity.name} fill className="object-cover" />
            </span>
          )}
          {deity.pronunciation && <span className="font-body text-lg text-grim-ink-4 italic">{deity.pronunciation}</span>}
          {chips.map((chip) => <span key={chip} className="grim-chip">{chip}</span>)}
          {deity.alignment && <span className="grim-chip is-unknown">{deity.alignment}</span>}
          {deity.hidden && <span className="grim-chip is-dead">hidden</span>}
        </>
      }
      onEdit={onEdit}
      onDelete={onDelete}
    >
      {deity.description && <div className="mb-4 text-lg text-grim-ink-2 leading-relaxed">{deity.description}</div>}
      {deity.gm_notes && (
        <div className="py-3 px-3.5 border border-grim-arcane mb-4" style={{ background: "oklch(0.20 0.06 285 / 0.5)" }}>
          <div className="grim-label mb-1.5 text-grim-arcane">GM Notes</div>
          <div className="text-lg text-grim-ink-2 leading-relaxed">{deity.gm_notes}</div>
        </div>
      )}
    </DetailPanel>
  );
}
