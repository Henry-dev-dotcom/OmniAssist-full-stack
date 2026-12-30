"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearSession, readSession, saveDisplayName, SESSION_EVENT } from "@/lib/auth/session";
import { apiRequest, ensureSession, signOutLocally } from "@/lib/api/client";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import {
  CalendarIcon, GrantsIcon, MilestonesIcon, MoreIcon, ProjectsIcon, ResearchIcon, ScholarshipsIcon, SetupIcon,
  SignOutIcon, TodayIcon,
} from "@/components/icons";
import { NotificationBell } from "@/components/notification-bell";
import { OmniAssistMark } from "@/components/brand/omniassist-mark";

type NavItem = { href: string; label: string; Icon: (props: { className?: string }) => React.ReactNode };

// Phones show the first four as tabs and the rest under More; the sidebar shows them all.
const primary: NavItem[] = [
  { href: "/app/today", label: "Today", Icon: TodayIcon },
  { href: "/app/projects", label: "Projects", Icon: ProjectsIcon },
  { href: "/app/grants", label: "Grants", Icon: GrantsIcon },
  { href: "/app/scholarships", label: "Scholarships", Icon: ScholarshipsIcon },
];
const secondary: NavItem[] = [
  { href: "/app/calendar", label: "Calendar", Icon: CalendarIcon },
  { href: "/app/milestones", label: "Milestones", Icon: MilestonesIcon },
  { href: "/app/research", label: "Research", Icon: ResearchIcon },
];
const nav = [...primary, ...secondary];

// The name lives in browser storage, so the server renders the fallback and the browser
// swaps in the stored name without a hydration mismatch.
const noSubscribe = () => () => {};
const storedName = () => readSession()?.display_name || "You";
const subscribeName = (onChange: () => void) => {
  window.addEventListener(SESSION_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(SESSION_EVENT, onChange); window.removeEventListener("storage", onChange); };
};
const serverName = () => "You";
// The date also comes from the browser clock, for the same reason.
const dateLabel = () => new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
const serverDate = () => "";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const name = useSyncExternalStore(subscribeName, storedName, serverName);
  const today = useSyncExternalStore(noSubscribe, dateLabel, serverDate);
  const current = nav.find((item) => item.href === pathname);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreId = useId();
  const moreButton = useRef<HTMLButtonElement>(null);
  const morePanel = useRef<HTMLDivElement>(null);
  const inMore = secondary.some((item) => item.href === pathname);
  // The sign-in cookie outlives the session itself, so check the session before showing anything:
  // after a long break the person goes straight to sign-in instead of seeing a workspace that fails.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      if (await ensureSession()) {
        if (cancelled) return;
        setReady(true);
        // Sign-in returns tokens only, so read the name from the profile.
        apiRequest<{ display_name?: string | null }>("/me")
          .then(({ data }) => { if (data.display_name) saveDisplayName(data.display_name); })
          .catch(() => undefined);
      }
      else if (!cancelled) signOutLocally();
    };
    void check();
    // A tab or installed app left open for days comes back without reloading; check again then.
    const onVisible = () => { if (document.visibilityState === "visible") void check(); };
    const onPageShow = (event: PageTransitionEvent) => { if (event.persisted) void check(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  function signOut() {
    clearSession();
    router.push("/signin");
  }

  // Close the More panel on Escape or a tap outside it, returning focus to its button.
  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setMoreOpen(false); moreButton.current?.focus(); }
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!morePanel.current?.contains(target) && !moreButton.current?.contains(target)) setMoreOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [moreOpen]);

  const link = (item: NavItem, className: string, onClick?: () => void) => (
    <Link
      className={`${className} ${pathname === item.href ? "active" : ""}`}
      href={item.href}
      key={item.href}
      aria-current={pathname === item.href ? "page" : undefined}
      onClick={onClick}
    >
      <item.Icon />{item.label}
    </Link>
  );

  if (!ready) {
    return (
      <main className="not-found-page session-check" aria-busy="true">
        <div>
          <span className="brand-symbol" aria-hidden="true"><OmniAssistMark /></span>
          <p role="status">Opening your workspace…</p>
        </div>
      </main>
    );
  }

  return (
    <div className="product-shell">
      <a className="skip-link" href="#app-main">Skip to main content</a>
      <aside className="product-sidebar">
        <Link className="product-brand" href="/app/today"><span className="brand-symbol" aria-hidden="true"><OmniAssistMark /></span><span>OmniAssist</span></Link>
        <p className="workspace-caption">My workspace</p>
        <nav className="product-nav" aria-label="Workspace navigation">{nav.map((item) => link(item, "product-nav-link"))}</nav>
        <div className="sidebar-bottom">
          <Link className="product-nav-link" href="/onboarding"><SetupIcon />Workspace setup</Link>
          <button className="signout-button" type="button" onClick={signOut}><SignOutIcon />Sign out</button>
        </div>
      </aside>
      <main className="product-main" id="app-main" tabIndex={-1}>
        <header className="product-topbar">
          <p className="topbar-date"><small>{current?.label ?? "Workspace"}</small>{today || "\u00a0"}</p>
          <div className="topbar-actions">
            <NotificationBell />
            <div className="user-pill"><span aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span><b><span className="sr-only">Signed in as </span>{name}</b></div>
          </div>
        </header>
        {children}
      </main>
      <nav className="mobile-nav" aria-label="Mobile workspace navigation">
        {primary.map((item) => link(item, ""))}
        <button
          ref={moreButton}
          type="button"
          className={`mobile-more-button ${inMore || moreOpen ? "active" : ""}`}
          aria-expanded={moreOpen}
          aria-controls={moreId}
          onClick={() => setMoreOpen((open) => !open)}
        >
          <MoreIcon />More
        </button>
        {moreOpen && (
          <div className="mobile-more-panel" id={moreId} ref={morePanel}>
            {secondary.map((item) => link(item, "mobile-more-link", () => setMoreOpen(false)))}
            <Link className="mobile-more-link" href="/onboarding" onClick={() => setMoreOpen(false)}><SetupIcon />Workspace setup</Link>
            <button className="mobile-more-link mobile-more-signout" type="button" onClick={signOut}><SignOutIcon />Sign out</button>
          </div>
        )}
      </nav>
    </div>
  );
}
