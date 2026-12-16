// Internal helpers shared by validations.ts and transformations.ts.
// Not part of the briefing API. All functions are pure.

// ---------------------------------------------------------------------------
// Rounding (R31)
// ---------------------------------------------------------------------------

// Rounds to the given number of decimals. Number.EPSILON fixes floating-point
// cases such as round(1.005, 2), which would otherwise give 1 instead of 1.01.
export function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

// ---------------------------------------------------------------------------
// Dates (R30): always UTC, compared as "YYYY-MM-DD"
// ---------------------------------------------------------------------------

// Returns the "YYYY-MM-DD" part of an ISO 8601 date or datetime.
// Strings in this format can be compared directly with <, > and ===.
export function toDateKey(iso: string): string {
  return iso.slice(0, 10);
}

// True if iso is "YYYY-MM-DD" and the day exists (rejects "2025-02-30").
export function isValidDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return false;
  }
  const year = Number(iso.slice(0, 4));
  const month = Number(iso.slice(5, 7));
  const day = Number(iso.slice(8, 10));
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Formats a UTC Date as "YYYY-MM-DD".
function formatDateUTC(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// Milliseconds since 1970-01-01 at 00:00 UTC for the date part of iso.
export function parseDateUTC(iso: string): number {
  const key = toDateKey(iso);
  const year = Number(key.slice(0, 4));
  const month = Number(key.slice(5, 7));
  const day = Number(key.slice(8, 10));
  return Date.UTC(year, month - 1, day);
}

// Adds n calendar days (n can be negative). Returns "YYYY-MM-DD".
export function addDays(iso: string, n: number): string {
  return formatDateUTC(new Date(parseDateUTC(iso) + n * MS_PER_DAY));
}

// Adds n years. Returns "YYYY-MM-DD".
export function addYears(iso: string, n: number): string {
  const date = new Date(parseDateUTC(iso));
  date.setUTCFullYear(date.getUTCFullYear() + n);
  return formatDateUTC(date);
}

// Calendar days from `from` to `to`. Negative if `to` is earlier.
export function daysBetween(from: string, to: string): number {
  return Math.round((parseDateUTC(to) - parseDateUTC(from)) / MS_PER_DAY);
}

// Today's date in UTC as "YYYY-MM-DD". The only clock read in the package,
// used only as the default value of asOfDate (R28).
export function todayUTC(): string {
  return formatDateUTC(new Date());
}
