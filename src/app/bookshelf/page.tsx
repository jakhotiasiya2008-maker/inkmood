"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, Plus, Upload, X } from "lucide-react";
import { useInkmood } from "@/components/InkmoodProvider";
import { parseGoodreadsCsv, getBuyBookUrl } from "@/lib/goodreads";
import type { Book, JournalEntry, Sentiment } from "@/lib/types";

const SENTIMENT_LABEL: Record<Sentiment, string> = {
  loved: "Loved it",
  liked: "Liked it",
  not_for_me: "Not for me",
};

export default function BookshelfPage() {
  const {
    books,
    journalEntries,
    currentUser,
    upsertJournalEntry,
    importGoodreadsRows,
    showToast,
  } = useInkmood();

  const myEntries = useMemo(
    () =>
      currentUser
        ? journalEntries.filter((j) => j.user_id === currentUser.id)
        : [],
    [journalEntries, currentUser]
  );

  const [selectedBookId, setSelectedBookId] = useState<string | null>(
    myEntries[0]?.book_id ?? books[0]?.id ?? null
  );
  const [filterShelf, setFilterShelf] = useState<"all" | "read" | "reading" | "want_to_read">("all");
  const [logOpen, setLogOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);

  // Manual entry form
  const [mTitle, setMTitle] = useState("");
  const [mAuthor, setMAuthor] = useState("");
  const [mShelf, setMShelf] = useState<JournalEntry["shelf"]>("read");
  const [mStarted, setMStarted] = useState("");
  const [mFinished, setMFinished] = useState("");
  const [mRating, setMRating] = useState<number>(5);
  const [mSentiment, setMSentiment] = useState<Sentiment>("loved");
  const fileRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const list = myEntries
      .map((entry) => {
        const book = books.find((b) => b.id === entry.book_id);
        return book ? { entry, book } : null;
      })
      .filter((x): x is { entry: JournalEntry; book: Book } => Boolean(x));

    if (filterShelf === "all") return list;
    return list.filter((x) => x.entry.shelf === filterShelf);
  }, [myEntries, books, filterShelf]);

  // Chunk into wooden shelves of 4 books each
  const shelves = useMemo(() => {
    const chunks: Array<Array<{ entry: JournalEntry; book: Book }>> = [];
    for (let i = 0; i < filtered.length; i += 4) {
      chunks.push(filtered.slice(i, i + 4));
    }
    return chunks;
  }, [filtered]);

  const activeItem = filtered.find((x) => x.book.id === selectedBookId) || filtered[0] || null;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim()) return;
    const slug = mTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 32);
    const id = `manual-${slug}-${Date.now()}`;
    const newBook: Book = {
      id,
      open_library_key: id,
      title: mTitle.trim(),
      author: mAuthor.trim() || "Unknown Author",
      cover_url: null,
      total_pages: 300,
      first_publish_year: null,
      metadata: {
        genre: "Personal Shelf",
        buy_url: getBuyBookUrl({ title: mTitle.trim(), author: mAuthor.trim() }),
      },
    };
    upsertJournalEntry(newBook, {
      shelf: mShelf,
      date_started: mStarted || null,
      date_finished: mFinished || null,
      rating: mRating,
      sentiment: mSentiment,
    });
    setSelectedBookId(id);
    setMTitle("");
    setMAuthor("");
    setMStarted("");
    setMFinished("");
    setLogOpen(false);
  };

  const handleCsvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      const parsed = parseGoodreadsCsv(text);
      if (parsed.length === 0) {
        showToast("Could not find books in that CSV. Check Goodreads export format.");
        return;
      }
      importGoodreadsRows(parsed);
      setCsvOpen(false);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Calm Header — no streak counters or pressure */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="font-mono-note text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
            Personal Library
          </p>
          <h1 className="font-serif-display text-3xl font-semibold tracking-tight sm:text-4xl">
            My Bookshelf
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            No rush, no streaks. Just the books you want to remember.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setLogOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)] shadow-xs transition hover:bg-[var(--accent-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Log book
          </button>
          <button
            type="button"
            onClick={() => setCsvOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold transition hover:bg-[var(--surface)]"
          >
            <Upload className="h-3.5 w-3.5" />
            Import Goodreads CSV
          </button>
        </div>
      </header>

      {/* Shelf Filter Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(
          [
            ["all", `All (${myEntries.length})`],
            ["read", "Read"],
            ["reading", "Currently reading"],
            ["want_to_read", "Want to read"],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setFilterShelf(val)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              filterShelf === val
                ? "bg-[var(--plum)] text-[#F7F1E6]"
                : "border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Selected Book Gentle Slide-Out Preview */}
      {activeItem && (
        <section className="flex flex-col gap-4 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {activeItem.entry.sentiment && (
                <span className="rounded-full bg-[var(--plum)] px-2.5 py-0.5 text-[11px] font-semibold text-[#F7F1E6]">
                  {SENTIMENT_LABEL[activeItem.entry.sentiment]}
                </span>
              )}
              {activeItem.entry.rating && (
                <span className="text-xs font-semibold tracking-wider text-[var(--brass)]">
                  {"★".repeat(activeItem.entry.rating)}
                </span>
              )}
              {activeItem.entry.date_finished && (
                <span className="font-mono-note text-[11px] text-[var(--ink-faint)]">
                  Finished {activeItem.entry.date_finished}
                </span>
              )}
            </div>
            <h2 className="font-serif-display text-2xl font-semibold leading-tight">
              {activeItem.book.title}
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              {activeItem.book.author}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href={`/books/${activeItem.book.open_library_key}/memory`}
              className="rounded-full bg-[var(--plum)] px-4 py-2 text-xs font-semibold text-[#F7F1E6] transition hover:opacity-90"
            >
              Memory Page
            </Link>
            <Link
              href={`/books/${activeItem.book.open_library_key}`}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold hover:bg-[var(--surface)]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Open Book
            </Link>
          </div>
        </section>
      )}

      {/* Wooden Shelves */}
      {shelves.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)]/40 p-14 text-center">
          <p className="font-serif-display text-xl font-semibold">
            Quiet shelves for now
          </p>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Log a book manually or import your Goodreads CSV to fill your wooden shelves.
          </p>
        </div>
      ) : (
        <div className="space-y-8 rounded-3xl border border-[var(--border)] bg-[var(--surface)]/45 p-5 sm:p-8">
          {shelves.map((row, sIdx) => (
            <div key={`shelf-${sIdx}`}>
              <div className="flex items-end justify-around gap-3 px-2 pb-1 sm:gap-6">
                {row.map(({ entry, book }, i) => {
                  const isSlid = activeItem?.book.id === book.id;
                  const tall = i % 2 === 0 ? "h-44 sm:h-52" : "h-36 sm:h-44";
                  return (
                    <button
                      key={book.id}
                      type="button"
                      onClick={() => setSelectedBookId(book.id)}
                      className={`book-spine relative flex ${tall} ${
                        isSlid ? "slid-out w-28 sm:w-36" : "w-16 sm:w-20"
                      } flex-col justify-between rounded-t-md rounded-b-[2px] p-2.5 text-left text-[#F7F1E6] shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]`}
                      style={{ backgroundColor: entry.spine_color }}
                      aria-label={`Select ${book.title} by ${book.author}`}
                    >
                      <span className="line-clamp-1 text-[10px] uppercase tracking-wider opacity-75">
                        {book.author.split(" ").pop()}
                      </span>
                      <span className="font-serif-display line-clamp-3 text-xs font-semibold leading-snug sm:text-sm">
                        {book.title}
                      </span>
                      {entry.sentiment === "loved" && (
                        <span className="inline-block w-fit rounded-full bg-white/20 px-1.5 py-0.5 text-[9px] font-semibold">
                          Loved
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="wood-shelf" />
            </div>
          ))}
        </div>
      )}

      {/* Manual Entry Modal */}
      {logOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif-display text-xl font-semibold">
                Log a book
              </h2>
              <button
                type="button"
                onClick={() => setLogOpen(false)}
                className="rounded-full p-1 hover:bg-[var(--surface)]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleManualSubmit} className="space-y-3.5">
              <input
                required
                value={mTitle}
                onChange={(e) => setMTitle(e.target.value)}
                placeholder="Book title"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
              />
              <input
                value={mAuthor}
                onChange={(e) => setMAuthor(e.target.value)}
                placeholder="Author"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
              />
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs text-[var(--ink-muted)]">
                  Shelf
                  <select
                    value={mShelf}
                    onChange={(e) =>
                      setMShelf(e.target.value as JournalEntry["shelf"])
                    }
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs"
                  >
                    <option value="read">Read</option>
                    <option value="reading">Reading</option>
                    <option value="want_to_read">Want to read</option>
                  </select>
                </label>
                <label className="text-xs text-[var(--ink-muted)]">
                  Rating (1–5)
                  <select
                    value={mRating}
                    onChange={(e) => setMRating(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} stars
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs text-[var(--ink-muted)]">
                  Date started
                  <input
                    type="date"
                    value={mStarted}
                    onChange={(e) => setMStarted(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs"
                  />
                </label>
                <label className="text-xs text-[var(--ink-muted)]">
                  Date finished
                  <input
                    type="date"
                    value={mFinished}
                    onChange={(e) => setMFinished(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                {(["loved", "liked", "not_for_me"] as Sentiment[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setMSentiment(s)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      mSentiment === s
                        ? "bg-[var(--plum)] text-[#F7F1E6]"
                        : "border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)]"
                    }`}
                  >
                    {SENTIMENT_LABEL[s]}
                  </button>
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLogOpen(false)}
                  className="rounded-full px-4 py-2 text-xs font-semibold text-[var(--ink-muted)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--accent-ink)]"
                >
                  Add to shelf
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Goodreads CSV Import Modal */}
      {csvOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md space-y-4 rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-display text-xl font-semibold">
                Import Goodreads CSV
              </h2>
              <button
                type="button"
                onClick={() => setCsvOpen(false)}
                className="rounded-full p-1 hover:bg-[var(--surface)]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
              In Goodreads, go to <strong>My Books → Import and Export → Export Library</strong>, then upload the CSV file below. Dates, ratings, shelves, and titles are imported right into your private bookshelf.
            </p>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleCsvFile}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--surface)]/50 px-4 py-8 text-sm font-semibold transition hover:border-[var(--accent)]"
            >
              <Upload className="h-4.5 w-4.5 text-[var(--accent)]" />
              Choose Goodreads .csv file
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
