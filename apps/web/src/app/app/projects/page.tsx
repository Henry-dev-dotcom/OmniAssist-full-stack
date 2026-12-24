"use client";
import type { FormEvent } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiRequest } from "@/lib/api/client";
import type { Project, Task, Workspace } from "@/lib/types/domain";
import { CheckIcon, PlusIcon, ProjectsIcon } from "@/components/icons";
import { TaskRow } from "@/components/task-row";
import { UndoBar } from "@/components/undo-bar";
import { humanize } from "@/lib/format";
import { isOpen, sortForFocus, statusLabel } from "@/lib/tasks";
import { useTaskToggle } from "@/lib/use-task-toggle";
import { useNow } from "@/lib/use-now";

const INBOX_LIMIT = 10;
const PROJECT_STATUSES = ["planned", "in_progress", "on_hold", "complete"] as const;

export default function ProjectsPage() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  // Which tasks were open when the page loaded. A task ticked or unticked here stays in its list until the next load.
  const [openAtLoad, setOpenAtLoad] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskProject, setTaskProject] = useState("");
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useState<"project" | "task" | "change" | null>(null);
  const [error, setError] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [undo, setUndo] = useState<{ message: string; run: () => Promise<void> } | null>(null);
  const { toggle, busyId } = useTaskToggle(setTasks, setError);

  const load = useCallback(async () => {
    try {
      const ws = (await apiRequest<Workspace[]>("/workspaces")).data[0] ?? null;
      setWorkspace(ws);
      if (ws) {
        const [p, t] = await Promise.all([
          apiRequest<Project[]>(`/projects?workspace_id=${ws.id}`),
          apiRequest<Task[]>(`/tasks?workspace_id=${ws.id}&limit=100`),
        ]);
        setProjects(p.data);
        setTasks(t.data);
        setOpenAtLoad(new Set(t.data.filter(isOpen).map((task) => task.id)));
      }
    } catch {
      setError("Connect the API to manage your projects.");
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  /** Runs one change, reloads, and reports a failure in the page. Resolves true on success. */
  async function act(kind: "project" | "task" | "change", work: () => Promise<unknown>, fallback: string) {
    setError("");
    setBusy(kind);
    try {
      await work();
      await load();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : fallback);
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function addProject(e: FormEvent) {
    e.preventDefault();
    if (!workspace || !name.trim()) return;
    const body = { workspace_id: workspace.id, name: name.trim(), category: "personal", status: "in_progress", progress_mode: "manual", progress_value: 0 };
    if (await act("project", () => apiRequest("/projects", { method: "POST", body }), "The project could not be added.")) setName("");
  }

  async function updateProject(project: Project, changes: Record<string, unknown>) {
    await act("change", () => apiRequest(`/projects/${project.id}`, { method: "PATCH", body: changes }), "The project could not be updated.");
  }

  async function rename(e: FormEvent) {
    e.preventDefault();
    if (!renaming?.name.trim()) return;
    const project = projects.find((p) => p.id === renaming.id);
    if (project) await updateProject(project, { name: renaming.name.trim() });
    setRenaming(null);
  }

  async function deleteProject(project: Project) {
    const linked = tasks.filter((t) => t.project_id === project.id && isOpen(t)).length;
    const extra = linked ? ` Its ${linked} open task${linked === 1 ? "" : "s"} stay in your task list.` : "";
    if (!window.confirm(`Delete the project “${project.name}”?${extra} This cannot be undone.`)) return;
    await act("change", () => apiRequest(`/projects/${project.id}`, { method: "DELETE" }), "The project could not be deleted.");
  }

  async function addTask(e: FormEvent) {
    e.preventDefault();
    if (!workspace || !taskTitle.trim()) return;
    const body = { workspace_id: workspace.id, project_id: taskProject || null, title: taskTitle.trim(), status: "inbox", priority: "normal" };
    if (await act("task", () => apiRequest("/tasks", { method: "POST", body }), "The task could not be added.")) setTaskTitle("");
  }

  async function deleteTask(task: Task) {
    if (!workspace) return;
    if (await act("change", () => apiRequest(`/tasks/${task.id}`, { method: "DELETE" }), "The task could not be deleted.")) {
      // A deleted task cannot be revived, so undo adds it back as a new task with the same details.
      const body = { workspace_id: workspace.id, project_id: task.project_id ?? null, title: task.title, description: task.description ?? null, status: task.status, priority: task.priority, due_at: task.due_at ?? null };
      setUndo({
        message: `“${task.title}” deleted.`,
        run: async () => { await act("change", () => apiRequest("/tasks", { method: "POST", body }), "The task could not be restored."); },
      });
    }
  }

  async function runUndo() {
    if (!undo) return;
    await undo.run();
    setUndo(null);
  }

  const now = useNow();
  const active = useMemo(() => tasks.filter((t) => openAtLoad.has(t.id)), [tasks, openAtLoad]);
  const finished = tasks.filter((t) => !openAtLoad.has(t.id) && t.status !== "cancelled" && t.status !== "archived");
  const ordered = useMemo(() => (now ? sortForFocus(active, now) : active), [active, now]);
  const openCount = active.filter((t) => t.status !== "complete").length;
  const visible = showAll ? ordered : ordered.slice(0, INBOX_LIMIT);
  const projectName = (task: Task) => projects.find((p) => p.id === task.project_id)?.name;
  const openFor = (id: string) => tasks.filter((t) => t.project_id === id && isOpen(t)).length;
  const row = (task: Task) => (
    <TaskRow key={task.id} task={task} now={now ?? new Date(0)} showStatus project={projectName(task)} done={task.status === "complete"}
      busy={busyId === task.id || busy === "change"} onToggle={() => void toggle(task)} onDelete={() => void deleteTask(task)} />
  );

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Projects</p>
          <h1>Projects and next actions</h1>
          <p className="page-lede">Each project keeps its progress beside the tasks that move it. Tick a task off and it drops out of Today.</p>
        </div>
      </div>
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      <div className="content-grid projects-grid">
        <section className="panel" aria-labelledby="projects-title" aria-busy={loading}>
          <div className="panel-heading">
            <div><p className="eyebrow">Active projects</p><h2 id="projects-title">{loading ? "Projects" : projects.length ? `${projects.length} ${projects.length === 1 ? "project" : "projects"}` : "Your first project"}</h2></div>
          </div>
          <div className="project-list">
            {loading && [0, 1].map((i) => <span key={i} className="skeleton" style={{ height: "9rem" }} aria-hidden="true" />)}
            {!loading && projects.map((project) => {
              const progress = Math.round(Number(project.progress_value ?? 0));
              const count = openFor(project.id);
              return (
                <article className="project-card" key={project.id}>
                  <div className="project-card-top"><span className="project-dot" aria-hidden="true" /><span className="status-badge">{statusLabel(project.status)}</span></div>
                  {renaming?.id === project.id ? (
                    <form className="project-rename" onSubmit={(e) => void rename(e)}>
                      <label className="sr-only" htmlFor={`rename-${project.id}`}>Project name</label>
                      <input id={`rename-${project.id}`} autoFocus required maxLength={240} value={renaming.name} onChange={(e) => setRenaming({ id: project.id, name: e.target.value })} onKeyDown={(e) => { if (e.key === "Escape") setRenaming(null); }} />
                      <button className="button button-primary" disabled={busy !== null}>Save</button>
                      <button className="button button-secondary" type="button" onClick={() => setRenaming(null)}>Cancel</button>
                    </form>
                  ) : <h3>{project.name}</h3>}
                  <p>{project.description || (count ? `${count} open task${count === 1 ? "" : "s"}.` : "No open tasks. Add the next useful step.")}</p>
                  <div className="progress-track" role="img" aria-label={`${progress}% complete`}><span style={{ width: `${progress}%` }} /></div>
                  <small>{progress}% complete</small>
                  <div className="project-actions">
                    <label className="sr-only" htmlFor={`status-${project.id}`}>Status of {project.name}</label>
                    <select id={`status-${project.id}`} value={project.status} disabled={busy !== null} onChange={(e) => void updateProject(project, { status: e.target.value, ...(e.target.value === "complete" ? { progress_value: 100 } : {}) })}>
                      {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
                      {!PROJECT_STATUSES.includes(project.status as (typeof PROJECT_STATUSES)[number]) && <option value={project.status}>{humanize(project.status)}</option>}
                    </select>
                    <button className="text-button" type="button" onClick={() => setRenaming({ id: project.id, name: project.name })} aria-label={`Rename ${project.name}`}>Rename</button>
                    <button className="text-button danger-text" type="button" onClick={() => void deleteProject(project)} disabled={busy !== null} aria-label={`Delete ${project.name}`}>Delete</button>
                  </div>
                </article>
              );
            })}
            {!loading && !projects.length && (
              <div className="empty-state">
                <span className="empty-icon" aria-hidden="true"><ProjectsIcon /></span>
                <h3>No projects yet.</h3>
                <p>Name a piece of work you want to keep moving: a thesis chapter, a paper, an application.</p>
              </div>
            )}
          </div>
          <label className="field-label" htmlFor="project-name">New project</label>
          <form className="inline-form" onSubmit={addProject}>
            <input id="project-name" placeholder="e.g. Chapter 3: Methods" maxLength={240} value={name} onChange={(e) => setName(e.target.value)} disabled={!workspace} />
            <button className="button button-primary" disabled={!workspace || busy === "project" || !name.trim()} aria-busy={busy === "project"}><PlusIcon />{busy === "project" ? "Adding…" : "Add project"}</button>
          </form>
        </section>

        <section className="panel" aria-labelledby="inbox-title" aria-busy={loading}>
          <div className="panel-heading">
            <div><p className="eyebrow">Task inbox</p><h2 id="inbox-title">{loading ? "Next actions" : `${openCount} open ${openCount === 1 ? "task" : "tasks"}`}</h2></div>
          </div>
          {loading ? (
            <div aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className="skeleton skeleton-block" />)}</div>
          ) : ordered.length ? (
            <ul className="task-list compact">{visible.map(row)}</ul>
          ) : (
            <div className="empty-state">
              <span className="empty-icon" aria-hidden="true"><CheckIcon /></span>
              <h3>Inbox clear.</h3>
              <p>Capture the next action below before it slips.</p>
            </div>
          )}
          {ordered.length > INBOX_LIMIT && (
            <button className="text-button" type="button" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll}>
              {showAll ? "Show fewer tasks" : `Show all ${ordered.length} tasks`}
            </button>
          )}
          <label className="field-label" htmlFor="task-title">New task</label>
          <form className="inline-form" onSubmit={addTask}>
            <input id="task-title" placeholder="e.g. Email supervisor the draft" maxLength={240} value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} disabled={!workspace} />
            {projects.length > 0 && (
              <>
                <label className="sr-only" htmlFor="task-project">Project</label>
                <select id="task-project" value={taskProject} onChange={(e) => setTaskProject(e.target.value)}>
                  <option value="">No project</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </>
            )}
            <button className="button button-secondary" disabled={!workspace || busy === "task" || !taskTitle.trim()} aria-busy={busy === "task"}><PlusIcon />{busy === "task" ? "Adding…" : "Add task"}</button>
          </form>
          {finished.length > 0 && (
            <div className="done-tasks">
              <button type="button" className="text-button" aria-expanded={showDone} onClick={() => setShowDone((v) => !v)}>
                {showDone ? "Hide" : "Show"} {finished.length} completed
              </button>
              {showDone && <ul className="task-list compact">{finished.map(row)}</ul>}
            </div>
          )}
        </section>
      </div>
      {undo && <UndoBar message={undo.message} busy={busy !== null} onUndo={() => void runUndo()} onDismiss={() => setUndo(null)} />}
    </div>
  );
}
