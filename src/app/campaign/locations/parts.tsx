"use client";

import { useRouter } from "next/navigation";
import InteractiveImage from "@/components/InteractiveImage";
import { Location } from "@/types/interfaces";
import { renderMarkdown } from "@/utils/markdown";
import { stripExteriorLabel } from "@/utils/locations";

export function MapPanel({ selectedArea, mainLocation, sublocations, handleAreaClick, handleCloseDetail, router }: {
  selectedArea: Location | null;
  mainLocation: Location | null;
  sublocations: Location[];
  handleAreaClick: (area: Location) => void;
  handleCloseDetail: () => void;
  router: ReturnType<typeof useRouter>;
}) {
  return (
    <div
      className="grid gap-4.5 mb-7"
      style={{ gridTemplateColumns: selectedArea ? "1fr 320px" : "1fr", transition: "grid-template-columns 0.2s ease" }}
    >

      {/* Map */}
      <InteractiveImage
        src={mainLocation?.mapImg || "/images/maps/azorians_bounty.jpg"}
        alt="Azorian's Bounty"
        width={2048}
        height={1536}
        locations={sublocations}
        onAreaClick={handleAreaClick}
        selectedLocationId={selectedArea?.id || null}
        sizes="(max-width: 480px) 100vw, (max-width: 768px) 95vw, (max-width: 1024px) 85vw, 1600px"
        className="max-w-full h-auto"
      />

      {/* Location detail panel */}
      {selectedArea && (
        <AreaPanel selectedArea={selectedArea} handleCloseDetail={handleCloseDetail} router={router} />
      )}
    </div>
  );
}

export function AreaPanel({ selectedArea, handleCloseDetail, router }: {
  selectedArea: Location;
  handleCloseDetail: () => void;
  router: ReturnType<typeof useRouter>;
}) {
  return (
    <aside className="flex flex-col gap-3.5 min-h-0 sticky top-0 self-start">
      <div className="grim-tome p-0 overflow-hidden">
        {/* Header image slot */}
        <div className="relative h-35 bg-grim-bg-3">
          <div className="grim-img-slot w-full h-full rounded-none">
            <div className="font-display text-sm text-grim-ink-4 tracking-wider-3 uppercase">no image on file</div>
          </div>
          <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 40%, oklch(0.13 0.030 290 / 0.95))" }} />
          <div className="absolute bottom-2.5 left-3.5 right-9">
            <div className="grim-mono text-xs text-grim-ember-2 tracking-widest-4 uppercase">
              location
            </div>
            <div className="font-display text-3xl text-grim-gold mt-0.5" style={{ lineHeight: 1.1 }}>{selectedArea.name}</div>
          </div>
          <button
            onClick={handleCloseDetail}
            className="absolute top-2 right-2 border border-grim-line text-grim-ink-3 cursor-pointer py-0.5 px-1.75 font-mono text-lg leading-none"
            style={{ background: "oklch(0.12 0.025 290 / 0.85)" }}
          >
            ×
          </button>
        </div>

        <div className="pt-3.5 px-4.5 pb-4.5">
          {selectedArea.pronunciation && (
            <div className="grim-mono text-sm text-grim-ink-3 tracking-wider-3 mb-2">
              pronounced {selectedArea.pronunciation}
            </div>
          )}
          <div
            className="grim-card-md text-lg text-grim-ink-2 leading-normal mt-0 mx-0 mb-3"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(stripExteriorLabel(selectedArea.teaser)) }}
          />
          <div className="grim-rule" />
          <button
            className="grim-btn is-ember w-full justify-center"
            onClick={() => router.push(`/campaign/locations/${selectedArea.id}`)}
          >
            Open the Gazetteer ›
          </button>
        </div>
      </div>
    </aside>
  );
}

export function LocationCard({ location, router, selectedArea }: {
  location: Location;
  router: ReturnType<typeof useRouter>;
  selectedArea: Location | null;
}) {
  return (
    <div
      key={location.id}
      onClick={() => router.push(`/campaign/locations/${location.id}`)}
      className={`grim-tome py-3.5 px-4 cursor-pointer border ${selectedArea?.id === location.id ? "border-grim-gold-2" : "border-grim-line"}`}
      style={{ transition: "border-color 0.15s ease" }}
    >
      <div className="font-display text-2xl text-grim-gold leading-none tracking-normal mb-1.25 truncate">
        {location.name}
      </div>
      {location.pronunciation && (
        <div className="grim-mono text-xs text-grim-ink-4 tracking-wider-2 mb-1.5">
          {location.pronunciation}
        </div>
      )}
      {stripExteriorLabel(location.teaser) && (
        <div
          className="grim-card-md text-base text-grim-ink-2 line-clamp-3"
          style={{ lineHeight: 1.4 }}
          dangerouslySetInnerHTML={{ __html: renderMarkdown(stripExteriorLabel(location.teaser)) }}
        />
      )}
    </div>
  );
}
