"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BookOpen, Check, Loader2, Search } from "lucide-react";
import { useInkmood } from "@/components/InkmoodProvider";
import { searchOpenLibraryBooks } from "@/lib/open-library";
import type { Book } from "@/lib/types";
import { BookCover } from "@/components/BookCover";

export default function BooksPage() {
  const { books, currentUser, setCurrentRead, cacheBook, getReadingStatus } =
    useInkmood();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Book[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    setSearchError(null);
    setHasSearched(true);
    try {
      const found = await searchOpenLibraryBooks(query);
      setResults(found);
    } catch {
      // Friendly local fallback search if offline
      const q = query.toLowerCase();
      const local = books.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q)
      );
      setResults(local);
      setSearchError(
        "Open Library could not be reached right now—showing matching books from the community shelf."
      );
    } finally {
      setSearching(false);
    }
  };

  const renderBookCard = (book: Book) => {
    const isCurrent =
      currentUser?.current_book_id === book.id ||
      books.some(
        (b) =>
          b.open_library_key === book.open_library_key &&
          b.id === currentUser?.current_book_id
      );
    const matched =
      books.find((b) => b.open_library_key === book.open_library_key) || book;
    const status = currentUser
      ? getReadingStatus(currentUser.id, matched.id)
      : undefined;

    return (
      <div
        key={book.open_library_key}
        className="flex gap-4 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 transition hover:border-[var(--border-strong)]"
      >
        <Link
          href={`/books/${book.open_library_key}`}
          onClick={() => cacheBook(book)}
        >
          <BookCover
            title={book.title}
            author={book.author}
            src={book.cover_url}
            className="h-28 w-20"
          />
        </Link>

        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <Link
              href={`/books/${book.open_library_key}`}
              onClick={() => cacheBook(book)}
              className="font-serif-display block truncate text-base font-semibold leading-snug hover:text-[var(--accent)]"
            >
              {book.title}
            </Link>
            <p className="truncate text-xs text-[var(--ink-muted)]">
              {book.author}
              {book.first_publish_year ? ` · ${book.first_publish_year}` : ""}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {book.metadata?.genre && (
                <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink-muted)]">
                  {book.metadata.genre}
                </span>
              )}
              {book.total_pages && (
                <span className="font-mono-note rounded-full bg-[var(--surface)] px-2 py-0.5 text-[10px] text-[var(--ink-faint)]">
                  {book.total_pages} pp.
                </span>
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentRead(book)}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                isCurrent
                  ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
              }`}
            >
              {isCurrent ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Current read
                </>
              ) : (
                <>
                  <BookOpen className="h-3.5 w-3.5" />
                  Set as current read
                </>
              )}
            </button>

            <Link
              href={`/books/${book.open_library_key}`}
              onClick={() => cacheBook(book)}
              className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] hover:bg-[var(--surface)]"
            >
              {status ? `${Math.round(status.progress_pct)}% · Open` : "Book page"}
            </Link>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-7">
      <header className="space-y-2">
        <p className="font-mono-note text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
          Powered by Open Library
        </p>
        <h1 className="font-serif-display text-3xl font-semibold tracking-tight sm:text-4xl">
          Find your next read
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Search millions of books to set your current read, track progress, and explore every mood board and chapter discussion.
        </p>
      </header>

      {/* Search Form */}
      <form
        onSubmit={handleSearch}
        className="flex flex-col gap-2.5 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[var(--ink-faint)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, author, or ISBN (e.g. Piranesi, Donna Tartt)..."
            className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[var(--accent)]"
          />
        </div>
        <button
          type="submit"
          disabled={searching}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-[var(--accent-ink)] transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          {searching ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          Search
        </button>
      </form>

      {searchError && (
        <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs text-[var(--ink-muted)]">
          {searchError}
        </p>
      )}

      {hasSearched && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-display text-xl font-semibold">
              Search results
            </h2>
            <button
              type="button"
              onClick={() => {
                setHasSearched(false);
                setResults([]);
                setQuery("");
              }}
              className="text-xs font-medium text-[var(--accent)] hover:underline"
            >
              Clear
            </button>
          </div>
          {results.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[var(--border-strong)] p-8 text-center text-sm text-[var(--ink-muted)]">
              No books found for “{query}”. Try another title or author.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {results.map(renderBookCard)}
            </div>
          )}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-serif-display text-xl font-semibold">
          Popular on Shelf Mate
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {books.map(renderBookCard)}
        </div>
      </section>
    </div>
  );
}
