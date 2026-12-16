"use client";

import { type Recap } from "@/components/campaign/recapEntities";
import Link from "next/link";
import type { Dispatch,SetStateAction } from "react";

export function RecapHeader({ sessionNo, recap, editing, editingRecap, setEditingRecap, canEdit, setEditing, setError, handleSaveEdit, isSaving }: {
  sessionNo: number | null;
  recap: Recap;
  editing: boolean;
  editingRecap: Partial<Recap>;
  setEditingRecap: Dispatch<SetStateAction<Partial<Recap>>>;
  canEdit: (r: Recap) => boolean | "" | undefined;
  setEditing: Dispatch<SetStateAction<boolean>>;
  setError: Dispatch<SetStateAction<string | null>>;
  handleSaveEdit: () => Promise<void>;
  isSaving: boolean;
}) {
  return (
    <div className="flex justify-between items-start gap-4 mb-3.5 pb-3.5 border-b border-grim-line">
      <div className="min-w-0 flex-1">
        <div className="grim-mono text-sm tracking-widest-2 text-grim-ember-2 uppercase">
          {sessionNo ? `Session ${sessionNo} · ` : ""}{recap.date}
        </div>
        {editing ? (
          <input
            type="text"
            value={editingRecap.title as string}
            onChange={e => setEditingRecap({ ...editingRecap, title: e.target.value })}
            className="mt-1 bg-grim-bg-4 border border-grim-line-2 text-grim-ink font-display text-4xl py-1.5 px-3 outline-none w-full"
          />
        ) : (
          <h1 className="font-display text-5xl text-grim-gold mt-1 mx-0 mb-0" style={{ lineHeight: 1.05 }}>
            {recap.title}
          </h1>
        )}
      </div>
      {canEdit(recap) && (
        <div className="flex gap-2 shrink-0">
          {editing ? (
            <>
              <button onClick={() => { setEditing(false); setEditingRecap({}); setError(null); }} className="grim-btn is-ghost py-1.5 px-3 text-sm">Cancel</button>
              <button onClick={handleSaveEdit} className="grim-btn is-ember py-1.5 px-3 text-sm" disabled={isSaving}>
                {isSaving ? <><span className="grim-flame w-1.75 h-1.75" /> Saving…</> : "Save"}
              </button>
            </>
          ) : (
            <button onClick={() => { setEditing(true); setEditingRecap({ ...recap }); }} className="grim-btn is-ghost">Edit</button>
          )}
        </div>
      )}
    </div>
  );
}

export function SessionNav({ prevRecap, nextRecap, editing }: {
  prevRecap: Recap | null;
  nextRecap: Recap | null;
  editing: boolean;
}) {
  return (
    (prevRecap || nextRecap) && !editing && (
      <nav aria-label="Session navigation" className="flex justify-between gap-4 mt-8 pt-4 border-t border-grim-line">
        {prevRecap ? (
          <Link href={`/campaign/recaps/${prevRecap.id}`} className="no-underline text-inherit min-w-0">
            <div className="grim-label">← Previous session</div>
            <div className="font-head text-lg text-grim-gold-2 tracking-wide truncate">{prevRecap.title}</div>
          </Link>
        ) : <span />}
        {nextRecap ? (
          <Link href={`/campaign/recaps/${nextRecap.id}`} className="no-underline text-inherit text-right min-w-0">
            <div className="grim-label">Next session →</div>
            <div className="font-head text-lg text-grim-gold-2 tracking-wide truncate">{nextRecap.title}</div>
          </Link>
        ) : <span />}
      </nav>
    )
  );
}
