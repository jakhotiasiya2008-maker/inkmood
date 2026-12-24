"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Lock, Search } from "lucide-react";
import { useInkmood } from "@/components/InkmoodProvider";

const THEME_BG: Record<string, { bg: string; text: string }> = {
  plum: { bg: "#4A3347", text: "#F7F1E6" },
  sage: { bg: "#687A60", text: "#F7F1E6" },
  terracotta: { bg: "#A85844", text: "#F7F1E6" },
  espresso: { bg: "#221C19", text: "#F1E8DC" },
  parchment: { bg: "#FFFBF4", text: "#241E1A" },
};

export default function KeepsakesPage() {
  const { memoryPages, books, currentUser } = useInkmood();
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");

  const allKeepsakes = useMemo(() => {
    if (!currentUser) return [];
    return memoryPages
      .filter((m) => m.user_id === currentUser.id)
      .flatMap((m) => {
        const book = books.find((b) => b.id === m.book_id);
        if (!book) return [];
        return m.items
          .filter((it) => it.type === "quote" || it.type === "note")
          .map((item) => ({
            ...item,
            book,
            isPagePrivate: m.is_private,
          }));
      })
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
  }, [memoryPages, books, currentUser]);

  const moods = useMemo(() => {
    const set = new Set<string>();
    allKeepsakes.forEach((k) => {
      if (k.mood) set.add(k.mood);
    });
    return Array.from(set);
  }, [allKeepsakes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allKeepsakes.filter((k) => {
      const matchFilter =
        activeFilter === "all" ||
        (activeFilter === "quotes" && k.type === "quote") ||
        (activeFilter === "notes" && k.type === "note") ||
        k.mood?.toLowerCase() === activeFilter.toLowerCase();
      const haystack = `${k.content} ${k.book.title} ${k.book.author} ${k.mood || ""}`.toLowerCase();
      return matchFilter && (!q || haystack.includes(q));
    });
  }, [allKeepsakes, query, activeFilter]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-1">
        <p className="font-mono-note text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
          Personal Scrapbook
        </p>
        <h1 className="font-serif-display text-3xl font-semibold tracking-tight sm:text-4xl">
          Keepsakes
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Every line and note worth keeping, searchable by book, author, or mood.
        </p>
      </header>

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[var(--ink-faint)]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by book, author, mood, or phrase..."
          className="w-full rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] py-3 pl-11 pr-4 text-sm outline-none focus:border-[var(--accent)]"
        />
      </div>

      {/* Filter pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {["all", "quotes", "notes", ...moods].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setActiveFilter(f)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
              activeFilter === f
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Scrapbook Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border-strong)] p-14 text-center">
          <p className="font-serif-display text-xl font-semibold">
            No keepsakes match that search
          </p>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Add quotes or notes inside any book’s Memory Page to collect them here.
          </p>
          <Link
            href="/bookshelf"
            className="mt-4 inline-flex rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--accent-ink)]"
          >
            Open Bookshelf
          </Link>
        </div>
      ) : (
        <div className="columns-1 gap-4 space-y-4 sm:columns-2 lg:columns-3">
          {filtered.map((item) => {
            const palette =
              THEME_BG[item.card_theme || "parchment"] || THEME_BG.parchment;
            return (
              <Link
                key={item.id}
                href={`/books/${item.book.open_library_key}/memory`}
                className="block break-inside-avoid rounded-2xl border border-[var(--border)] p-5 shadow-[var(--shadow-card)] transition hover:-translate-y-0.5"
                style={{ backgroundColor: palette.bg, color: palette.text }}
              >
                <p
                  className={`text-sm leading-relaxed ${
                    item.type === "quote" ? "font-serif-display italic" : ""
                  }`}
                >
                  {item.type === "quote" ? `“${item.content}”` : item.content}
                </p>

                <div className="mt-4 flex items-end justify-between gap-2 border-t border-current/15 pt-3 text-[11px] opacity-80">
                  <div>
                    <p className="font-semibold">{item.book.title}</p>
                    <p>{item.book.author}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    {item.isPagePrivate && !item.is_shared && (
                      <Lock className="h-3 w-3" />
                    )}
                    <span>{item.mood || item.type}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
