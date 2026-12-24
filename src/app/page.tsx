"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Loader2, Search, Sparkles } from "lucide-react";
import { BookCover } from "@/components/BookCover";
import { RealOpenBook } from "@/components/RealOpenBook";
import {
  ensureBookRecord,
  getBookRecord,
  loadLibraryStore,
  saveLibraryStore,
  type BookRecord,
  type LibraryStoreData,
} from "@/lib/library-store";
import { searchOpenLibraryBooks } from "@/lib/open-library";
import type { Book } from "@/lib/types";

const SECTION_ORDER = [
  { id: "Dark Academia", label: "Dark Academia" },
  { id: "Fantasy", label: "Quiet Fantasy" },
  { id: "Cozy Fantasy", label: "Cozy & Warm" },
  { id: "Romance", label: "Classic Romance" },
  { id: "Minimal", label: "Quiet Reflection" },
];

export default function LibraryHomePage() {
  const [store, setStore] = useState<LibraryStoreData | null>(null);
  const [query, setQuery] = useState("");
  const [olResults, setOlResults] = useState<Book[]>([]);
  const [searchingOl, setSearchingOl] = useState(false);
  const [activeBook, setActiveBook] = useState<Book | null>(null);

  useEffect(() => {
    setStore(loadLibraryStore());
  }, []);

  const books = store?.books || [];

  const handleOpenBook = (book: Book) => {
    if (store) {
      const updated = ensureBookRecord(store, book);
      setStore(updated);
      saveLibraryStore(updated);
    }
    setActiveBook(book);
  };

  const handleUpdateRecord = (bookKey: string, patch: Partial<BookRecord>) => {
    if (!store) return;
    const book = store.books.find((b) => b.open_library_key === bookKey);
    if (!book) return;
    const current = getBookRecord(store, book);
    const next: LibraryStoreData = {
      ...store,
      records: {
        ...store.records,
        [bookKey]: { ...current, ...patch },
      },
    };
    setStore(next);
    saveLibraryStore(next);
  };

  const handleSearchOpenLibrary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchingOl(true);
    try {
      const found = await searchOpenLibraryBooks(query);
      setOlResults(found);
    } catch {
      setOlResults([]);
    } finally {
      setSearchingOl(false);
    }
  };

  const continueReading = useMemo(() => {
    if (!store) return [];
    return store.books.filter(
      (b) => getBookRecord(store, b).status === "reading"
    );
  }, [store]);

  const suggestions = useMemo(() => {
    if (!store) return [];
    const readingBooks = store.books.filter((b) => {
      const st = getBookRecord(store, b).status;
      return st === "reading" || st === "finished";
    });
    const activeAuthors = new Set(readingBooks.map((b) => b.author.toLowerCase()));
    const activeGenres = new Set(
      readingBooks.map((b) => (b.metadata?.genre || "").toLowerCase())
    );

    return store.books
      .filter((b) => getBookRecord(store, b).status === "want_to_read")
      .map((book) => {
        const sameAuthor = activeAuthors.has(book.author.toLowerCase());
        const sameGenre = activeGenres.has(
          (book.metadata?.genre || "").toLowerCase()
        );
        const reason = sameAuthor
          ? `Because you’re reading ${book.author}`
          : sameGenre
          ? `Matches your taste in ${book.metadata?.genre}`
          : "A quiet companion to your current shelf";
        return { book, reason };
      })
      .slice(0, 3);
  }, [store]);

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return books;
    return books.filter((b) =>
      `${b.title} ${b.author} ${b.metadata?.genre || ""} ${(
        b.metadata?.tags || []
      ).join(" ")}`
        .toLowerCase()
        .includes(q)
    );
  }, [books, query]);

  const sections = useMemo(() => {
    const grouped = SECTION_ORDER.map((s) => ({
      ...s,
      books: filteredBooks.filter((b) => b.metadata?.genre === s.id),
    })).filter((s) => s.books.length > 0);

    const other = filteredBooks.filter(
      (b) => !SECTION_ORDER.some((s) => s.id === b.metadata?.genre)
    );
    if (other.length > 0) {
      grouped.push({ id: "More", label: "More on the Shelf", books: other });
    }
    return grouped;
  }, [filteredBooks]);

  const renderWoodenShelf = (shelfBooks: Book[], title: string, keyId: string) => (
    <section key={keyId} className="space-y-2.5">
      <div className="flex items-end justify-between px-1">
        <h2 className="font-serif-display text-2xl font-semibold tracking-tight">
          {title}
        </h2>
        <span className="font-mono-note text-[11px] text-[var(--ink-faint)]">
          {shelfBooks.length} {shelfBooks.length === 1 ? "book" : "books"}
          <span className="ml-2 sm:hidden">← swipe →</span>
        </span>
      </div>

      {/* Books standing face-out on wooden shelf; scrolls sideways on phones */}
      <div className="relative pt-3">
        <div className="shelf-scroll flex items-end gap-5 px-4 pb-0 sm:gap-7 sm:px-6">
          {shelfBooks.map((book) => {
            const record = store ? getBookRecord(store, book) : null;
            return (
              <button
                key={book.open_library_key}
                type="button"
                onClick={() => handleOpenBook(book)}
                className="group flex shrink-0 flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
                aria-label={`Open ${book.title} by ${book.author}`}
              >
                <div className="shelf-book-card relative overflow-hidden rounded-t-[4px] rounded-r-[6px] rounded-b-[1px] rounded-l-[2px]">
                  <BookCover
                    title={book.title}
                    author={book.author}
                    src={book.cover_url}
                    className="h-[192px] w-[128px] rounded-none border-0 sm:h-[222px] sm:w-[148px]"
                  />
                  {record?.status === "finished" && (
                    <span className="absolute right-2 top-2 rounded-full bg-[#64765C] px-2 py-0.5 text-[10px] font-semibold text-[#FAF7F1] shadow">
                      Finished
                    </span>
                  )}
                  {record?.status === "reading" && (
                    <span className="absolute right-2 top-2 rounded-full bg-[#6B2D38] px-2 py-0.5 text-[10px] font-semibold text-[#FAF7F1] shadow">
                      Reading
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Realistic wooden shelf ledge beneath standing books */}
        <div className="wood-shelf-real" />

        {/* Subtle title captions below the shelf */}
        <div className="shelf-scroll mt-2.5 flex gap-5 px-4 sm:gap-7 sm:px-6">
          {shelfBooks.map((book) => (
            <button
              key={`cap-${book.open_library_key}`}
              type="button"
              onClick={() => handleOpenBook(book)}
              className="w-[128px] shrink-0 text-left sm:w-[148px]"
            >
              <p className="font-serif-display truncate text-xs font-semibold hover:text-[var(--accent)]">
                {book.title}
              </p>
              <p className="truncate text-[11px] text-[var(--ink-muted)]">
                {book.author}
              </p>
            </button>
          ))}
        </div>
      </div>
    </section>
  );

  return (
    <div className="space-y-10">
      {/* Calm Header & Search */}
      <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="font-mono-note text-[11px] uppercase tracking-[0.22em] text-[var(--accent)]">
            Your Quiet Library
          </p>
          <h1 className="font-serif-display text-4xl font-semibold tracking-tight sm:text-5xl">
            Take a book from the shelf.
          </h1>
          <p className="max-w-lg text-sm leading-relaxed text-[var(--ink-muted)]">
            Tap any cover standing on the wooden shelves to lift it off and open its pages full-screen.
          </p>
        </div>

        <form
          onSubmit={handleSearchOpenLibrary}
          className="flex w-full gap-2 sm:max-w-sm"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-faint)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (!e.target.value.trim()) setOlResults([]);
              }}
              placeholder="Search title, author, or mood..."
              className="w-full rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[var(--accent)]"
            />
          </div>
          <button
            type="submit"
            disabled={searchingOl}
            className="inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--plum)] px-4 py-2.5 text-xs font-semibold text-[#FAF7F1] transition hover:opacity-90 disabled:opacity-60"
          >
            {searchingOl ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              "Search"
            )}
          </button>
        </form>
      </section>

      {/* Live Open Library Results Shelf */}
      {olResults.length > 0 && (
        <div className="space-y-2">
          <div className="flex justify-end px-1">
            <button
              type="button"
              onClick={() => setOlResults([])}
              className="text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              Clear search results
            </button>
          </div>
          {renderWoodenShelf(
            olResults.slice(0, 8),
            "From Open Library",
            "ol-shelf"
          )}
        </div>
      )}

      {/* Continue Reading Shelf */}
      {!query && continueReading.length > 0 && store &&
        renderWoodenShelf(
          continueReading,
          "Continue Reading",
          "continue-shelf"
        )}

      {/* Sectioned Wooden Shelves */}
      <div className="space-y-12">
        {sections.map((section) =>
          renderWoodenShelf(section.books, section.label, section.id)
        )}
      </div>

      {/* Suggested for you */}
      {!query && suggestions.length > 0 && (
        <section className="space-y-4 border-t border-[var(--border)] pt-8">
          <h2 className="font-serif-display flex items-center gap-2 text-2xl font-semibold">
            <Sparkles className="h-5 w-5 text-[var(--accent)]" />
            Suggested for you
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {suggestions.map(({ book, reason }) => (
              <button
                key={book.open_library_key}
                type="button"
                onClick={() => handleOpenBook(book)}
                className="group flex items-center gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 text-left transition hover:border-[var(--accent)]"
              >
                <BookCover
                  title={book.title}
                  author={book.author}
                  src={book.cover_url}
                  className="h-20 w-14 shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-serif-display truncate text-sm font-semibold group-hover:text-[var(--accent)]">
                    {book.title}
                  </p>
                  <p className="truncate text-xs text-[var(--ink-muted)]">
                    {book.author}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-[var(--sage)]">
                    {reason}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Full-Screen Real Open Book Experience */}
      {activeBook && store && (
        <RealOpenBook
          book={activeBook}
          store={store}
          onUpdateRecord={handleUpdateRecord}
          onClose={() => setActiveBook(null)}
        />
      )}
    </div>
  );
}
