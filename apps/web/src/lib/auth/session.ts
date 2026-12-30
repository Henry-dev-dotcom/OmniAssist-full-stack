import type { Session } from "@/lib/types/domain";
const key = "omniassist_session";
export function saveSession(session: Session) { window.localStorage.setItem(key, JSON.stringify(session)); window.localStorage.setItem("omniassist_access_token", session.access_token); document.cookie = "omniassist_session=1; path=/; max-age=2592000; samesite=lax"; }
export function readSession(): Session | null { try { const raw = window.localStorage.getItem(key); return raw ? (JSON.parse(raw) as Session) : null; } catch { return null; } }
/** Fired when the stored session's details change, so the top bar can show the new name. */
export const SESSION_EVENT = "omniassist-session";
export function saveDisplayName(name: string) {
  const session = readSession();
  if (!session || !name.trim() || session.display_name === name.trim()) return;
  window.localStorage.setItem(key, JSON.stringify({ ...session, display_name: name.trim() }));
  window.dispatchEvent(new Event(SESSION_EVENT));
}
export function clearSession() { window.localStorage.removeItem(key); window.localStorage.removeItem("omniassist_access_token"); document.cookie = "omniassist_session=; path=/; max-age=0; samesite=lax"; }
