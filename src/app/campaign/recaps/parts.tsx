"use client";

import { User } from "firebase/auth";
import UserNotesEditor from "@/components/UserNotesEditor";
import { type Recap } from "@/components/campaign/recapEntities";
import { RecapTaggedChips,RecapTagPicker } from "@/components/campaign/RecapTags";
import { UserNote } from "@/types/interfaces";
import { renderMarkdownWithLinks } from "@/utils/markdown";
import MarkdownEditor from "@/components/MarkdownEditor";
import type { Dispatch,RefObject,SetStateAction } from "react";

export function SearchAndSort({ search, setSearch, setSortOrder, sortOrder, user, setShowAddForm, showAddForm }: {
  search: string;
  setSearch: Dispatch<SetStateAction<string>>;
  setSortOrder: Dispatch<SetStateAction<"desc" | "asc">>;
  sortOrder: "desc" | "asc";
  user: User | null;
  setShowAddForm: Dispatch<SetStateAction<boolean>>;
  showAddForm: boolean;
}) {
  return (
    <section className="flex gap-3 mb-5.5">
      <div className="relative flex-1">
        <input
          placeholder="Search the chronicle…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-grim-bg-3 border border-grim-line-2 text-grim-ink font-body text-xl pt-3 pr-4 pb-3 pl-10.5 outline-none"
        />
        <span
          className="absolute left-3.5 text-grim-gold-2 text-2xl pointer-events-none"
          style={{ top: "50%", transform: "translateY(-50%)" }}
        >✦</span>
      </div>
      <button
        className="grim-btn is-ghost"
        onClick={() => setSortOrder(sortOrder === "desc" ? "asc" : "desc")}
      >
        {sortOrder === "desc" ? "↓ Newest First" : "↑ Oldest First"}
      </button>
      {user && (
        <button
          className="grim-btn is-ember"
          onClick={() => setShowAddForm(!showAddForm)}
        >
          {showAddForm ? "✕ Cancel" : "+ Inscribe Recap"}
        </button>
      )}
    </section>
  );
}

export function NewRecapForm({ showAddForm, newRecap, setNewRecap, entities, isAdmin, handleAddRecap }: {
  showAddForm: boolean;
  newRecap: Partial<Recap>;
  setNewRecap: Dispatch<SetStateAction<Partial<Recap>>>;
  entities: { npcs: { id: string; name: string; hidden: boolean | undefined; nameHidden: boolean | undefined; }[]; locations: { id: string; name: string; }[]; quests: { id: string; name: string; hidden: boolean | undefined; }[]; items: { id: string; name: string; hidden: boolean | undefined; }[]; factions: { id: string; name: string; hidden: boolean | undefined; }[]; deities: { id: string; name: string; hidden: boolean | undefined; }[]; linkEntities: ({ id: string; name: string; type: "npc"; url: string; } | { id: string; name: string; type: "location"; url: string; } | { id: string; name: string; type: "quest"; url: string; } | { id: string; name: string; type: "item"; url: string; } | { id: string; name: string; type: "faction"; url: string; } | { id: string; name: string; type: "deity"; url: string; } | { id: string; name: string; type: "pc"; url: string; })[]; autoLinks: ({ id: string; name: string; type: "location"; url: string; } | { id: string; name: string; type: "item"; url: string; } | { id: string; name: string; type: "faction"; url: string; } | { id: string; name: string; type: "deity"; url: string; } | { aliases: string[] | undefined; id: string; name: string; type: "npc"; url: string; } | { aliases: string[] | undefined; id: string; name: string; type: "pc"; url: string; })[]; };
  isAdmin: boolean;
  handleAddRecap: () => Promise<void>;
}) {
  return (
    showAddForm && (
      <div className="grim-tome mb-5.5">
        <div className="grim-h-section mb-3.5">New Chronicle Entry</div>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <div className="grim-label mb-1.5">Date</div>
            <input
              type="date"
              value={newRecap.date || ""}
              onChange={(e) => setNewRecap({ ...newRecap, date: e.target.value })}
              className="w-full bg-grim-bg-4 border border-grim-line-2 text-grim-ink font-body text-xl py-2.5 px-3.5 outline-none"
            />
          </div>
          <div>
            <div className="grim-label mb-1.5">Title</div>
            <input
              type="text"
              value={newRecap.title || ""}
              onChange={(e) => setNewRecap({ ...newRecap, title: e.target.value })}
              className="w-full bg-grim-bg-4 border border-grim-line-2 text-grim-ink font-body text-xl py-2.5 px-3.5 outline-none"
            />
          </div>
        </div>
        <div className="mb-4">
          <div className="grim-label mb-1.5">Recap</div>
          <MarkdownEditor
            value={newRecap.recap || ""}
            onChange={(v) => setNewRecap({ ...newRecap, recap: v })}
            rows={10}
            label="Recap"
            linkEntities={entities.linkEntities}
          />
        </div>
        {isAdmin && (
          <div className="mb-4">
            <RecapTagPicker value={newRecap} onChange={setNewRecap} entities={entities} />
          </div>
        )}
        <div className="flex justify-end">
          <button onClick={handleAddRecap} className="grim-btn is-ember">
            Inscribe to Chronicle
          </button>
        </div>
      </div>
    )
  );
}

