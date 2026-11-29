/**
 * Parse an ISO timestamp string, treating timezone-naive strings as UTC.
 */
function parseIsoDate(isoDate: string): Date {
  const normalized = /(?:Z|[+-]\d{2}:\d{2})$/i.test(isoDate) ? isoDate : `${isoDate}Z`;
  return new Date(normalized);
}

/**
 * Format an ISO timestamp into a compact relative time string (e.g., "just now", "5m", "2h", "3d"),
 * falling back to an IST date label after 7 days.
 */
export function formatRelativeTime(isoDate: string): string {
  const timestamp = parseIsoDate(isoDate).getTime();
  if (Number.isNaN(timestamp)) return '';

  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSeconds < 60) return 'just now';

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d`;

  return new Date(timestamp).toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Format an ISO timestamp in IST (Asia/Kolkata) for tooltip display.
 */
export function formatIstDateTime(isoDate: string): string {
  const date = parseIsoDate(isoDate);
  if (Number.isNaN(date.getTime())) return '';

  return `${date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })} IST`;
}

const TAG_COLOR_MAP: Record<string, string> = {
  crush: 'bg-rose-300 text-black dark:bg-rose-500/25 dark:text-rose-300',
  confession: 'bg-amber-300 text-black dark:bg-amber-500/25 dark:text-amber-300',
  hackathon: 'bg-emerald-300 text-black dark:bg-emerald-500/25 dark:text-emerald-300',
  hangout: 'bg-sky-300 text-black dark:bg-sky-500/25 dark:text-sky-300',
  class: 'bg-indigo-300 text-black dark:bg-indigo-500/25 dark:text-indigo-300',
  events: 'bg-teal-300 text-black dark:bg-teal-500/25 dark:text-teal-300',
  'lost-found': 'bg-orange-300 text-black dark:bg-orange-500/25 dark:text-orange-300',
};

const DEFAULT_TAG_COLOR =
  'bg-zinc-200 text-black dark:bg-zinc-800 dark:text-zinc-200';

/**
 * Return high-contrast Neobrutalist Tailwind classes for a feed tag pill.
 */
export function getTagBadgeClass(tag: string): string {
  return TAG_COLOR_MAP[tag] ?? DEFAULT_TAG_COLOR;
}

const CAMPUS_COLOR_MAP: Record<string, string> = {
  bhimtal: 'bg-sky-300 text-black dark:bg-sky-500/25 dark:text-sky-300',
  dehradun: 'bg-orange-300 text-black dark:bg-orange-500/25 dark:text-orange-300',
  haldwani: 'bg-emerald-300 text-black dark:bg-emerald-500/25 dark:text-emerald-300',
};

const DEFAULT_CAMPUS_COLOR =
  'bg-violet-300 text-black dark:bg-violet-500/25 dark:text-violet-300';

/**
 * Return color-coded Tailwind classes for a campus badge (case-insensitive).
 */
export function getCampusBadgeClass(campus?: string | null): string {
  const key = campus?.trim().toLowerCase() ?? '';
  return CAMPUS_COLOR_MAP[key] ?? DEFAULT_CAMPUS_COLOR;
}
