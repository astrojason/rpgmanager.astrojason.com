"use client";

import { useState,useMemo,useEffect } from "react";
import { useRouter,useSearchParams } from "next/navigation";
import { useIsAdmin } from "@/utils/adminCheck";
import { usePageTracking } from "@/utils/referrerTracking";
import { Location } from "@/types/interfaces";
import { authFetch } from "@/utils/authFetch";
import ErrorBlock from "@/components/ErrorBlock";
import { useQuery } from "@tanstack/react-query";
import { LocationCard,MapPanel } from "./parts";

export default function LocationsPage() {
  const [error, setError] = useState<string | null>(null);
  const isAdmin = useIsAdmin();
  const router = useRouter();
  const searchParams = useSearchParams();

  usePageTracking();

  const { data: locations = [], isPending: loading, error: queryError } = useQuery<Location[]>({
    queryKey: ['/api/data/locations'],
    queryFn: () => authFetch('/api/data/locations').then(r => r.json()),
  });

  const mainLocation = locations.length > 0 ? locations[0] : null;
  const sublocations = useMemo(() => mainLocation?.locations || [], [mainLocation]);

  // undefined = follow the URL (?selected= or #name); null/id = the user's own choice.
  const [pickedId, setPickedId] = useState<string | null | undefined>(undefined);

  const urlLocation = useMemo(() => {
    const allLocations = mainLocation ? [mainLocation, ...sublocations] : sublocations;
    const selected = searchParams.get("selected");
    if (selected) {
      const byId = allLocations.find((loc: Location) => loc.id === selected);
      if (byId) return byId;
    }
    const fragment = typeof window === "undefined" ? "" : window.location.hash.slice(1);
    if (!fragment) return undefined;
    const searchName = decodeURIComponent(fragment).replace(/-/g, " ").toLowerCase();
    return allLocations.find((loc: Location) => loc.name.toLowerCase() === searchName);
  }, [searchParams, mainLocation, sublocations]);

  const selectedArea: Location | null = pickedId === undefined
    ? (urlLocation ?? null)
    : ([mainLocation, ...sublocations].find((loc) => loc?.id === pickedId) ?? null);

  // Normalise the URL to ?selected=<id> once a location is resolved from it.
  useEffect(() => {
    if (pickedId !== undefined || !urlLocation) return;
    const url = new URL(window.location.href);
    url.searchParams.set("selected", urlLocation.id);
    url.hash = "";
    window.history.replaceState({}, "", url.toString());
  }, [pickedId, urlLocation]);

  const handleAreaClick = (area: Location) => {
    setPickedId(area.id);
    const url = new URL(window.location.href);
    url.searchParams.set("selected", area.id);
    url.hash = "";
    window.history.replaceState({}, "", url.toString());
  };

  const handleCloseDetail = () => {
    setPickedId(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("selected");
    url.hash = "";
    window.history.replaceState({}, "", url.toString());
  };

  if (loading) {
    return (
      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">
        <div className="flex items-center gap-3 text-grim-ink-3 font-mono text-base tracking-widest-2 uppercase">
          <span className="grim-flame" />
          Consulting the codex&hellip;
        </div>
      </div>
    );
  }

  // isAdmin used for future admin controls
  void isAdmin;

  return (
    <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">
      {(error || queryError) && <ErrorBlock error={error || queryError?.message || ''} onDismiss={() => setError(null)} />}

      {/* Page header */}
      <div className="flex justify-between items-end mb-5.5">
        <div>
          <div className="grim-page-eyebrow">Cartographica</div>
          <h1 className="grim-page-title">Azorian&apos;s Bounty</h1>
          <p className="grim-page-sub">
            The known world, mapped in trembling ink.{sublocations.length > 0 ? ` ${sublocations.length} places of note.` : ""}
          </p>
        </div>
        <div className="grim-mono text-sm text-grim-ink-3 tracking-widest-2 text-right uppercase">
          <div>scale ⋅ 1 league per inch</div>
          <div className="mt-0.5">scribed by Master · year 427</div>
        </div>
      </div>

      {/* Map + detail panel */}
      <MapPanel selectedArea={selectedArea} mainLocation={mainLocation} sublocations={sublocations} handleAreaClick={handleAreaClick} handleCloseDetail={handleCloseDetail} router={router} />

      {/* Location card grid */}
      {sublocations.length > 0 && (
        <div>
          <div className="flex justify-between items-baseline mb-3">
            <h2 className="grim-h-section">Places of the Bounty</h2>
            <div className="grim-mono text-sm tracking-widest-2 text-grim-ink-3 uppercase">
              {sublocations.length} locations charted
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {sublocations.map((location) => (
              <LocationCard key={location.id} location={location} router={router} selectedArea={selectedArea} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
