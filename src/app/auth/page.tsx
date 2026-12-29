"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Feather, Loader2, Sparkles } from "lucide-react";
import { useInkmood } from "@/components/InkmoodProvider";

export default function AuthPage() {
  const router = useRouter();
  const { signInEmail, signUpEmail, signInGoogle, isLiveSupabase } = useInkmood();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        mode === "signin"
          ? await signInEmail(email, password)
          : await signUpEmail(email, password, displayName, username);
      if (res.error) {
        setError(res.error);
      } else {
        router.push("/");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await signInGoogle();
      if (res.error) {
        setError(res.error);
      } else if (!isLiveSupabase) {
        router.push("/");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-[var(--bg)] md:grid-cols-2">
      {/* Editorial Side Panel */}
      <div className="hidden flex-col justify-between bg-[#241E1A] p-12 text-[#F2ECE4] md:flex">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#C69C6D] text-[#1D1916]">
            <Feather className="h-4.5 w-4.5" />
          </span>
          <span className="font-serif-display text-2xl font-semibold">
            Shelf Mate
          </span>
        </Link>

        <div className="max-w-md space-y-4">
          <p className="font-mono-note text-[11px] uppercase tracking-[0.22em] text-[#C69C6D]">
            A cozy room for readers
          </p>
          <h1 className="font-serif-display text-4xl font-semibold leading-tight">
            Turn the atmosphere of your current read into something you can hold.
          </h1>
          <p className="text-sm leading-relaxed text-[#CFC4B6]">
            Build tactile mood boards with quotes, swatches, and keepsakes. Every post knows how far you are in the book—spoilers stay softly blurred until you catch up.
          </p>
        </div>

        <p className="text-xs text-[#9C9082]">
          No ads · No algorithms shouting · Just books &amp; kindred readers
        </p>
      </div>

      {/* Form Side */}
      <div className="flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm space-y-6">
          <div className="space-y-1 text-center md:text-left">
            <Link
              href="/"
              className="mb-4 inline-flex items-center gap-2 md:hidden"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)]">
                <Feather className="h-4 w-4" />
              </span>
              <span className="font-serif-display text-xl font-semibold">
                Shelf Mate
              </span>
            </Link>
            <h2 className="font-serif-display text-3xl font-semibold">
              {mode === "signin" ? "Welcome back" : "Join the club"}
            </h2>
            <p className="text-sm text-[var(--ink-muted)]">
              {mode === "signin"
                ? "Sign in to open your reading shelf and mood boards."
                : "Create your reader profile in less than a minute."}
            </p>
          </div>

          {!isLiveSupabase && (
            <div className="flex items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs text-[var(--ink-muted)]">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span>
                Running in sample preview mode. Connect Supabase in{" "}
                <code className="font-mono-note">.env.local</code> for live email &amp; Google OAuth.
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogle}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-3 text-sm font-semibold transition hover:bg-[var(--surface)] disabled:opacity-60"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="flex items-center gap-3 text-xs text-[var(--ink-faint)]">
            <span className="h-px flex-1 bg-[var(--border)]" />
            <span>or with email</span>
            <span className="h-px flex-1 bg-[var(--border)]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "signup" && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                    Display name
                  </label>
                  <input
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Mira Solis"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                    Username
                  </label>
                  <input
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="mira_reads"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                Email
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                Password
              </label>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-[var(--danger)]/10 px-3 py-2 text-xs font-medium text-[var(--danger)]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-[var(--accent-ink)] transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>

          <p className="text-center text-xs text-[var(--ink-muted)]">
            {mode === "signin" ? "New to Shelf Mate?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => {
                setMode(mode === "signin" ? "signup" : "signin");
                setError(null);
              }}
              className="font-semibold text-[var(--accent)] hover:underline"
            >
              {mode === "signin" ? "Create an account" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
