"use client";

import { useState } from "react";
import { useDirections } from "@/hooks/useDirections";
import { useGeolocation, type GeolocationErrorReason } from "@/hooks/useGeolocation";
import { usePharmacySearch } from "@/hooks/usePharmacySearch";
import type { Pharmacy } from "@/lib/types";
import { AddressSearch } from "./AddressSearch";
import { DirectionsPanel } from "./DirectionsPanel";
import { PharmacyList } from "./PharmacyList";
import { PharmacyMap } from "./PharmacyMap";

const GEOLOCATION_ERROR_MESSAGES: Record<GeolocationErrorReason, string> = {
  unsupported: "Your browser doesn't support location lookup. Search for an address or click the map instead.",
  "permission-denied": "Location permission was denied. Search for an address or click the map instead.",
  "position-unavailable": "We couldn't determine your location. Search for an address or click the map instead.",
};

/** Above this, "nearest" is far enough that it's worth explaining why. */
const LONG_DISTANCE_NOTE_METERS = 30_000;

export function PharmacyFinder() {
  const [origin, setOrigin] = useState<{ lat: number; lon: number } | null>(null);
  // Bumped only when the origin changes via GPS or the map - not via
  // AddressSearch's own pick - to force it to remount and clear its stale
  // query text instead of showing an address that no longer matches.
  const [addressSearchResetKey, setAddressSearchResetKey] = useState(0);
  const { state: searchState, search } = usePharmacySearch();
  const { error: geoError, locating, requestLocation } = useGeolocation();
  const {
    state: directionsState,
    mode: directionsMode,
    setMode: setDirectionsMode,
    fetchDirections,
    clear: clearDirections,
  } = useDirections();

  const pharmacies: Pharmacy[] =
    searchState.status === "success" ? searchState.result.pharmacies : [];

  const activePharmacyId =
    directionsState.status === "loading" || directionsState.status === "loaded"
      ? directionsState.pharmacyId
      : null;

  function handleOriginChange(nextOrigin: { lat: number; lon: number }) {
    setOrigin(nextOrigin);
    clearDirections();
    search(nextOrigin);
  }

  function handleExternalOriginChange(nextOrigin: { lat: number; lon: number }) {
    setAddressSearchResetKey((key) => key + 1);
    handleOriginChange(nextOrigin);
  }

  function handleUseMyLocation() {
    requestLocation(handleExternalOriginChange);
  }

  function handleDirections(pharmacy: Pharmacy) {
    if (!origin) return;
    fetchDirections(origin, pharmacy.id);
  }

  const isSearching = searchState.status === "loading";
  const activePharmacy =
    activePharmacyId !== null ? pharmacies.find((pharmacy) => pharmacy.id === activePharmacyId) : undefined;

  return (
    <div className="grid min-h-dvh grid-cols-1 [grid-template-areas:'top'_'map'_'list'] lg:h-dvh lg:grid-cols-[minmax(380px,460px)_1fr] lg:grid-rows-[auto_1fr] lg:[grid-template-areas:'top_map'_'list_map']">
      <header className="border-line bg-white px-5 pb-5 pt-6 [grid-area:top] lg:border-r lg:px-7 lg:pt-8">
        <p className="text-[15px] font-bold text-pharma">Pharmacy Finder</p>
        <h1 className="mt-2 text-[1.75rem] font-bold leading-tight tracking-tight text-ink">
          The nearest pharmacy, and whether it&apos;s open.
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-mute">
          Search an address, use your location or click the map. You also get a warning if a pharmacy will have
          closed by the time you get there.
        </p>

        <div className="mt-5 flex flex-col gap-2">
          <div>
            <AddressSearch key={addressSearchResetKey} onPick={handleOriginChange} />
          </div>
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={isSearching || locating}
            className="self-start rounded-md bg-pharma px-4 py-2.5 text-base font-semibold text-white transition-colors hover:bg-ink disabled:opacity-60"
          >
            {locating ? "Locating…" : isSearching ? "Searching…" : "Use my location"}
          </button>
        </div>

        {geoError && (
          <p role="alert" className="mt-3 text-[15px] text-warn">
            {GEOLOCATION_ERROR_MESSAGES[geoError]}
          </p>
        )}

        {searchState.status === "error" && (
          <p role="alert" className="mt-3 text-[15px] text-warn">
            Couldn&apos;t reach the pharmacy lookup service. Please try again shortly.
          </p>
        )}
      </header>

      <div className="relative isolate h-[48vh] min-h-72 [grid-area:map] lg:h-auto">
        <PharmacyMap
          origin={origin}
          pharmacies={pharmacies}
          activePharmacyId={activePharmacyId}
          routeCoordinates={
            directionsState.status === "loaded"
              ? directionsState.directions[directionsMode]?.coordinates
              : undefined
          }
          onOriginPick={handleExternalOriginChange}
          onSelectPharmacy={(pharmacyId) => {
            const pharmacy = pharmacies.find((candidate) => candidate.id === pharmacyId);
            if (pharmacy) handleDirections(pharmacy);
          }}
        />
      </div>

      <section
        aria-label="Results"
        className="border-line bg-white px-5 pb-8 pt-4 [grid-area:list] lg:overflow-y-auto lg:border-r lg:px-7 lg:pt-0"
      >
        {!origin && searchState.status === "idle" && (
          <p className="border-t border-line pt-4 text-[15px] text-mute">
            Each dot on the map is a pharmacy. Pick a starting point to see the five nearest, how far they are, and
            when they open or close.
          </p>
        )}

        {origin && searchState.status === "success" && (
          <>
            <h2 className="mb-2 text-sm font-semibold text-mute">Nearest pharmacies</h2>
            {searchState.result.searchRadiusMeters > LONG_DISTANCE_NOTE_METERS && pharmacies.length > 0 && (
              <p className="mb-3 text-[15px] text-mute">
                You&apos;re far from most pharmacies, so these are the nearest ones available, however far away.
              </p>
            )}
            <PharmacyList
              pharmacies={pharmacies}
              onDirections={handleDirections}
              loadingDirectionsId={directionsState.status === "loading" ? directionsState.pharmacyId : null}
              activePharmacyId={activePharmacyId}
              renderDetails={() =>
                directionsState.status === "loaded" && activePharmacy ? (
                  <DirectionsPanel
                    pharmacyName={activePharmacy.name}
                    directions={directionsState.directions}
                    mode={directionsMode}
                    onModeChange={setDirectionsMode}
                    onClose={clearDirections}
                  />
                ) : null
              }
            />
          </>
        )}

        {directionsState.status === "error" && (
          <p role="alert" className="mt-3 text-[15px] text-warn">
            Couldn&apos;t calculate directions right now. Please try again shortly.
          </p>
        )}
      </section>
    </div>
  );
}
