"use client";

import Image from "next/image";
import { DetailPanel } from "@/components/admin/AdminPanels";
import { MarkdownSection } from "@/components/admin/fields";
import type { Faction } from "@/types/interfaces";

const RELATIONSHIP_CHIPS: Record<string, string> = { allied: "is-faction", hostile: "is-ember" };

function Relationships({ relationships }: { relationships: Faction["relationships"] }) {
  if (!relationships?.length) return null;
  return (
    <div className="mb-5">
      <div className="grim-label mb-2.5">Relationships</div>
      <div className="flex flex-col gap-2">
        {relationships.map((rel, index) => (
          <div key={index} className="bg-grim-bg-3 border border-grim-line py-2.5 px-3.5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-head text-lg text-grim-ink-2">{rel.faction}</span>
              <span className={`grim-chip capitalize shrink-0 ${RELATIONSHIP_CHIPS[rel.status] ?? ""}`}>{rel.status}</span>
            </div>
            {rel.description && <div className="mt-1.5 font-body text-lg text-grim-ink-3">{rel.description}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function FactionDetail({ faction, onEdit, onDelete }: { faction: Faction; onEdit: () => void; onDelete: () => void }) {
  return (
    <DetailPanel
      title={faction.name}
      meta={
        <>
          <span className="grim-chip">{faction.type}</span>
          <span className="grim-chip">{faction.location}</span>
          <span className={`grim-chip capitalize ${faction.status === "active" ? "is-faction" : "is-dead"}`}>{faction.status}</span>
          {faction.hidden && <span className="grim-chip is-dead">hidden</span>}
        </>
      }
      onEdit={onEdit}
      onDelete={onDelete}
    >
      {faction.pronunciation && <div className="font-mono text-base text-grim-ink-3 tracking-wider-3 mb-4">[{faction.pronunciation}]</div>}
      {faction.image && (
        <Image src={faction.image} alt={faction.name} width={96} height={96} className="w-24 h-24 object-cover border border-grim-line-2 mb-5" />
      )}
      <MarkdownSection title="Description" text={faction.description} />
      <MarkdownSection title="Goals" text={faction.goals} />
      <MarkdownSection title="Background" text={faction.background} />
      <Relationships relationships={faction.relationships} />
    </DetailPanel>
  );
}
