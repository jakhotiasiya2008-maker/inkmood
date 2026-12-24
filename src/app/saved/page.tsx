"use client";

import React from "react";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import { useInkmood } from "@/components/InkmoodProvider";
import { BoardCard } from "@/components/BoardCard";

export default function SavedPage() {
  const { enrichedBoards, currentUser, isBlocked } = useInkmood();

  const saved = enrichedBoards.filter(
    (b) => b.isSaved && b.status === "published" && !isBlocked(b.author_id)
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-1">
        <p className="font-mono-note text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
          Private Shelf
        </p>
        <h1 className="font-serif-display text-3xl font-semibold tracking-tight sm:text-4xl">
          Saved mood boards
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Only you can see the boards you’ve bookmarked here.
        </p>
      </header>

      {!currentUser ? (
        <div className="rounded-3xl border border-dashed border-[var(--border-strong)] p-12 text-center">
          <p className="font-serif-display text-xl font-semibold">
            Sign in to view your saved boards
          </p>
          <Link
            href="/auth"
            className="mt-4 inline-flex rounded-full bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-ink)]"
          >
            Sign in
          </Link>
        </div>
      ) : saved.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)]/40 p-14 text-center">
          <Bookmark className="mx-auto mb-3 h-7 w-7 text-[var(--ink-faint)]" />
          <p className="font-serif-display text-xl font-semibold">
            Nothing saved yet
          </p>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Tap Save on any mood board in the feed to keep it on your shelf.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--accent-ink)]"
          >
            Explore Discover
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {saved.map((board) => (
            <BoardCard key={board.id} board={board} />
          ))}
        </div>
      )}
    </div>
  );
}
