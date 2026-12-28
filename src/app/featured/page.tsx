"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, CheckCircle2, Info, Sparkles } from "lucide-react";
import {
  FEATURED_DURATION_DAYS,
  getFeaturedExpiryDate,
  getTodayIso,
  loadFeaturedStore,
  saveFeaturedStore,
  type FeaturedListing,
} from "@/lib/featured-store";
import { safeExternalHttpUrl } from "@/lib/library-store";

export default function RequestFeaturedSpotPage() {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [genre, setGenre] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [note, setNote] = useState("");
  const [startDate, setStartDate] = useState(getTodayIso());
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<FeaturedListing | null>(null);

  const expiryPreview = getFeaturedExpiryDate(startDate);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !author.trim()) {
      setError("Please enter both book title and author name.");
      return;
    }
    if (!startDate.trim()) {
      setError("Please choose a start date.");
      return;
    }
    if (coverUrl.trim() && !safeExternalHttpUrl(coverUrl)) {
      setError("Cover URL must start with https:// or http://");
      return;
    }
    setError(null);

    const store = loadFeaturedStore();
    const newListing: FeaturedListing = {
      id: `feat-${Date.now()}`,
      title: title.trim(),
      author: author.trim(),
      genre: genre.trim() || undefined,
      coverUrl: coverUrl.trim() || undefined,
      note: note.trim() || undefined,
      startDate: startDate.trim(),
      approved: false, // waits for demo admin approval
      isDemo: true,
      createdAt: new Date().toISOString(),
    };
    saveFeaturedStore({ listings: [newListing, ...store.listings] });
    setSubmitted(newListing);
  };

  return (
    <main className="mx-auto max-w-2xl px-4 pb-16 pt-6 sm:px-6">
      <div className="mb-6 border-b border-[var(--border)] pb-5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Library
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-2.5">
          <h1 className="font-serif-display text-3xl font-semibold text-[var(--ink)]">
            Request a featured spot
          </h1>
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Featured (paid)
          </span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
          Featured listings appear at the top of the Shelf Mate home page for{" "}
          <strong>{FEATURED_DURATION_DAYS} days</strong> from their start date,
          then expire automatically.
        </p>

        {/* Explicit no-payment notice */}
        <div className="mt-4 flex items-start gap-2 rounded-sm border border-[var(--border-strong)] bg-[var(--surface)]/75 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink)]">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--plum)]"
            aria-hidden="true"
          />
          <p>
            <strong>Payment coming soon.</strong> We do not collect real
            payments or card details. Requests submitted here are saved as demo
            entries in your browser only and wait for approval in{" "}
            <Link href="/admin" className="font-semibold underline">
              Demo Admin
            </Link>
            .
          </p>
        </div>
      </div>

      {submitted ? (
        <div className="space-y-3 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6 shadow-sm">
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-serif-display text-xl font-semibold">
              Request saved (demo)
            </h2>
          </div>
          <p className="text-sm text-[var(--ink-muted)]">
            <strong>{submitted.title}</strong> by {submitted.author} is queued
            for review. Once approved in Demo Admin, it will appear from{" "}
            <strong>{submitted.startDate}</strong> until{" "}
            <strong>{getFeaturedExpiryDate(submitted.startDate)}</strong>.
          </p>
          <p className="text-xs font-semibold text-[var(--plum)]">
            Payment coming soon — no charge was made.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Link
              href="/admin"
              className="inline-flex min-h-[40px] items-center rounded-sm bg-[var(--plum)] px-4 py-2 text-xs font-semibold text-[#FAF7F1] hover:opacity-90"
            >
              Open Demo Admin
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-[40px] items-center rounded-sm border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold text-[var(--ink)]"
            >
              Back to Home
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-sm"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Book title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. The Winter Conservatory"
                className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Author name *
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g. Clara Bennett"
                className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Genre (optional)
              </label>
              <input
                type="text"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                placeholder="e.g. Mystery & Thriller"
                className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Start date *
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
          </div>

          <p className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-faint)]">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            30-day window: <strong>{startDate}</strong> →{" "}
            <strong>{expiryPreview}</strong>
          </p>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
              Cover image URL (optional)
            </label>
            <input
              type="url"
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
              Short note for readers (optional)
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="One spoiler-free sentence about your book..."
              className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-red-700">{error}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
            <span className="text-xs font-semibold text-[var(--ink-muted)]">
              Payment coming soon
            </span>
            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center rounded-sm bg-[var(--plum)] px-5 py-2 text-xs font-semibold text-[#FAF7F1] hover:opacity-90"
            >
              Submit request (demo)
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
