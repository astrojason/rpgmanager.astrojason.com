"use client";

import Image from "next/image";
import { DetailPanel } from "@/components/admin/AdminPanels";
import { MarkdownSection } from "@/components/admin/fields";
import { stripExteriorLabel } from "@/utils/locations";
import type { Location } from "@/types/interfaces";

function MapPosition({ location }: { location: Location }) {
  if (location.x === undefined && location.y === undefined) return null;
  const values = [["X", location.x], ["Y", location.y], ["Width", location.width], ["Height", location.height]] as const;
  return (
    <div className="mb-5">
      <div className="grim-label mb-1.5">Map Position</div>
      <div className="grid grid-cols-4 gap-3">
        {values.map(([label, value]) => (
          <div key={label} className="bg-grim-bg-3 border border-grim-line py-2 px-3">
            <div className="grim-mono text-xs tracking-wider-3 text-grim-ink-4 uppercase mb-0.5">{label}</div>
            <div className="font-mono text-lg text-grim-ink-2">{value?.toFixed(1) ?? "—"}%</div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface LocationDetailProps {
  location: Location;
  /** Nested rows are imported from the vault and can only be edited there. */
  readOnly: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

export default function LocationDetail({ location, readOnly, onEdit, onDelete }: LocationDetailProps) {
  return (
    <DetailPanel
      title={location.name}
      meta={(location.pronunciation || location.hidden) && (
        <>
          {location.pronunciation && <span className="grim-mono text-sm text-grim-ink-4 tracking-wider-2">{location.pronunciation}</span>}
          {location.hidden && <span className="grim-chip is-dead">hidden</span>}
        </>
      )}
      onEdit={readOnly ? undefined : onEdit}
      onDelete={readOnly ? undefined : onDelete}
      actions={readOnly && <span className="grim-chip" title="Imported from the vault; edit it there">vault-managed · read-only</span>}
    >
      <MarkdownSection title="Description" text={stripExteriorLabel(location.teaser)} />
      <MarkdownSection title="Details" text={location.detail} />
      <MapPosition location={location} />
      {location.mapImg && (
        <div>
          <div className="grim-label mb-2">Map Image</div>
          <Image src={location.mapImg} alt={location.name} width={400} height={300} className="max-w-full h-auto border border-grim-line-2" />
        </div>
      )}
    </DetailPanel>
  );
}
