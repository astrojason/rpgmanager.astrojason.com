"use client";

import AdminPage, { AdminLoading, crudPageProps } from "@/components/admin/AdminPage";
import { AdminList, AdminRow, RowActions, RowMeta, RowTitle } from "@/components/admin/AdminList";
import { EmptyState } from "@/components/admin/AdminPanels";
import { toLinkEntities, useEntityOptions } from "@/hooks/useEntityOptions";
import { useListArrowNav } from "@/hooks/useListArrowNav";
import { normalizeQuestNotes } from "@/utils/questUtils";
import type { Quest } from "@/types/interfaces";
import QuestDetail from "./QuestDetail";
import QuestForm from "./QuestForm";
import { questStatusChip, useQuestCrud } from "./useQuestCrud";

function matches(quest: Quest, term: string) {
  const notes = normalizeQuestNotes(quest).map((note) => note.content).join(" ");
  return [quest.name, notes, quest.status].some((text) => text?.toLowerCase().includes(term));
}

export default function QuestsManagementPage() {
  const crud = useQuestCrud();
  const { options, error } = useEntityOptions(["npc", "pc", "location", "faction", "deity"]);
  const quests = crud.items.filter((quest) => matches(quest, crud.searchTerm.toLowerCase()));

  useListArrowNav({ items: quests, selected: crud.selected, getId: (q) => q.id, dataAttr: "data-quest-id", onSelect: crud.handleView });

  if (crud.loading) return <AdminLoading label="Consulting the ledger…" />;

  const linkEntities = toLinkEntities(options, ["npc", "pc", "location", "faction", "deity"]);

  return (
    <AdminPage
      {...crudPageProps(crud, error)}
      eyebrow="Behind the Screen · Errands"
      title="The Ledger of Errands"
      subtitle="Manage the campaign's threads — active, completed, closed, and undiscovered."
      actions={
        <button className="grim-btn is-ember" onClick={() => crud.handleCreate({ id: `quest-${Date.now()}`, name: "", notes: [], status: "active" })}>
          + New Errand
        </button>
      }
      list={
        <AdminList search={crud.searchTerm} onSearch={crud.setSearchTerm} placeholder="Search errands…"
          count={`${quests.length} errand${quests.length !== 1 ? "s" : ""}`} emptyText="No errands found" isEmpty={quests.length === 0}>
          {quests.map((quest) => {
            const selected = crud.selected?.id === quest.id;
            const noteCount = normalizeQuestNotes(quest).length;
            return (
              <AdminRow key={quest.id} data-quest-id={quest.id} selected={selected} onSelect={() => crud.handleView(quest)}
                actions={<RowActions onEdit={() => crud.handleEdit(quest)} onDelete={() => crud.handleDelete(quest)} />}>
                <RowTitle selected={selected}>{quest.name}</RowTitle>
                <span className={`${questStatusChip(quest.status || "active")} text-sm py-px px-2`}>{quest.status || "active"}</span>
                <RowMeta>{noteCount} note{noteCount !== 1 ? "s" : ""}</RowMeta>
              </AdminRow>
            );
          })}
        </AdminList>
      }
    >
      {crud.isCreating || crud.isEditing ? (
        <QuestForm crud={crud} options={options} linkEntities={linkEntities} />
      ) : crud.selected ? (
        <QuestDetail quest={crud.selected} options={options} onEdit={() => crud.handleEdit(crud.selected!)} onDelete={() => crud.handleDelete(crud.selected!)} />
      ) : (
        <EmptyState icon="✦" title="No errand selected" text="Choose an errand from the ledger to view its threads, or inscribe a new one." />
      )}
    </AdminPage>
  );
}
