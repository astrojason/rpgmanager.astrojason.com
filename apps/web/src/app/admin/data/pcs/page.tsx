"use client";

import { useQuery } from "@tanstack/react-query";
import AdminPage, { AdminLoading, crudPageProps } from "@/components/admin/AdminPage";
import { AdminList, AdminRow, RowActions, RowMeta, RowTitle } from "@/components/admin/AdminList";
import { EmptyState } from "@/components/admin/AdminPanels";
import { useListArrowNav } from "@/hooks/useListArrowNav";
import { fetchJson } from "@/utils/fetchJson";
import type { Faction, PC } from "@/types/interfaces";
import PcDetail from "./PcDetail";
import PcForm from "./PcForm";
import { usePcCrud } from "./usePcCrud";
import { usePlayers } from "./usePlayers";

function matches(pc: PC, term: string) {
  return [pc.name, pc.nickname, pc.race, pc.class, pc.hometown].some((text) => text?.toLowerCase().includes(term));
}

export default function PCsManagementPage() {
  const crud = usePcCrud();
  const { players, playerLabel } = usePlayers(crud.setError);
  const { data: factions = [], error: factionError } = useQuery<Faction[]>({
    queryKey: ["/api/data/factions"],
    queryFn: () => fetchJson("/api/data/factions"),
  });
  const pcs = crud.items.filter((pc) => matches(pc, crud.searchTerm.toLowerCase()));
  const selected = crud.selected;

  useListArrowNav({ items: pcs, selected, getId: (pc) => pc.id, dataAttr: "data-pc-id", onSelect: crud.handleView });

  if (crud.loading) return <AdminLoading label="Summoning the fellowship…" />;

  return (
    <AdminPage
      {...crudPageProps(crud, factionError?.message ?? "")}
      eyebrow="Behind the Screen · The Fellowship"
      title="Player Characters"
      subtitle="Tend the dossiers of the fellowship — their histories, bonds, and burdens."
      actions={
        <button className="grim-btn is-ember" onClick={() => crud.handleCreate({ id: `pc-${Date.now()}`, name: "", race: "", hometown: "", status: "active", class: "", factions: [] })}>
          + Add Character
        </button>
      }
      list={
        <AdminList search={crud.searchTerm} onSearch={crud.setSearchTerm} placeholder="Search characters…"
          count={`The Fellowship (${pcs.length})`} emptyText="No characters found." isEmpty={pcs.length === 0}>
          {pcs.map((pc) => {
            const isSelected = selected?.id === pc.id;
            return (
              <AdminRow key={pc.id} data-pc-id={pc.id} selected={isSelected} onSelect={() => crud.handleView(pc)}
                actions={<RowActions onEdit={() => crud.handleEdit(pc)} onDelete={() => crud.handleDelete(pc)} />}>
                <RowTitle selected={isSelected}>{pc.name}</RowTitle>
                {pc.nickname && <RowMeta>“{pc.nickname}”</RowMeta>}
                <RowMeta>{pc.race} {pc.class}</RowMeta>
                <RowMeta>{pc.hometown}</RowMeta>
                {pc.player && <div className="grim-mono text-sm text-grim-ember-2 mt-1">◆ {playerLabel(pc)}</div>}
              </AdminRow>
            );
          })}
        </AdminList>
      }
    >
      {crud.isCreating || crud.isEditing ? (
        <PcForm crud={crud} players={players} factions={factions} />
      ) : selected ? (
        <PcDetail pc={selected} factions={factions} playerName={selected.player ? playerLabel(selected) : null}
          onEdit={() => crud.handleEdit(selected)} onDelete={() => crud.handleDelete(selected)} />
      ) : (
        <EmptyState icon="⚔" title="No Character Selected" text="Choose a character from the fellowship to view their dossier, or forge a new one." />
      )}
    </AdminPage>
  );
}
