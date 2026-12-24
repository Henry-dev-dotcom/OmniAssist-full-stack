"use client";

import { CheckIcon, ClockIcon } from "@/components/icons";
import { dueLabel, dueTone, statusLabel } from "@/lib/tasks";
import type { Task } from "@/lib/types/domain";

/** One task with a real, keyboard-reachable completion checkbox. */
export function TaskRow({ task, now, done, busy, showStatus, project, onToggle, onDelete }: {
  task: Task;
  now: Date;
  done: boolean;
  busy: boolean;
  showStatus?: boolean;
  /** The project name, shown beside the due date. */
  project?: string;
  onToggle: () => void;
  /** Shows a delete button when given. */
  onDelete?: () => void;
}) {
  const due = dueLabel(task, now);
  const tone = dueTone(task, now);
  return (
    <li data-done={done}>
      <button
        type="button"
        className="task-toggle"
        aria-pressed={done}
        aria-label={done ? `Mark “${task.title}” as not done` : `Mark “${task.title}” as done`}
        onClick={onToggle}
        disabled={busy}
      >
        <span className="task-toggle-box"><CheckIcon /></span>
      </button>
      <div className="task-body">
        <b>{task.title}</b>
        <span className="task-meta">
          {project && <small>{project}</small>}
          {due && <span className="pill" data-tone={done ? undefined : tone ?? undefined}><ClockIcon />{due}</span>}
          {task.priority !== "normal" && <span className="pill" data-tone={task.priority}>{task.priority.charAt(0).toUpperCase() + task.priority.slice(1)} priority</span>}
          {showStatus && !done && <small>{statusLabel(task.status)}</small>}
        </span>
      </div>
      {onDelete && <button type="button" className="task-delete" onClick={onDelete} disabled={busy} aria-label={`Delete “${task.title}”`}>×</button>}
    </li>
  );
}
