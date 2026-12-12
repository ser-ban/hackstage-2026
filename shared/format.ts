// Display formatting (docs/07-design.md section 2, docs/04-contracts.md sections 1 and 6). Pure code.

const MINUS = "−";

function group(n: number): string {
  return Math.trunc(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** Euro sign, en-GB grouping, no decimals for whole euros, two otherwise: "€4,000", "€82.50", "−€90". */
export function formatEur(cents: number): string {
  const abs = Math.abs(Math.round(cents));
  const euros = Math.floor(abs / 100);
  const rest = abs % 100;
  const body = rest === 0 ? group(euros) : `${group(euros)}.${rest.toString().padStart(2, "0")}`;
  return `${cents < 0 ? MINUS : ""}€${body}`;
}

/** A grouped integer: "1,187,400". */
export function formatCount(n: number): string {
  const rounded = Math.round(n);
  return `${rounded < 0 ? MINUS : ""}${group(Math.abs(rounded))}`;
}

/** Short follower counts: "950", "48k", "205k", "1.2M". */
export function compactFollowers(n: number): string {
  if (n < 1_000) return String(Math.round(n));
  if (n < 999_500) return `${Math.round(n / 1_000)}k`;
  const millions = Math.round(n / 100_000) / 10;
  return `${Number.isInteger(millions) ? millions.toFixed(0) : millions.toFixed(1)}M`;
}

/** "just now", "5 min ago", "2 h ago", "3 d ago". `now` is injectable for tests. */
export function relativeTime(iso: string, now: number = Date.now()): string {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return "";
  const seconds = Math.max(0, Math.floor((now - then) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.floor(hours / 24)} d ago`;
}

const DELIVERABLE_WORDS: Record<string, { one: string; many: string }> = {
  tiktok_video: { one: "TikTok video", many: "TikTok videos" },
  ig_reel: { one: "Instagram reel", many: "Instagram reels" },
  yt_integration: { one: "YouTube integration", many: "YouTube integrations" },
};

/** "TikTok video" without a quantity; "1 TikTok video", "3 TikTok videos" with one. */
export function deliverableLabel(type: string, qty?: number): string {
  const words = DELIVERABLE_WORDS[type] ?? { one: type, many: type };
  if (qty === undefined) return words.one;
  return `${qty} ${qty === 1 ? words.one : words.many}`;
}

/** Text comparison form: Unicode NFD, combining marks stripped, lowercase. */
export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * A calendar date for display: "2027-01-20" or a full ISO timestamp gives "20 Jan 2027".
 * Read in UTC, so the day never shifts with the viewer's time zone. Returns the input
 * unchanged when it is not a date.
 */
export function formatDate(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
