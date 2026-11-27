import { useEffect, useRef, type ReactNode } from "react";
import { describeOpenStatus, formatDistance } from "@/lib/format";
import type { Pharmacy } from "@/lib/types";

function OpenStatus({ pharmacy }: { pharmacy: Pharmacy }) {
  const text = describeOpenStatus(pharmacy.isOpenNow, pharmacy.nextChange ?? null);
  const tone =
    pharmacy.isOpenNow === null ? "text-mute" : pharmacy.isOpenNow ? "text-pharma" : "text-warn";
  const dot =
    pharmacy.isOpenNow === null ? "bg-line" : pharmacy.isOpenNow ? "bg-pharma" : "bg-warn";
  return (
    <span className={`inline-flex items-center gap-1.5 text-[15px] font-semibold ${tone}`}>
      <span className={`inline-block h-2 w-2 rounded-full ${dot}`} aria-hidden="true" />
      {text}
    </span>
  );
}

export function PharmacyList({
  pharmacies,
  onDirections,
  loadingDirectionsId,
  activePharmacyId,
  renderDetails,
}: {
  pharmacies: Pharmacy[];
  onDirections: (pharmacy: Pharmacy) => void;
  loadingDirectionsId: string | null;
  activePharmacyId?: string | null;
  /** Shown under the active pharmacy's row, e.g. its directions. */
  renderDetails?: (pharmacy: Pharmacy) => ReactNode;
}) {
  // Directions can be opened from a map pin; bring that row into view in the list.
  const activeRowRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    activeRowRef.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [activePharmacyId]);

  if (pharmacies.length === 0) {
    return (
      <p className="text-[15px] text-mute" role="status">
        No pharmacies found nearby. Try again from a different location.
      </p>
    );
  }

  return (
    <ol className="divide-y divide-line border-y border-line">
      {pharmacies.map((pharmacy, index) => {
        const isActive = activePharmacyId === pharmacy.id;
        return (
          <li key={pharmacy.id} ref={isActive ? activeRowRef : undefined} className="scroll-mt-4 py-4" data-active={isActive || undefined}>
            <div className="grid grid-cols-[2rem_1fr_auto] gap-x-3">
              <span
                className={`mt-0.5 flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold text-white ${
                  isActive ? "bg-ink" : "bg-pharma"
                }`}
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <div className="min-w-0">
                <p className="text-[17px] font-bold leading-snug text-ink">{pharmacy.name}</p>
                {pharmacy.address && <p className="text-[15px] text-mute">{pharmacy.address}</p>}
                <p className="mt-1.5">
                  <OpenStatus pharmacy={pharmacy} />
                </p>
              </div>
              <div className="flex flex-col items-end justify-between gap-2">
                <span className="text-[17px] font-bold tabular-nums text-ink">{formatDistance(pharmacy.distanceMeters)}</span>
                <button
                  type="button"
                  onClick={() => onDirections(pharmacy)}
                  disabled={loadingDirectionsId === pharmacy.id}
                  aria-expanded={isActive}
                  className={`rounded-md px-3 py-1.5 text-[15px] font-semibold disabled:opacity-60 ${
                    isActive ? "bg-ink text-white" : "border border-pharma text-pharma hover:bg-pharma-soft"
                  }`}
                >
                  {loadingDirectionsId === pharmacy.id ? "Loading…" : "Directions"}
                </button>
              </div>
            </div>
            {isActive && renderDetails?.(pharmacy)}
          </li>
        );
      })}
    </ol>
  );
}
