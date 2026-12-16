"use client";

import AdminPage, { AdminLoading, crudPageProps } from "@/components/admin/AdminPage";
import { AdminList, AdminRow, RowActions, RowMeta, RowTitle } from "@/components/admin/AdminList";
import { EmptyState } from "@/components/admin/AdminPanels";
import { useEntityOptions } from "@/hooks/useEntityOptions";
import ItemDetail from "./ItemDetail";
import ItemForm from "./ItemForm";
import { useItemCrud } from "./useItemCrud";

export default function ItemsManagementPage() {
  const crud = useItemCrud();
  const { options, error } = useEntityOptions(["npc", "pc", "location"]);
  const term = crud.searchTerm.toLowerCase();
  const items = crud.items
    .filter((it) => [it.name, it.category, it.type_tag].some((text) => (text ?? "").toLowerCase().includes(term)))
    .sort((a, b) => a.name.localeCompare(b.name));

  if (crud.loading) return <AdminLoading label="Consulting the armoury…" />;

  return (
    <AdminPage
      {...crudPageProps(crud, error)}
      eyebrow="Behind the Screen · Relics"
      title="The Armoury & Reliquary"
      subtitle="Catalogue weapons, armour, artefacts, and journals."
      actions={
        <button className="grim-btn is-ember" onClick={() => crud.handleCreate({ name: "", category: "Magic Item", pronunciation: "", type_tag: "", description: "", properties: "", gm_notes: "", image: "", hidden: false, notes: [], tagged_npcs: [], tagged_pcs: [], tagged_locations: [] })}>
          + Catalogue New
        </button>
      }
      list={
        <AdminList search={crud.searchTerm} onSearch={crud.setSearchTerm} placeholder="✦ Search relics…"
          count={`${items.length} ${items.length === 1 ? "relic" : "relics"}`} emptyText="No relics found" isEmpty={items.length === 0}>
          {items.map((item) => {
            const selected = crud.selected?.id === item.id;
            return (
              <AdminRow key={item.id} selected={selected} onSelect={() => crud.handleView(item)}
                actions={<RowActions onEdit={() => crud.handleEdit(item)} onDelete={() => crud.handleDelete(item)} />}>
                <RowTitle selected={selected}>{item.name}</RowTitle>
                {item.hidden && <span className="text-sm text-grim-blood-2 font-mono tracking-widest">HIDDEN</span>}
                {item.category && <RowMeta>{item.category}{item.type_tag ? ` · ${item.type_tag}` : ""}</RowMeta>}
              </AdminRow>
            );
          })}
        </AdminList>
      }
    >
      {crud.isCreating || crud.isEditing ? (
        <ItemForm crud={crud} options={options} />
      ) : crud.selected ? (
        <ItemDetail item={crud.selected} options={options} onEdit={() => crud.handleEdit(crud.selected!)} onDelete={() => crud.handleDelete(crud.selected!)} />
      ) : (
        <EmptyState icon="⚔" title="No relic selected" text="Select a relic from the register, or catalogue a new one." />
      )}
    </AdminPage>
  );
}
