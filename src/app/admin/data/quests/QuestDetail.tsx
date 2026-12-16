"use client";

import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { DetailPanel } from "@/components/admin/AdminPanels";
import AuthorDisplay from "@/components/AuthorDisplay";
import type { EntityOption, EntityOptions } from "@/hooks/useEntityOptions";
import { formatNoteTimestamp, isLegacyNote, normalizeQuestNotes } from "@/utils/questUtils";
import { isQuestEnded } from "@/utils/questStatus";
import type { Quest, UserNote } from "@/types/interfaces";
import { questStatusChip } from "./useQuestCrud";

interface TagGroup {
  ids: string[] | undefined;
  options: EntityOption[];
  href: (id: string) => string;
  className: string;
  prefix?: string;
}

function tagGroups(quest: Quest, options: EntityOptions): TagGroup[] {
  return [
    { ids: quest.tagged_npcs, options: options.npc, href: (id) => `/admin/data/npcs?selected=${id}`, className: "is-ember" },
    { ids: quest.tagged_locations, options: options.location, href: () => "/admin/data/locations", className: "is-arcane" },
    { ids: quest.tagged_factions, options: options.faction, href: () => "/admin/data/factions", className: "bg-grim-arcane-bg border border-grim-arcane-border text-grim-arcane", prefix: "⚑ " },
    { ids: quest.tagged_deities, options: options.deity, href: () => "/admin/data/deities", className: "bg-grim-gold-bg border border-grim-gold-border text-grim-gold", prefix: "✦ " },
  ];
}

function TaggedEntities({ quest, options }: { quest: Quest; options: EntityOptions }) {
  const groups = tagGroups(quest, options);
  if (!groups.some((group) => group.ids?.length)) return null;
  return (
    <div className="mb-4">
      <div className="grim-label mb-2">Tagged Souls, Places, Banners &amp; Divinities</div>
      <div className="flex flex-wrap gap-1.5">
        {groups.flatMap((group) => (group.ids ?? []).map((id) => {
          const entity = group.options.find((option) => option.id === id);
          return entity ? (
            <Link key={`${group.className}-${id}`} href={group.href(id)} className={`grim-chip text-sm no-underline ${group.className}`}>
              {group.prefix}{entity.name}
            </Link>
          ) : null;
        }))}
      </div>
    </div>
  );
}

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
      <TaggedEntities quest={quest} options={options} />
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