export function RecapEntry({ recap, recapRefs, recapKey, isActive, sessionNo, editingRecapId, editingRecap, setEditingRecap, canEditRecap, setEditingRecapId, handleSaveEditRecap, handleStartEditRecap, entities, isAdmin, handleUpdateRecapNotes, user }: {
  recap: Recap;
  recapRefs: RefObject<Record<string, HTMLElement | null>>;
  recapKey: string;
  isActive: boolean;
  sessionNo: number;
  editingRecapId: string | null;
  editingRecap: Partial<Recap>;
  setEditingRecap: Dispatch<SetStateAction<Partial<Recap>>>;
  canEditRecap: (recap: Recap) => boolean | "" | undefined;
  setEditingRecapId: Dispatch<SetStateAction<string | null>>;
  handleSaveEditRecap: () => Promise<void>;
  handleStartEditRecap: (recap: Recap) => void;
  entities: { npcs: { id: string; name: string; hidden: boolean | undefined; nameHidden: boolean | undefined; }[]; locations: { id: string; name: string; }[]; quests: { id: string; name: string; hidden: boolean | undefined; }[]; items: { id: string; name: string; hidden: boolean | undefined; }[]; factions: { id: string; name: string; hidden: boolean | undefined; }[]; deities: { id: string; name: string; hidden: boolean | undefined; }[]; linkEntities: ({ id: string; name: string; type: "npc"; url: string; } | { id: string; name: string; type: "location"; url: string; } | { id: string; name: string; type: "quest"; url: string; } | { id: string; name: string; type: "item"; url: string; } | { id: string; name: string; type: "faction"; url: string; } | { id: string; name: string; type: "deity"; url: string; } | { id: string; name: string; type: "pc"; url: string; })[]; autoLinks: ({ id: string; name: string; type: "location"; url: string; } | { id: string; name: string; type: "item"; url: string; } | { id: string; name: string; type: "faction"; url: string; } | { id: string; name: string; type: "deity"; url: string; } | { aliases: string[] | undefined; id: string; name: string; type: "npc"; url: string; } | { aliases: string[] | undefined; id: string; name: string; type: "pc"; url: string; })[]; };
  isAdmin: boolean;
  handleUpdateRecapNotes: (recap: Recap, updatedNotes: UserNote[]) => Promise<void>;
  user: User | null;
}) {
  return (
    <article
      key={recap.date}
      ref={(el) => { recapRefs.current[recapKey] = el; }}
      className={`grim-tome${isActive ? " is-bordered" : ""} scroll-mt-6`}
      id={`recap-${recap.date}`}
    >
      {/* Entry header */}
      <div className="flex justify-between items-start gap-4 mb-3.5 pb-3.5 border-b border-grim-line">
        <div className="min-w-0 flex-1">
          <div className="grim-mono text-sm tracking-widest-2 text-grim-ember-2 uppercase">
            {sessionNo ? `Session ${sessionNo} · ` : ""}{recap.date}
          </div>
          {editingRecapId === recap.id ? (
            <input
              type="text"
              value={editingRecap.title as string}
              onChange={(e) => setEditingRecap({ ...editingRecap, title: e.target.value })}
              className="mt-1 bg-grim-bg-4 border border-grim-line-2 text-grim-ink font-display text-4xl py-1.5 px-3 outline-none w-full"
            />
          ) : (
            <h3 className="font-display text-5xl text-grim-gold mt-1 mx-0 mb-0" style={{ lineHeight: 1.05 }}>
              {recap.title}
            </h3>
          )}
        </div>
        {canEditRecap(recap) && (
          <div className="flex gap-2 shrink-0">
            {editingRecapId === recap.id ? (
              <>
                <button
                  onClick={() => { setEditingRecapId(null); setEditingRecap({}); }}
                  className="grim-btn is-ghost py-1.5 px-3 text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEditRecap}
                  className="grim-btn is-ember py-1.5 px-3 text-sm"
                >
                  Save
                </button>
              </>
            ) : (
              <button
                onClick={() => handleStartEditRecap(recap)}
                className="grim-btn is-ghost"
              >
                Edit
              </button>
            )}
          </div>
        )}
      </div>

      {/* Recap body */}
      {editingRecapId === recap.id ? (
        <>
          <MarkdownEditor
            value={(editingRecap.recap as string) || ""}
            onChange={(v) => setEditingRecap({ ...editingRecap, recap: v })}
            rows={12}
            label="Recap"
            linkEntities={entities.linkEntities}
          />
          {isAdmin && (
            <div className="mt-4">
              <RecapTagPicker value={editingRecap} onChange={setEditingRecap} entities={entities} />
            </div>
          )}
        </>
      ) : (
        <div className="grim-chronicle" dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(recap.recap, isAdmin, entities.autoLinks) }} />
      )}

      <RecapTaggedChips recap={recap} entities={entities} isAdmin={isAdmin} />

      {/* Notes / Marginalia */}
      <div className="grim-rule" />
      <div>
        <div className="grim-label mb-2.5">Marginalia</div>
        <UserNotesEditor
          notes={recap.notes || []}
          onChange={(notes) => handleUpdateRecapNotes(recap, notes)}
          currentUser={user}
          isAdmin={isAdmin}
          linkEntities={entities.linkEntities}
        />
      </div>
    </article>
  );
}

