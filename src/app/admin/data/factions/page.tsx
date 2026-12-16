"use client";

import AdminPage, { AdminLoading, crudPageProps } from "@/components/admin/AdminPage";
import { AdminList, AdminRow, RowActions, RowMeta, RowTitle } from "@/components/admin/AdminList";
import { EmptyState } from "@/components/admin/AdminPanels";
import { useListArrowNav } from "@/hooks/useListArrowNav";
import FactionDetail from "./FactionDetail";
import FactionForm from "./FactionForm";
import { useFactionCrud } from "./useFactionCrud";

export default function FactionsManagementPage() {
  const crud = useFactionCrud();
  const term = crud.searchTerm.toLowerCase();
  const factions = crud.items.filter((f) =>
    [f.name, f.type, f.location, f.status].some((text) => text?.toLowerCase().includes(term)));

  useListArrowNav({ items: factions, selected: crud.selected, getId: (f) => f.id, dataAttr: "data-faction-id", onSelect: crud.handleView });

  if (crud.loading) return <AdminLoading label="Consulting the codex…" />;

  return (
    <AdminPage
      {...crudPageProps(crud)}
      eyebrow="Behind the Screen · Banners"
      title="Factions"
      subtitle="Guilds, cabals, and banners — the powers that shape the world."
      actions={
        <button className="grim-btn is-ember" onClick={() => crud.handleCreate({ name: "", type: "", location: "", status: "active", description: "", goals: "", pronunciation: "", hidden: false })}>
          + Raise Banner
        </button>
      }
      list={
        <AdminList search={crud.searchTerm} onSearch={crud.setSearchTerm} placeholder="Search banners…"
          count={`Factions (${factions.length})`} emptyText="No banners found" isEmpty={factions.length === 0}>
          {factions.map((faction) => {
            const selected = crud.selected?.id === faction.id;
            return (
              <AdminRow key={faction.id} data-faction-id={faction.id} selected={selected} onSelect={() => crud.handleView(faction)}
                actions={<RowActions onEdit={() => crud.handleEdit(faction)} onDelete={() => crud.handleDelete(faction)} />}>
                <RowTitle selected={selected}>{faction.name}</RowTitle>
                <RowMeta>{faction.type}{faction.location ? ` · ${faction.location}` : ""}</RowMeta>
                <RowMeta>{faction.status}</RowMeta>
                {faction.hidden && <span className="grim-chip is-dead text-xs mt-1">hidden</span>}
              </AdminRow>
            );
          })}
        </AdminList>
      }
    >
      {crud.isCreating || crud.isEditing ? (
        <FactionForm crud={crud} />
      ) : crud.selected ? (
        <FactionDetail faction={crud.selected} onEdit={() => crud.handleEdit(crud.selected!)} onDelete={() => crud.handleDelete(crud.selected!)} />
      ) : (
        <EmptyState icon="⚑" title="No banner selected" text="Select a faction from the list to view, or raise a new one." />
      )}
    </AdminPage>
  );
}
