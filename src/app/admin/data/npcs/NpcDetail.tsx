"use client";

import Image from "next/image";
import { DetailPanel } from "@/components/admin/AdminPanels";
import { factionName } from "@/components/admin/FactionChecklist";
import { MarkdownSection } from "@/components/admin/fields";
import type { Faction, NPC } from "@/types/interfaces";

const STATUS_CHIPS: Record<string, string> = { alive: "is-alive", dead: "is-dead", deceased: "is-dead" };

function BasicInfo({ npc }: { npc: NPC }) {
  const rows = [
    ["Name", npc.name],
    ["AKA", npc.aka && String(npc.aka)],
    ["Pronunciation", npc.pronunciation],
    ["Gender", npc.gender],
    ["Location", npc.location],
  ];
  return (
    <>
      <h3 className="grim-h-section" style={{ marginBottom: 10 }}>Basic Info</h3>
      <div className="grim-stack" style={{ gap: 8 }}>
        {rows.filter(([, value]) => value).map(([label, value]) => (
          <div key={label}>
            <span className="grim-label">{label} </span>
            <span className="font-body text-xl text-grim-ink-2">{value}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function Portrait({ npc }: { npc: NPC }) {
  if (!npc.image) {
    return (
      <div className="w-32 h-32 flex items-center justify-center border border-grim-line bg-grim-bg-3 font-display text-5xl text-grim-ink-4">☥</div>
    );
  }
  return (
    <div>
      <h3 className="grim-h-section" style={{ marginBottom: 8 }}>Portrait</h3>
      <Image src={npc.image} alt={npc.name || "NPC"} width={128} height={128} className="w-32 h-32 object-cover border border-grim-line-2" />
    </div>
  );
}

interface NpcDetailProps {
  npc: NPC;
  factions: Faction[];
  onEdit: () => void;
  onMerge: () => void;
  onDelete: () => void;
}

export default function NpcDetail({ npc, factions, onEdit, onMerge, onDelete }: NpcDetailProps) {
  return (
    <DetailPanel
      title={npc.name || String(npc.aka || "")}
      meta={
        <>
          <span className={`grim-chip ${STATUS_CHIPS[npc.status] ?? "is-unknown"}`}>{npc.status || "unknown"}</span>
          {npc.race && <span className="grim-chip">{npc.race}</span>}
          {npc.hidden && <span className="grim-chip is-blood">Hidden</span>}
          {npc.nameHidden && <span className="grim-chip is-ember">Name Hidden</span>}
        </>
      }
      onEdit={onEdit}
      onDelete={onDelete}
      actions={<button type="button" onClick={onMerge} className="grim-btn is-arcane border-grim-arcane">Merge</button>}
    >
      <div className="grid grid-cols-2 gap-6 mb-5">
        <div>
          <BasicInfo npc={npc} />
          {!!npc.factions?.length && (
            <div className="mt-4.5">
              <h3 className="grim-h-section" style={{ marginBottom: 8 }}>Factions</h3>
              <div className="flex flex-wrap gap-1.5">
                {npc.factions.map((id) => <span key={id} className="grim-chip is-faction">{factionName(factions, id)}</span>)}
              </div>
            </div>
          )}
        </div>
        <div><Portrait npc={npc} /></div>
      </div>
      <MarkdownSection title="Description" text={npc.description} />
      <MarkdownSection title="Background" text={npc.background} />
      <MarkdownSection title="Roleplaying Notes" text={npc.roleplaying_notes} />
    </DetailPanel>
  );
}
