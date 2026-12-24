/*
  Landing page. Kind: software (a planner app for postgraduate researchers).
  Plan: hero (product UI in an app frame) · funding (grant and scholarship tracker UI) ·
  research (review board UI) · planning details (four cards) · close · footer.
  Motion: the hero enters once on load; buttons step and press; card rows answer the pointer.
  Every mock below is live HTML built from the app's own screens, not a picture.
*/
import Link from "next/link";
import "./landing.css";
import { OmniAssistMark } from "@/components/brand/omniassist-mark";
import {
  ArrowRightIcon, CalendarIcon, CheckIcon, ClockIcon, GrantsIcon, MilestonesIcon, ProjectsIcon,
  ResearchIcon, ScholarshipsIcon, TodayIcon,
} from "@/components/icons";

const sideNav = [
  { label: "Today", Icon: TodayIcon, active: true },
  { label: "Projects", Icon: ProjectsIcon },
  { label: "Grants", Icon: GrantsIcon },
  { label: "Scholarships", Icon: ScholarshipsIcon },
  { label: "Calendar", Icon: CalendarIcon },
  { label: "Milestones", Icon: MilestonesIcon },
  { label: "Research", Icon: ResearchIcon },
];

const mockTasks = [
  { title: "Send chapter 2 draft to supervisor", meta: "Overdue · 12 Dec", tone: "overdue", done: false },
  { title: "Screen 40 abstracts for the scoping review", meta: "Due today", tone: "today", done: false },
  { title: "Book the ethics committee slot", meta: "Due today", tone: "today", done: true },
  { title: "Rerun the mixed-effects model in R", meta: "Due Thu 18 Dec", tone: "", done: false },
];

const mockBlocks = [
  { time: "9:00", title: "Writing: methods section", kind: "Focus" },
  { time: "13:30", title: "Lab meeting", kind: "Meeting", meeting: true },
  { time: "16:00", title: "Read two papers", kind: "Study" },
];

const stages = [
  { name: "Protocol", items: ["Search strings v3"] },
  { name: "Screening", items: ["Agyeman 2024", "Lindqvist 2023", "Mensah 2025"] },
  { name: "Full text", items: ["Haddad 2022", "Tanaka 2024"] },
  { name: "Extraction", items: ["Moreau 2021"] },
  { name: "Synthesis", items: [] as string[] },
];

const details = [
  { Icon: CalendarIcon, title: "Flags overlapping time blocks", body: "Plan the week in blocks for focus, study and meetings. A clash is pointed out, never refused." },
  { Icon: ClockIcon, title: "Reminds you before deadlines", body: "Set a reminder on any grant, scholarship, milestone or block, with quiet hours you choose." },
  { Icon: CheckIcon, title: "Installs and opens offline", body: "Add it to your phone or laptop like an app. Unsaved experiment drafts survive a reload." },
  { Icon: ArrowRightIcon, title: "Exports everything you add", body: "Download your workspace as JSON or CSV whenever you want, and delete the account in one step." },
];

