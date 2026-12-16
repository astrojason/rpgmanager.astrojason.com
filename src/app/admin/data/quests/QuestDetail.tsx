"use client";

import ReactMarkdown from "react-markdown";
import { DetailPanel } from "@/components/admin/AdminPanels";
import TaggedChips from "@/components/admin/TaggedChips";
import AuthorDisplay from "@/components/AuthorDisplay";
import type { EntityOptions } from "@/hooks/useEntityOptions";
import { formatNoteTimestamp, isLegacyNote, normalizeQuestNotes } from "@/utils/questUtils";
import { isQuestEnded } from "@/utils/questStatus";
import type { Quest, UserNote } from "@/types/interfaces";
import { questStatusChip } from "./useQuestCrud";

function Note({ note, index }: { note: UserNote; index: number }) {
  return (
    <div className="py-2.5 px-3.5 bg-grim-bg-overlay/70 border border-grim-line">
      <span className="grim-mono text-xs text-grim-ink-4 tracking-wider-3 uppercase">Note #{index + 1}</span>
      <div className="text-lg text-grim-ink font-body mt-1.5 leading-relaxed">
        <ReactMarkdown>{note.content}</ReactMarkdown>
      </div>
      {!isLegacyNote(note) && (
        <div className="flex justify-between items-center mt-2 pt-2 border-t border-grim-line">
          <span className="grim-mono text-xs text-grim-ink-4 tracking-wider-2">{formatNoteTimestamp(note)}</span>
          <AuthorDisplay uid={note.author} />
        </div>
      )}
    </div>
  );
}

interface QuestDetailProps {
  quest: Quest;
  options: EntityOptions;
  onEdit: () => void;
  onDelete: () => void;
}

export default function QuestDetail({ quest, options, onEdit, onDelete }: QuestDetailProps) {
  const status = quest.status || "active";
  const notes = quest.notes?.length ? normalizeQuestNotes(quest) : [];
  return (
    <DetailPanel
      title={<span className={isQuestEnded(quest.status) ? "line-through opacity-70" : ""}>{quest.name}</span>}
      meta={<span className={questStatusChip(status)}>{status}</span>}
      onEdit={onEdit}
      onDelete={onDelete}
    >
      <TaggedChips
        label="Tagged Souls, Places, Banners & Divinities"
        tagged={{ npc: quest.tagged_npcs, location: quest.tagged_locations, faction: quest.tagged_factions, deity: quest.tagged_deities }}
        options={options}
      />
      {notes.length > 0 ? (
        <div>
          <div className="grim-label mb-2.5">Marginalia</div>
          <div className="flex flex-col gap-2">
            {notes.map((note, index) => <Note key={note.id} note={note} index={index} />)}
          </div>
        </div>
      ) : (
        <p className="grim-flavor text-grim-ink-4 text-xl">No notes have been inscribed for this errand.</p>
      )}
    </DetailPanel>
  );
}
