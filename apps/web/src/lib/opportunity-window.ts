import { daysUntil } from "@/lib/scholarships/types";

/** Whether an opportunity can still be applied for, worked out from its deadline. */
export type WindowState = "open" | "closing" | "closed" | "rolling" | "unknown";
export type AvailabilityFilter = "" | "open" | "closing" | "closed";

export type OpportunityWindow = { state: WindowState; label: string; detail: string };

/** Days left at which an open opportunity counts as closing soon. */
export const CLOSING_SOON_DAYS = 14;

const dateLabel = (iso: string) =>
  new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso));

/**
 * A deadline is a calendar date, so an opportunity stays open through the whole of that day and
 * closes the day after. Computed from the browser clock on every render, so a card turns Closed by
 * itself once its date passes; nothing needs to be edited.
 * `deadlineType` is the grant tracker's note on the date (Confirmed, Projected, Rolling, Closed…).
 */
export function opportunityWindow(deadlineAt: string | null, now: Date, deadlineType?: string | null): OpportunityWindow {
  const type = (deadlineType ?? "").toLowerCase();
  if (type === "closed") return { state: "closed", label: "Closed", detail: deadlineAt ? `Closed after ${dateLabel(deadlineAt)}` : "Marked closed" };
  if (!deadlineAt) {
    if (type === "rolling") return { state: "rolling", label: "Rolling", detail: "Applications accepted any time" };
    return { state: "unknown", label: "No deadline", detail: type && type !== "confirmed" ? deadlineType ?? "" : "No deadline set" };
  }
  const days = daysUntil(deadlineAt, now) ?? 0;
  const tentative = type === "projected" || type === "unverified" ? ` (${type})` : "";
  if (days < 0) return { state: "closed", label: "Closed", detail: `Deadline was ${dateLabel(deadlineAt)}${tentative}` };
  if (days === 0) return { state: "closing", label: "Closes today", detail: `Deadline ${dateLabel(deadlineAt)}${tentative}` };
  if (days <= CLOSING_SOON_DAYS) return { state: "closing", label: `Closes in ${days} day${days === 1 ? "" : "s"}`, detail: `Deadline ${dateLabel(deadlineAt)}${tentative}` };
  return { state: "open", label: "Open", detail: `${days} days left · ${dateLabel(deadlineAt)}${tentative}` };
}

/** Rolling counts as open; an opportunity with no deadline matches only "All". */
export function matchesAvailability(state: WindowState, filter: AvailabilityFilter) {
  if (!filter) return true;
  if (filter === "open") return state === "open" || state === "closing" || state === "rolling";
  return state === filter;
}

export const AVAILABILITY_OPTIONS: { value: AvailabilityFilter; label: string }[] = [
  { value: "", label: "Open and closed" },
  { value: "open", label: "Open now" },
  { value: "closing", label: `Closing within ${CLOSING_SOON_DAYS} days` },
  { value: "closed", label: "Closed" },
];
