import { formatDistance, formatDuration } from "@/lib/format";
import type { DirectionsResult, TravelMode } from "@/lib/types";

const TRAVEL_MODES: TravelMode[] = ["foot", "bike", "car"];
const MODE_LABELS: Record<TravelMode, string> = { foot: "Walking", bike: "Cycling", car: "Driving" };

export function DirectionsPanel({
  pharmacyName,
  directions,
  mode,
  onModeChange,
  onClose,
}: {
  pharmacyName: string;
  directions: DirectionsResult;
  mode: TravelMode;
  onModeChange: (mode: TravelMode) => void;
  onClose: () => void;
}) {
  const selected = directions[mode];

  return (
    <section className="mt-4 ml-[2.75rem] rounded-md bg-pharma-soft p-4" aria-label={`Directions to ${pharmacyName}`}>
      <div className="flex items-start justify-between gap-4">
        <p className="font-bold text-ink">Directions to {pharmacyName}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close directions"
          className="text-[15px] font-semibold text-mute underline underline-offset-2 hover:text-ink"
        >
          Close
        </button>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2" role="tablist" aria-label="Travel mode">
        {TRAVEL_MODES.map((candidateMode) => {
          const result = directions[candidateMode];
          const isSelected = mode === candidateMode;
          return (
            <button
              key={candidateMode}
              type="button"
              role="tab"
              aria-selected={isSelected}
              disabled={!result}
              onClick={() => onModeChange(candidateMode)}
              className={`rounded-md px-2.5 py-2 text-left disabled:cursor-not-allowed disabled:opacity-50 ${
                isSelected ? "bg-ink text-white" : "bg-white text-ink hover:bg-paper"
              }`}
            >
              <span className="block text-sm font-semibold">{MODE_LABELS[candidateMode]}</span>
              <span className="block text-[17px] font-bold tabular-nums">
                {result ? formatDuration(result.durationSeconds) : "–"}
              </span>
              <span className={`block text-sm ${isSelected ? "text-white/75" : "text-mute"}`}>
                {result ? formatDistance(result.distanceMeters) : "Unavailable"}
              </span>
            </button>
          );
        })}
      </div>

      {selected ? (
        <>
          {selected.isOpenOnArrival === false && (
            <p role="alert" className="mt-3 rounded-md bg-warn-soft px-3 py-2 text-[15px] font-semibold text-warn">
              Heads up: this pharmacy may be closed by the time you arrive.
            </p>
          )}

          {selected.steps.length > 0 && (
            <details className="mt-3 text-[15px]">
              <summary className="cursor-pointer font-semibold text-ink">
                {selected.steps.length === 1 ? "Show 1 step" : `Show ${selected.steps.length} steps`}
              </summary>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-ink">
                {selected.steps.map((step, index) => (
                  <li key={index}>
                    {step.instruction} <span className="text-mute">({formatDistance(step.distanceMeters)})</span>
                  </li>
                ))}
              </ol>
            </details>
          )}
        </>
      ) : (
        <p className="mt-3 text-[15px] text-mute">{MODE_LABELS[mode]} directions aren&apos;t available right now.</p>
      )}
    </section>
  );
}
