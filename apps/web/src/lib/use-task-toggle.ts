"use client";

import { useState } from "react";
import { setTaskDone } from "@/lib/tasks";
import type { Task } from "@/lib/types/domain";

/**
 * Completion for a list of tasks. A task ticked off here stays in the list (struck through) until
 * the next load, so a mis-click can be taken back on the spot; unticking restores its old status.
 */
export function useTaskToggle(setTasks: (update: (tasks: Task[]) => Task[]) => void, onError: (message: string) => void) {
  const [previous, setPrevious] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  async function toggle(task: Task) {
    const done = task.status !== "complete";
    setBusyId(task.id);
    // Show the change at once; roll back if the API refuses it.
    setTasks((all) => all.map((t) => (t.id === task.id ? { ...t, status: done ? "complete" : previous[task.id] ?? "inbox" } : t)));
    try {
      const saved = await setTaskDone(task, done, previous[task.id] ?? "inbox");
      if (done) setPrevious((p) => ({ ...p, [task.id]: task.status }));
      setTasks((all) => all.map((t) => (t.id === task.id ? { ...t, ...saved } : t)));
    } catch (error) {
      setTasks((all) => all.map((t) => (t.id === task.id ? task : t)));
      onError(error instanceof Error ? error.message : "That task could not be updated.");
    } finally {
      setBusyId(null);
    }
  }

  return { toggle, busyId };
}
