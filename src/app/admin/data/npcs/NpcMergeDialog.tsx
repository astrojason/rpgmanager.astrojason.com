"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { factionName } from "@/components/admin/FactionChecklist";
import { Checkbox, fieldClass } from "@/components/admin/fields";
import { authFetch } from "@/utils/authFetch";
import type { Faction, NPC } from "@/types/interfaces";
import { MERGE_FIELDS, mergeNpcs, sideFor, type MergeOptions, type Side } from "./mergeNpcs";

const NO_CHOICES: MergeOptions = { choices: {}, includeFactions: true, includeNotes: true };

const SUMMARY_FIELDS = MERGE_FIELDS.filter(([key]) => !["background", "roleplaying_notes", "image"].includes(key));

function NpcColumn({ title, npc, factions }: { title: string; npc: NPC; factions: Faction[] }) {
  return (
    <div className="bg-grim-bg-3 border border-grim-line-2 p-3.5">
      <div className="grim-label mb-2">{title}</div>
      <dl className="flex flex-col gap-1 text-lg font-body text-grim-ink-2">
        {SUMMARY_FIELDS.map(([key, label]) => (
          <div key={key}>
            <dt className="grim-label">{label}</dt>
            <dd className={`m-0 text-grim-ink ${key === "description" ? "whitespace-pre-wrap overflow-hidden max-h-15" : ""}`}>{String(npc[key] ?? "")}</dd>
          </div>
        ))}
        <dt className="grim-label">Factions</dt>
        <dd className="m-0 text-grim-ink">{(npc.factions ?? []).map((id) => factionName(factions, id)).join(", ")}</dd>
      </dl>
    </div>
  );
}

interface ChooserProps {
  keep: NPC;
  other: NPC;
  options: MergeOptions;
  onChange: (options: MergeOptions) => void;
}

function FieldChooser({ keep, other, options, onChange }: ChooserProps) {
  const choose = (field: (typeof MERGE_FIELDS)[number][0], side: Side) =>
    onChange({ ...options, choices: { ...options.choices, [field]: side } });
  return (
    <div className="bg-grim-bg-3 border border-grim-ember p-3.5">
      <div className="grim-label mb-2">Choose Per Field</div>
      <div className="flex flex-col gap-2 text-lg">
        {MERGE_FIELDS.map(([key, label]) => (
          <div key={key} className="flex items-center justify-between gap-2">
            <span className="text-grim-ink-3 font-mono text-sm tracking-wider-2 uppercase min-w-20">{label}</span>
            <div className="flex gap-2.5">
              {([["left", "Keep"], ["right", "Other"]] as const).map(([side, text]) => (
                <label key={side} className="inline-flex items-center gap-1 cursor-pointer font-body text-lg text-grim-ink-2">
                  <input type="radio" name={`merge-${key}`} checked={sideFor(keep, other, key, options.choices) === side} onChange={() => choose(key, side)} />
                  <span>{text}</span>
                </label>
              ))}
            </div>
          </div>
        ))}
        <hr className="grim-rule mx-0 my-1" />
        <Checkbox label="Include factions from other" checked={options.includeFactions} onChange={(includeFactions) => onChange({ ...options, includeFactions })} />
        <Checkbox label="Include notes from other" checked={options.includeNotes} onChange={(includeNotes) => onChange({ ...options, includeNotes })} />
      </div>
    </div>
  );
}

function Preview({ npc, factions }: { npc: NPC; factions: Faction[] }) {
  const lines = [
    ["Name", npc.name],
    ["AKA", npc.aka && String(npc.aka)],
    ["Race", npc.race],
    ["Gender", npc.gender],
    ["Location", npc.location],
    ["Status", npc.status],
    ["Factions", (npc.factions ?? []).map((id) => factionName(factions, id)).join(", ")],
  ];
  return (
    <div className="mt-3.5 py-3 px-4 bg-grim-bg-3 border border-grim-gold-2">
      <div className="grim-label mb-1.5">Preview</div>
      <div className="font-body text-lg text-grim-ink-2 flex flex-col gap-1">
        {lines.filter(([, value]) => value).map(([label, value]) => (
          <div key={label}><span className="text-grim-ink-4">{label}: </span>{value}</div>
        ))}
        {npc.description && <div className="overflow-hidden max-h-10 text-grim-ink-3">{npc.description}</div>}
      </div>
    </div>
  );
}

interface NpcMergeDialogProps {
  keep: NPC;
  npcs: NPC[];
  factions: Faction[];
  onMerged: (merged: NPC) => void;
  onError: (message: string) => void;
  onClose: () => void;
}

/** Folds another NPC into the kept one: saves the merged record, then deletes the absorbed one. */
export default function NpcMergeDialog({ keep, npcs, factions, onMerged, onError, onClose }: NpcMergeDialogProps) {
  const queryClient = useQueryClient();
  const [otherId, setOtherId] = useState("");
  const [options, setOptions] = useState(NO_CHOICES);
  const [merging, setMerging] = useState(false);
  const other = npcs.find((n) => n.id === otherId);
  const merged = other ? mergeNpcs(keep, other, options) : null;

  const pick = (id: string) => {
    setOtherId(id);
    setOptions(NO_CHOICES);
  };

  const performMerge = async () => {
    if (!other || !merged) return;
    setMerging(true);
    try {
      const saved = await authFetch("/api/data/npcs", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(merged),
      });
      if (!saved.ok) throw new Error("Failed to save merged NPC");
      const deleted = await authFetch(`/api/data/npcs?id=${encodeURIComponent(other.id)}`, { method: "DELETE" });
      if (!deleted.ok) throw new Error("Failed to delete merged-from NPC");
      await queryClient.invalidateQueries({ queryKey: ["/api/data/npcs"] });
      onMerged(merged);
    } catch (e) {
      onError(e instanceof Error ? e.message : "Failed to merge NPCs");
    } finally {
      setMerging(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "oklch(0 0 0 / 0.65)" }}>
      <div className="grim-tome w-full m-4 overflow-y-auto" style={{ maxWidth: 900, maxHeight: "90vh" }}>
        <div className="grim-tome-head">
          <div className="grim-tome-title">Merge Souls</div>
          <button onClick={onClose} className="grim-btn is-ghost">✕ Close</button>
        </div>

        <div className="mb-4">
          <div className="grim-label mb-1.5">Merge “{keep.name}” with:</div>
          <select value={otherId} onChange={(e) => pick(e.target.value)} className={fieldClass}>
            <option value="">Select NPC…</option>
            {npcs.filter((n) => n.id !== keep.id).map((n) => <option key={n.id} value={n.id}>{n.name || n.id}</option>)}
          </select>
        </div>

        {other && (
          <div className="grid gap-3.5 grid-cols-3">
            <NpcColumn title="Keep" npc={keep} factions={factions} />
            <FieldChooser keep={keep} other={other} options={options} onChange={setOptions} />
            <NpcColumn title="Merge From" npc={other} factions={factions} />
          </div>
        )}
        {merged && <Preview npc={merged} factions={factions} />}

        <div className="flex justify-end mt-4 gap-2.5">
          <button onClick={onClose} className="grim-btn is-ghost">Cancel</button>
          <button disabled={!other || merging} onClick={performMerge} className={`grim-btn is-ember ${!other ? "opacity-45" : ""}`}>
            {merging ? "Merging…" : "✓ Confirm Merge (keep left, absorb right)"}
          </button>
        </div>
      </div>
    </div>
  );
}
