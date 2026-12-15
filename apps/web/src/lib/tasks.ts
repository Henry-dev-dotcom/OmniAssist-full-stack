import { apiRequest } from "@/lib/api/client";
import type { Task } from "@/lib/types/domain";

/** Statuses that mean the task no longer needs attention. */
const CLOSED = new Set(["complete", "cancelled", "archived"]);
const PRIORITY_RANK: Record<string, number> = { critical: 0, high: 1, normal: 2, low: 3 };

export const isOpen = (task: Task) => !CLOSED.has(task.status);

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export type DueTone = "overdue" | "today" | "upcoming" | null;

/** Where a task's due date falls relative to today, in the browser's time zone. */
export function dueTone(task: Task, now: Date): DueTone {
  if (!task.due_at) return null;
  const due = startOfDay(new Date(task.due_at)).getTime();
  const today = startOfDay(now).getTime();
  return due < today ? "overdue" : due === today ? "today" : "upcoming";
}

export function dueLabel(task: Task, now: Date) {
  const tone = dueTone(task, now);
  if (!tone || !task.due_at) return null;
  if (tone === "today") return "Due today";
  if (tone === "overdue") return `Overdue · ${new Date(task.due_at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`;
  return `Due ${new Date(task.due_at).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}`;
}

/** Overdue first, then due today, then by priority, then by due date. */
export function sortForFocus(tasks: Task[], now: Date) {
  const toneRank = { overdue: 0, today: 1, upcoming: 2 } as const;
  return [...tasks].sort((a, b) => {
    const ta = dueTone(a, now), tb = dueTone(b, now);
    const ra = ta ? toneRank[ta] : 3, rb = tb ? toneRank[tb] : 3;
    if (ra !== rb) return ra - rb;
    const pa = PRIORITY_RANK[a.priority] ?? 2, pb = PRIORITY_RANK[b.priority] ?? 2;
    if (pa !== pb) return pa - pb;
    return (a.due_at ?? "9999").localeCompare(b.due_at ?? "9999");
  });
}

export const statusLabel = (value: string) => value.replaceAll("_", " ");

/** Marks a task complete, or reopens it to the status it had before. */
export async function setTaskDone(task: Task, done: boolean, previousStatus = "inbox") {
  const body = done
    ? { status: "complete", completed_at: new Date().toISOString() }
    : { status: previousStatus === "complete" ? "inbox" : previousStatus, completed_at: null };
  return (await apiRequest<Task>(`/tasks/${task.id}`, { method: "PATCH", body })).data;
}
