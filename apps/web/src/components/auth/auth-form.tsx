"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest, ApiClientError } from "@/lib/api/client";
import { saveSession } from "@/lib/auth/session";
import type { Session } from "@/lib/types/domain";
import { OmniAssistMark } from "@/components/brand/omniassist-mark";
import { EyeIcon, EyeOffIcon } from "@/components/icons";

// Matches MIN_PASSWORD_LENGTH in apps/api/src/auth/local_provider.py.
const MIN_PASSWORD = 8;

type Field = "name" | "email" | "password";

export function AuthForm({ mode }: { mode: "signin" | "signup" }) {
  const router = useRouter();
  const signup = mode === "signup";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function validate() {
    const errors: Partial<Record<Field, string>> = {};
    if (signup && !name.trim()) errors.name = "Write the name to show in your workspace.";
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = "Write your email address, like name@university.edu.";
    if (!password) errors.password = "Write your password.";
    else if (signup && password.length < MIN_PASSWORD) errors.password = `Use at least ${MIN_PASSWORD} characters.`;
    setFieldErrors(errors);
    const first = (["name", "email", "password"] as Field[]).find((key) => errors[key]);
    if (first) document.getElementById(`auth-${first}`)?.focus();
    return !first;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validate()) return;
    setBusy(true);
    setError("");
    try {
      const result = await apiRequest<Session>(`/auth/${signup ? "register" : "login"}`, {
        method: "POST",
        body: signup ? { email: email.trim(), password, display_name: name.trim() } : { email: email.trim(), password },
      });
      saveSession({ ...result.data, email: email.trim(), display_name: name.trim() || undefined });
      router.push(signup ? "/onboarding" : "/app/today");
    } catch (caught) {
      setError(caught instanceof ApiClientError ? caught.message : "We could not reach OmniAssist. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const errorProps = (field: Field) => fieldErrors[field]
    ? { "aria-invalid": true as const, "aria-describedby": `auth-${field}-error` }
    : {};
  const fieldError = (field: Field) => fieldErrors[field] && <span className="form-error" id={`auth-${field}-error`}>{fieldErrors[field]}</span>;

  return (
    <main className="auth-page">
      <div className="auth-card">
        <Link className="auth-brand" href="/"><span className="brand-symbol" aria-hidden="true"><OmniAssistMark /></span><span>OmniAssist</span></Link>
        <p className="eyebrow">{signup ? "Create an account" : "Sign in"}</p>
        <h1>{signup ? "Start your research workspace" : "Welcome back"}</h1>
        <p className="auth-intro">{signup
          ? "One place for your tasks, calendar, milestones, grants, scholarship applications and reviews."
          : "Sign in to pick up today’s tasks where you left them."}</p>
        <form onSubmit={submit} noValidate>
          {signup && (
            <label htmlFor="auth-name">Display name
              <input id="auth-name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} {...errorProps("name")} />
              {fieldError("name")}
            </label>
          )}
          <label htmlFor="auth-email">Email
            <input id="auth-email" required type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} {...errorProps("email")} />
            {fieldError("email")}
          </label>
          <label htmlFor="auth-password">Password
            <span className="password-field">
              <input
                id="auth-password"
                required
                type={showPassword ? "text" : "password"}
                autoComplete={signup ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                {...errorProps("password")}
              />
              <button type="button" className="password-toggle" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </span>
            {signup && !fieldErrors.password && <span className="field-hint">At least {MIN_PASSWORD} characters.</span>}
            {fieldError("password")}
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary button-wide" disabled={busy} aria-busy={busy}>{busy ? (signup ? "Creating account…" : "Signing in…") : signup ? "Create account" : "Sign in"}</button>
        </form>
        <p className="auth-switch">{signup ? "Already have an account?" : "New to OmniAssist?"} <Link href={signup ? "/signin" : "/signup"}>{signup ? "Sign in" : "Create an account"}</Link></p>
      </div>
    </main>
  );
}
