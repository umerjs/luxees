import { addDays, startOfDay } from "date-fns";
import type { DateRange } from "react-day-picker";

export interface DateFilter {
  /** Inclusive lower bound (start of day). */
  from: string;
  /** Exclusive upper bound (start of day after the end date) — end date inclusive. */
  toExclusive: string;
}

export function getDateRange(range: DateRange | undefined): DateFilter | null {
  if (!range?.from) return null;

  const from = startOfDay(range.from);
  const end = range.to && range.to > range.from ? range.to : range.from;
  const toExclusive = addDays(startOfDay(end), 1);

  return {
    from: from.toISOString(),
    toExclusive: toExclusive.toISOString(),
  };
}

/**
 * Escapes PostgREST ilike wildcard characters (% _ \) so user search input is
 * treated as a literal. Backslash must be escaped first so it is not consumed
 * when escaping the other characters.
 */
export function sanitizeSearch(term: string): string {
  return term.trim().replace(/[\\%_]/g, "\\$&");
}