export default function Home() {
  return (
    <div className="lp">
      <a className="skip-link" href="#main-content">Skip to main content</a>

      <header className="lp-nav">
        <div className="lp-wrap lp-nav-row">
          <Link className="lp-brand" href="/" aria-label="OmniAssist home">
            <span className="brand-symbol" aria-hidden="true"><OmniAssistMark /></span>
            <span>OmniAssist</span>
          </Link>
          <nav className="lp-links" aria-label="Page sections">
            <a href="#funding">Funding</a>
            <a href="#research">Research</a>
            <a href="#planning">Planning</a>
          </nav>
          <div className="lp-nav-actions">
            <Link className="lp-text-link" href="/signin">Sign in</Link>
            <Link className="button button-primary lp-nav-cta" href="/signup">Create an account</Link>
          </div>
        </div>
      </header>

      <main id="main-content">
        <section className="lp-hero" aria-labelledby="hero-title" data-enter>
          <div className="lp-wrap lp-hero-grid">
            <div className="lp-hero-copy">
              <p className="eyebrow lp-enter" style={{ "--d": "0ms" } as React.CSSProperties}>7 tools in one installable app</p>
              <h1 id="hero-title" className="lp-enter" style={{ "--d": "80ms" } as React.CSSProperties}>
                The planner for <em>postgraduate researchers</em>
              </h1>
              <p className="lp-lead lp-enter" style={{ "--d": "200ms" } as React.CSSProperties}>
                Plan today’s tasks and time blocks, track grant and scholarship deadlines, and move a literature
                review from protocol to synthesis, all in one workspace.
              </p>
              <div className="lp-actions lp-enter" style={{ "--d": "300ms" } as React.CSSProperties}>
                <Link className="button button-primary lp-btn-lg" href="/signup">Create an account<ArrowRightIcon /></Link>
                <Link className="button button-secondary lp-btn-lg" href="/signin">Sign in</Link>
              </div>
            </div>

            <div className="lp-frame lp-enter lp-enter-visual" style={{ "--d": "260ms" } as React.CSSProperties} aria-label="The Today screen in OmniAssist" role="img">
              <div className="lp-frame-bar" aria-hidden="true"><i /><i /><i /><span>omniassist / today</span></div>
              <div className="lp-app" aria-hidden="true">
                <aside className="lp-app-side">
                  <span className="lp-app-brand"><span className="brand-symbol"><OmniAssistMark /></span>OmniAssist</span>
                  {sideNav.map(({ label, Icon, active }) => (
                    <span key={label} className={`lp-app-nav ${active ? "is-active" : ""}`}><Icon />{label}</span>
                  ))}
                </aside>
                <div className="lp-app-main">
                  <p className="lp-app-eyebrow">Today</p>
                  <p className="lp-app-title">Good morning.</p>
                  <div className="lp-app-metrics">
                    <span><small>Open tasks</small><b>6</b></span>
                    <span className="is-accent"><small>Due today</small><b>3</b></span>
                    <span><small>Time blocks</small><b>3</b></span>
                  </div>
                  <div className="lp-app-cols">
                    <div className="lp-app-card">
                      <p className="lp-app-card-title">Tasks in focus</p>
                      <ul className="lp-app-tasks">
                        {mockTasks.map((task) => (
                          <li key={task.title} data-done={task.done}>
                            <span className="lp-app-check">{task.done && <CheckIcon />}</span>
                            <span><b>{task.title}</b><em data-tone={task.tone}>{task.meta}</em></span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="lp-app-card is-tinted">
                      <p className="lp-app-card-title">Today’s time blocks</p>
                      <ul className="lp-app-blocks">
                        {mockBlocks.map((block) => (
                          <li key={block.title} data-meeting={block.meeting ?? false}><time>{block.time}</time><span><b>{block.title}</b><small>{block.kind}</small></span></li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="lp-section" id="funding" aria-labelledby="funding-title">
          <div className="lp-wrap lp-split">
            <div className="lp-section-copy">
              <p className="eyebrow">Funding</p>
              <h2 id="funding-title">Grant and scholarship deadlines in one tracker</h2>
              <p>Save each opportunity with its funder, amount, eligibility and deadline. Applications keep a document checklist, so you can see what is still missing before you submit.</p>
              <ul className="lp-ticks">
                <li><CheckIcon />Sections for each funding route</li>
                <li><CheckIcon />Scholarship lists import and export as CSV</li>
                <li><CheckIcon />Reminders a day, 3 days or a week before</li>
              </ul>
            </div>
            <div className="lp-panel" aria-hidden="true">
              <div className="lp-panel-head"><b>Scholarship applications</b><span className="lp-chip">4 open</span></div>
              {[
                { name: "Doctoral research scholarship", org: "University graduate school", due: "Due 9 Jan", pct: 75, steps: [["Transcript", 1], ["Two references", 1], ["Research proposal", 0]] },
                { name: "Travel grant for a conference", org: "Learned society", due: "Due 30 Jan", pct: 40, steps: [["Abstract", 1], ["Budget", 0], ["Supervisor letter", 0]] },
              ].map((app) => (
                <article className="lp-app-row" key={app.name}>
                  <div className="lp-app-row-top"><span><b>{app.name}</b><small>{app.org}</small></span><span className="lp-chip is-warm">{app.due}</span></div>
                  <div className="lp-progress"><span><i style={{ width: `${app.pct}%` }} /></span><small>{app.pct}%</small></div>
                  <div className="lp-steps">{app.steps.map(([step, ok]) => <span key={step as string} data-ok={Boolean(ok)}>{ok ? <CheckIcon /> : null}{step}</span>)}</div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-section lp-section-tint" id="research" aria-labelledby="research-title">
          <div className="lp-wrap">
            <div className="lp-section-copy lp-section-copy-wide">
              <p className="eyebrow">Research</p>
              <h2 id="research-title">Literature reviews from protocol to synthesis</h2>
              <p>Move each paper through five review stages you can rename. Beside the board sit an analysis ledger for R and Python runs and a timestamped experiment log.</p>
            </div>
            <div className="lp-board" aria-hidden="true">
              {stages.map((stage) => (
                <div className="lp-board-col" key={stage.name}>
                  <p><b>{stage.name}</b><span>{stage.items.length}</span></p>
                  {stage.items.map((item) => <span className="lp-board-card" key={item}>{item}</span>)}
                  {!stage.items.length && <span className="lp-board-empty" />}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-section" id="planning" aria-labelledby="planning-title">
          <div className="lp-wrap">
            <div className="lp-section-copy lp-section-copy-wide">
              <p className="eyebrow">Planning</p>
              <h2 id="planning-title">Details that keep a long project moving</h2>
            </div>
            <div className="lp-cards">
              {details.map(({ Icon, title, body }) => (
                <article className="lp-card" key={title}>
                  <span className="lp-card-icon" aria-hidden="true"><Icon /></span>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-close" aria-labelledby="close-title">
          <div className="lp-wrap lp-close-inner">
            <h2 id="close-title">Your thesis, funding and reading in one workspace</h2>
            <p>Create an account, name your workspace and add the first task in under a minute.</p>
            <div className="lp-actions">
              <Link className="button button-primary lp-btn-lg" href="/signup">Create an account<ArrowRightIcon /></Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-wrap lp-footer-row">
          <span className="lp-brand"><span className="brand-symbol" aria-hidden="true"><OmniAssistMark /></span>OmniAssist</span>
          <nav aria-label="Footer">
            <Link href="/signin">Sign in</Link>
            <Link href="/signup">Create an account</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