export function SessionRail({ filteredRecaps, sessionNumbers, activeRecap, handleJumpToRecap }: {
  filteredRecaps: Recap[];
  sessionNumbers: Record<string, number>;
  activeRecap: string | null;
  handleJumpToRecap: (key: string) => void;
}) {
  return (
    <aside className="border-l border-grim-line overflow-y-auto py-5.5 px-0">
      <div className="flex items-baseline justify-between mb-3.5 py-0 px-5.5">
        <h2 className="grim-h-section m-0">The Sessions</h2>
        <span className="grim-mono text-sm text-grim-ink-4 tracking-wider-3">
          {filteredRecaps.length}
        </span>
      </div>
      <div className="grim-stack gap-1">
        {filteredRecaps.map((recap) => {
          const recapKey = recap.id || recap.date;
          const sessionNo = sessionNumbers[recapKey];
          const isActive = activeRecap === recapKey;
          return (
            <div
              key={recap.date}
              onClick={() => handleJumpToRecap(recapKey)}
              className={`py-2.5 px-5.5 cursor-pointer border-l-2 ${isActive ? "border-l-grim-ember" : "border-l-transparent"}`}
              style={{ background: isActive ? "linear-gradient(90deg, oklch(0.72 0.165 48 / 0.14), transparent)" : "transparent" }}
            >
              <div className="grim-mono text-xs tracking-wider-3 text-grim-ink-4 uppercase">
                {recap.date}{sessionNo ? ` · s${sessionNo}` : ""}
              </div>
              <div className={`font-head text-lg tracking-wide leading-tight mt-0.5 ${isActive ? "text-grim-ember-2" : "text-grim-ink-2"}`}>
                {recap.title}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
