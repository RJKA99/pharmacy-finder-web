/** Formats a distance in meters the way a user expects to read it: "350 m" or "1.2 km". */
export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

/** Formats a walking duration in seconds as "8 min" (rounded up, minimum 1 min). */
export function formatDuration(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  return `${minutes} min`;
}

const TIME_ZONE = "Europe/Helsinki";

function helsinkiDayKey(date: Date): string {
  return date.toLocaleDateString("en-CA", { timeZone: TIME_ZONE });
}

/** "21:00", "21:00 tomorrow" or "09:00 Mon", in Finnish time. */
export function formatChangeTime(change: Date, now: Date): string {
  const time = change.toLocaleTimeString("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit" });
  const today = helsinkiDayKey(now);
  const tomorrow = helsinkiDayKey(new Date(now.getTime() + 24 * 60 * 60 * 1000));
  const day = helsinkiDayKey(change);
  if (day === today) return time;
  if (day === tomorrow) return `${time} tomorrow`;
  const weekday = change.toLocaleDateString("en-GB", { timeZone: TIME_ZONE, weekday: "short" });
  return `${time} ${weekday}`;
}

/** One line a person can act on: "Open until 21:00", "Closed, opens 09:00 tomorrow", "Hours unknown". */
export function describeOpenStatus(isOpenNow: boolean | null, nextChange: string | null, now = new Date()): string {
  if (isOpenNow === null) return "Hours unknown";
  const change = nextChange ? new Date(nextChange) : null;
  if (isOpenNow) return change ? `Open until ${formatChangeTime(change, now)}` : "Open now";
  return change ? `Closed, opens ${formatChangeTime(change, now)}` : "Closed now";
}

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Escapes text for safe interpolation into an HTML string (e.g. a Leaflet popup). */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);
}
