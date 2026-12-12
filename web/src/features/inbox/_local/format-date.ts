// Local until the lead adds a date formatter to @shared/format (REQ-inbox-01).

const formatter = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** A `YYYY-MM-DD` date as "20 Jan 2027". An unreadable value is returned as it is. */
export function formatDate(date: string): string {
  const ms = Date.parse(`${date}T00:00:00.000Z`);
  return Number.isNaN(ms) ? date : formatter.format(ms);
}
