"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, LogOut, Moon, Palette, Sun, UserMinus } from "lucide-react";
import { useInkmood } from "@/components/InkmoodProvider";
import { THEME_PRESETS, deriveThemeFromPalette } from "@/lib/templates";

export default function SettingsPage() {
  const {
    currentUser,
    profiles,
    boards,
    blocks,
    globalMode,
    setGlobalMode,
    updateProfile,
    updateTheme,
    toggleBlock,
    signOut,
  } = useInkmood();

  const [displayName, setDisplayName] = useState(currentUser?.display_name || "");
  const [bio, setBio] = useState(currentUser?.bio || "");

  if (!currentUser) {
    return (
      <div className="py-20 text-center">
        <p className="font-serif-display text-2xl font-semibold">
          Sign in to customize your account
        </p>
        <Link
          href="/auth"
          className="mt-4 inline-flex rounded-full bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-ink)]"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const myBoards = boards.filter(
    (b) => b.author_id === currentUser.id && b.palette.length >= 2
  );
  const myBlocked = blocks.filter((b) => b.blocker_id === currentUser.id);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ display_name: displayName.trim() || currentUser.display_name, bio });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="space-y-1">
        <p className="font-mono-note text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
          Preferences
        </p>
        <h1 className="font-serif-display text-3xl font-semibold">
          Themes &amp; Settings
        </h1>
      </header>

      {/* Global Mode */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 space-y-3">
        <h2 className="font-serif-display text-xl font-semibold">
          Reading mode
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setGlobalMode("cream")}
            className={`flex items-center justify-center gap-2 rounded-2xl border p-4 text-sm font-semibold transition ${
              globalMode === "cream"
                ? "border-[var(--accent)] bg-[#FAF6F0] text-[#1F1B18]"
                : "border-[var(--border)] hover:bg-[var(--surface)]"
            }`}
          >
            <Sun className="h-4.5 w-4.5" />
            Cream Paper
          </button>
          <button
            type="button"
            onClick={() => setGlobalMode("ink")}
            className={`flex items-center justify-center gap-2 rounded-2xl border p-4 text-sm font-semibold transition ${
              globalMode === "ink"
                ? "border-[var(--accent)] bg-[#141210] text-[#F2ECE4]"
                : "border-[var(--border)] hover:bg-[var(--surface)]"
            }`}
          >
            <Moon className="h-4.5 w-4.5" />
            Ink Dark
          </button>
        </div>
      </section>

      {/* Profile Theme Presets + Match Board Palette */}
      <section
        id="theme"
        className="space-y-4 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif-display flex items-center gap-2 text-xl font-semibold">
              <Palette className="h-5 w-5 text-[var(--accent)]" />
              Profile theme
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Match your profile colors and serif font pairing to your current read.
            </p>
          </div>
          <Link
            href={`/profile/${currentUser.username}`}
            className="text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            Preview profile →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {THEME_PRESETS.map((preset) => {
            const active =
              currentUser.theme_config.mode === "preset" &&
              currentUser.theme_config.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => updateTheme(preset.config)}
                className={`flex items-center justify-between rounded-2xl border p-3.5 text-left transition ${
                  active ? "ring-2 ring-[var(--accent)]" : ""
                }`}
                style={{
                  backgroundColor: preset.config.bg,
                  color: preset.config.text,
                  borderColor: "rgba(128,128,128,0.25)",
                }}
              >
                <div>
                  <p className="font-serif-display text-sm font-semibold">
                    {preset.name}
                  </p>
                  <p className="text-[11px] opacity-75">{preset.vibe}</p>
                  <p className="font-mono-note mt-1 text-[10px] opacity-60">
                    {preset.config.headingFont}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className="h-5 w-5 rounded-full border border-black/15"
                    style={{ backgroundColor: preset.config.accent }}
                  />
                  {active && <Check className="h-4 w-4" />}
                </div>
              </button>
            );
          })}
        </div>

        {myBoards.length > 0 && (
          <div className="space-y-2 border-t border-[var(--border)] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              Or pull palette from your boards
            </h3>
            <div className="flex flex-wrap gap-2.5">
              {myBoards.map((board) => (
                <button
                  key={board.id}
                  type="button"
                  onClick={() =>
                    updateTheme(deriveThemeFromPalette(board.palette, board.id))
                  }
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium hover:border-[var(--accent)]"
                >
                  <span className="flex -space-x-1">
                    {board.palette.slice(0, 3).map((hex, i) => (
                      <span
                        key={`${board.id}-${i}`}
                        className="h-3.5 w-3.5 rounded-full border border-white"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                  <span>{board.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Edit Profile Info */}
      <form
        onSubmit={handleSaveProfile}
        className="space-y-3 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5"
      >
        <h2 className="font-serif-display text-xl font-semibold">
          Profile details
        </h2>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
            Display name
          </label>
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
            Bio
          </label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>
        <button
          type="submit"
          className="rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--accent-ink)]"
        >
          Save changes
        </button>
      </form>

      {/* Blocked Users */}
      <section className="space-y-3 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
        <h2 className="font-serif-display flex items-center gap-2 text-xl font-semibold">
          <UserMinus className="h-5 w-5 text-[var(--ink-muted)]" />
          Blocked readers
        </h2>
        {myBlocked.length === 0 ? (
          <p className="text-xs text-[var(--ink-muted)]">
            You haven’t blocked anyone.
          </p>
        ) : (
          <div className="space-y-2">
            {myBlocked.map((b) => {
              const user = profiles.find((p) => p.id === b.blocked_id);
              if (!user) return null;
              return (
                <div
                  key={b.blocked_id}
                  className="flex items-center justify-between rounded-xl bg-[var(--surface)] px-3.5 py-2.5 text-sm"
                >
                  <span>
                    {user.display_name}{" "}
                    <span className="text-xs text-[var(--ink-faint)]">
                      @{user.username}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleBlock(user.id)}
                    className="text-xs font-semibold text-[var(--accent)] hover:underline"
                  >
                    Unblock
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <button
        type="button"
        onClick={signOut}
        className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] px-5 py-2.5 text-xs font-semibold text-[var(--danger)] hover:bg-[var(--surface)]"
      >
        <LogOut className="h-4 w-4" />
        Sign out
      </button>
    </div>
  );
}
