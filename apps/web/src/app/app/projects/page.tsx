"use client";
import type { FormEvent } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiRequest } from "@/lib/api/client";
import type { Project, Task, Workspace } from "@/lib/types/domain";
import { CheckIcon, PlusIcon, ProjectsIcon } from "@/components/icons";
import { TaskRow } from "@/components/task-row";
import { isOpen, sortForFocus, statusLabel } from "@/lib/tasks";
import { useTaskToggle } from "@/lib/use-task-toggle";
import { useNow } from "@/lib/use-now";

const INBOX_LIMIT = 10;

export default function ProjectsPage() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [busy, setBusy] = useState<"project" | "task" | null>(null);
  const [error, setError] = useState("");
  const [showAll, setShowAll] = useState(false);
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
        setTasks(t.data.filter(isOpen));
      }
    } catch {
      setError("Connect the API to manage your projects.");
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  async function addProject(e: FormEvent) {
    e.preventDefault();
    if (!workspace || !name.trim()) return;
    setError("");
    setBusy("project");
    try {
      const created = await apiRequest<Project>("/projects", { method: "POST", body: { workspace_id: workspace.id, name: name.trim(), category: "personal", status: "in_progress", progress_mode: "manual", progress_value: 0 } });
      setProjects((all) => [...all, created.data]);
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The project could not be added.");
    } finally {
      setBusy(null);
    }
  }

  async function addTask(e: FormEvent) {
    e.preventDefault();
    if (!workspace || !taskTitle.trim()) return;
    setError("");
    setBusy("task");
    try {
      const created = await apiRequest<Task>("/tasks", { method: "POST", body: { workspace_id: workspace.id, title: taskTitle.trim(), status: "inbox", priority: "normal" } });
      setTasks((all) => [...all, created.data]);
      setTaskTitle("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The task could not be added.");
    } finally {
      setBusy(null);
    }
  }

  const now = useNow();
  const ordered = useMemo(() => (now ? sortForFocus(tasks, now) : tasks), [tasks, now]);
  const openCount = tasks.filter((t) => t.status !== "complete").length;
  const visible = showAll ? ordered : ordered.slice(0, INBOX_LIMIT);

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
            <div><p className="eyebrow">Active projects</p><h2 id="projects-title">{loading ? "Projects" : projects.length ? `${projects.length} in progress` : "Your first project"}</h2></div>
          </div>
          <div className="project-list">
            {loading && [0, 1].map((i) => <span key={i} className="skeleton" style={{ height: "9rem" }} aria-hidden="true" />)}
            {!loading && projects.map((project) => {
              const progress = Math.round(Number(project.progress_value ?? 0));
              return (
                <article className="project-card" key={project.id}>
                  <div className="project-card-top"><span className="project-dot" aria-hidden="true" /><span className="status-badge">{statusLabel(project.status)}</span></div>
                  <h3>{project.name}</h3>
                  <p>{project.description || "No description yet."}</p>
                  <div className="progress-track" role="img" aria-label={`${progress}% complete`}><span style={{ width: `${progress}%` }} /></div>
                  <small>{progress}% complete</small>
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
            <ul className="task-list compact">
              {visible.map((task) => (
                <TaskRow key={task.id} task={task} now={now ?? new Date(0)} showStatus done={task.status === "complete"} busy={busyId === task.id} onToggle={() => void toggle(task)} />
              ))}
            </ul>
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
            <button className="button button-secondary" disabled={!workspace || busy === "task" || !taskTitle.trim()} aria-busy={busy === "task"}><PlusIcon />{busy === "task" ? "Adding…" : "Add task"}</button>
          </form>
        </section>
      </div>
    </div>
  );
}
