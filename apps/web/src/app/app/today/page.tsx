"use client";
import type { FormEvent } from "react";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { apiRequest, ApiClientError } from "@/lib/api/client";
import type { Task, TimeBlock, Workspace } from "@/lib/types/domain";
import { ArrowRightIcon, CheckIcon, PlusIcon } from "@/components/icons";
import { TaskRow } from "@/components/task-row";
import { dueTone, isOpen, sortForFocus } from "@/lib/tasks";
import { useTaskToggle } from "@/lib/use-task-toggle";
import { useNow } from "@/lib/use-now";

const noSubscribe = () => () => {};
function greeting() {
  const hour = new Date().getHours();
  return hour < 5 ? "Good evening" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}
const serverGreeting = () => "Hello";
const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

function todayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 1);
  return { start, end };
}

export default function TodayPage() {
  const hello = useSyncExternalStore(noSubscribe, greeting, serverGreeting);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [blocks, setBlocks] = useState<TimeBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const { toggle, busyId } = useTaskToggle(setTasks, setError);

  const load = useCallback(async () => {
    try {
      const current = (await apiRequest<Workspace[]>("/workspaces")).data[0] ?? null;
      setWorkspace(current);
      if (!current) return;
      const { start, end } = todayRange();
      const range = `start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(end.toISOString())}`;
      const [taskResult, blockResult] = await Promise.all([
        apiRequest<Task[]>(`/tasks?workspace_id=${current.id}&limit=100`),
        apiRequest<TimeBlock[]>(`/time-blocks?workspace_id=${current.id}&${range}`),
      ]);
      setTasks(taskResult.data.filter(isOpen));
      setBlocks([...blockResult.data].sort((a, b) => a.starts_at.localeCompare(b.starts_at)));
      setError("");
    } catch (caught) {
      setError(caught instanceof ApiClientError ? caught.message : "Connect the API to load your workspace.");
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  async function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspace || !title.trim()) return;
    setAdding(true);
    setError("");
    try {
      const { end } = todayRange();
      end.setMinutes(-1); // 23:59 today, local time
      const created = await apiRequest<Task>("/tasks", {
        method: "POST",
        body: { workspace_id: workspace.id, title: title.trim(), status: "planned", priority: "normal", due_at: end.toISOString() },
      });
      setTasks((all) => [...all, created.data]);
      setTitle("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The task could not be added.");
    } finally {
      setAdding(false);
    }
  }

  const now = useNow();
  const ordered = useMemo(() => (now ? sortForFocus(tasks, now) : tasks), [tasks, now]);
  const open = tasks.filter((t) => t.status !== "complete");
  const dueToday = now ? open.filter((t) => dueTone(t, now) === "today").length : 0;
  const overdue = now ? open.filter((t) => dueTone(t, now) === "overdue").length : 0;
  const doneToday = tasks.length - open.length;
  const nowIso = now?.toISOString() ?? "";
  const nextBlock = blocks.find((b) => b.ends_at > nowIso);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Today</p>
          <h1>{hello}.</h1>
          <p className="page-lede">
            {loading ? "Gathering your tasks and time blocks…"
              : open.length ? `${open.length} open ${open.length === 1 ? "task" : "tasks"}${overdue ? `, ${overdue} overdue` : ""}${nextBlock ? `. Next block: ${nextBlock.title} at ${timeLabel(nextBlock.starts_at)}.` : "."}`
                : "Nothing open. Add the next step below, or plan time in the calendar."}
          </p>
        </div>
      </div>
      {error && <div className="notice notice-error" role="alert">{error}</div>}

      <section className="metric-grid" aria-label="Today at a glance" aria-busy={loading}>
        <article className="metric-card"><span className="metric-label">Open tasks</span><strong>{loading ? "–" : open.length}</strong><small>{doneToday ? `${doneToday} ticked off just now` : "Across every project"}</small></article>
        <article className="metric-card metric-card-accent"><span className="metric-label">Due today</span><strong>{loading ? "–" : dueToday + overdue}</strong><small>{overdue ? `${overdue} already overdue` : "Including anything overdue"}</small></article>
        <article className="metric-card"><span className="metric-label">Time blocks today</span><strong>{loading ? "–" : blocks.length}</strong><small>{nextBlock ? `Next at ${timeLabel(nextBlock.starts_at)}` : "Protected time for focused work"}</small></article>
      </section>

      <div className="content-grid">
        <section className="panel" aria-labelledby="next-action">
          <div className="panel-heading">
            <div><p className="eyebrow">Next actions</p><h2 id="next-action" tabIndex={-1}>Tasks in focus</h2></div>
            <Link className="text-link" href="/app/projects">All projects<ArrowRightIcon /></Link>
          </div>
          <form className="quick-add" onSubmit={(e) => void addTask(e)}>
            <label className="sr-only" htmlFor="quick-task">New task due today</label>
            <input id="quick-task" placeholder="Add a task due today" maxLength={240} value={title} onChange={(e) => setTitle(e.target.value)} disabled={!workspace} />
            <button className="button button-primary" type="submit" disabled={!workspace || adding || !title.trim()} aria-busy={adding}><PlusIcon />{adding ? "Adding…" : "Add task"}</button>
          </form>
          {loading ? (
            <div aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className="skeleton skeleton-block" />)}</div>
          ) : ordered.length ? (
            <ul className="task-list">
              {ordered.slice(0, 12).map((task) => (
                <TaskRow key={task.id} task={task} now={now ?? new Date(0)} done={task.status === "complete"} busy={busyId === task.id} onToggle={() => void toggle(task)} />
              ))}
            </ul>
          ) : (
            <div className="empty-state">
              <span className="empty-icon" aria-hidden="true"><CheckIcon /></span>
              <h3>No open tasks.</h3>
              <p>Write the smallest next step above. It lands here, due today.</p>
            </div>
          )}
          {ordered.length > 12 && <p className="inline-note">{ordered.length - 12} more in <Link href="/app/projects">Projects</Link>.</p>}
        </section>

        <aside className="panel panel-tinted" aria-labelledby="schedule-title">
          <p className="eyebrow">Schedule</p>
          <h2 id="schedule-title">Today’s time blocks</h2>
          {loading ? (
            <div aria-hidden="true">{[0, 1].map((i) => <span key={i} className="skeleton skeleton-block" />)}</div>
          ) : blocks.length ? (
            <ul className="schedule-list">
              {blocks.map((block) => (
                <li key={block.id} data-category={block.category.toLowerCase()} data-past={block.ends_at < nowIso}>
                  <time dateTime={block.starts_at}>{timeLabel(block.starts_at)}</time>
                  <div><b>{block.title}</b><small>{block.category} · until {timeLabel(block.ends_at)}</small></div>
                </li>
              ))}
            </ul>
          ) : (
            <p>No time blocked yet today. Protect an hour for the work that needs quiet.</p>
          )}
          <Link className="text-link" href="/app/calendar">Open the calendar<ArrowRightIcon /></Link>
        </aside>
      </div>
    </div>
  );
}
