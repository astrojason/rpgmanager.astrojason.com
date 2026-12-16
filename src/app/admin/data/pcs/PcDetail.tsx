"use client";

import Image from "next/image";
import { DetailPanel } from "@/components/admin/AdminPanels";
import { factionName } from "@/components/admin/FactionChecklist";
import type { Faction, PC } from "@/types/interfaces";

const STATUS_CHIPS: Record<string, string> = { active: "grim-chip is-alive", deceased: "grim-chip is-dead" };

function Portrait({ label, src, alt, animated }: { label: string; src: string | undefined; alt: string; animated?: boolean }) {
  if (!src) return null;
  return (
    <div>
      <div className="grim-label mb-2">{label}</div>
      <div className="grim-img-slot is-portrait w-32 h-32">
        <Image src={src} alt={alt} width={128} height={128} unoptimized={animated} className="w-full h-full object-cover" />
      </div>
    </div>
  );
}

function Dossier({ pc, factions, playerName }: { pc: PC; factions: Faction[]; playerName: string | null }) {
  return (
    <div>
      <div className="grim-label mb-2.5">Character Dossier</div>
      <div className="flex flex-col gap-2">
        <div>
          <span className="grim-mono text-sm text-grim-ink-4 tracking-wider-3 uppercase">Hometown</span>
          <div className="font-body text-lg text-grim-ink-2 mt-0.5">{pc.hometown}</div>
        </div>
        {playerName && (
          <div>
            <span className="grim-mono text-sm text-grim-ink-4 tracking-wider-3 uppercase">Player</span>
            <div className="font-body text-lg text-grim-ember-2 mt-0.5">{playerName}</div>
          </div>
        )}
      </div>
      {!!pc.factions?.length && (
        <div className="mt-5">
          <div className="grim-label mb-2">Factions</div>
          <div className="flex flex-wrap gap-1.5">
            {pc.factions.map((id) => <span key={id} className="grim-chip is-faction">{factionName(factions, id)}</span>)}
          </div>
        </div>
      )}
    </div>
  );
}

interface PcDetailProps {
  pc: PC;
  factions: Faction[];
  playerName: string | null;
  onEdit: () => void;
  onDelete: () => void;
}

export default function PcDetail({ pc, factions, playerName, onEdit, onDelete }: PcDetailProps) {
  const name = pc.name || "PC";
  return (
    <DetailPanel
      title={<>{pc.name}{pc.nickname && <span className="font-body text-2xl text-grim-ink-3 ml-3">“{pc.nickname}”</span>}</>}
      meta={
        <>
          {pc.race && <span className="grim-chip">{pc.race}</span>}
          {pc.class && <span className="grim-chip is-ember">{pc.class}</span>}
          {pc.status && <span className={`${STATUS_CHIPS[pc.status] ?? "grim-chip"} capitalize`}>{pc.status}</span>}
        </>
      }
      onEdit={onEdit}
      onDelete={onDelete}
    >
      <div className="grid grid-cols-2 gap-6">
        <Dossier pc={pc} factions={factions} playerName={playerName} />
        <div className="flex flex-col gap-4">
          <Portrait label="Portrait" src={pc.image} alt={name} />
          <Portrait label="Animated" src={pc.gif} alt={`${name} GIF`} animated />
        </div>
      </div>
    </DetailPanel>
  );
}
