"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  BookOpen,
  Compass,
  Feather,
  Heart,
  Hourglass,
  Landmark,
  List,
  Loader2,
  Map as MapIcon,
  Moon,
  Orbit,
  PanelsTopLeft,
  Scale,
  Search,
  Sparkles,
  Sun,
  Undo2,
  UserRound,
  X,
} from "lucide-react";
import { BookCover } from "@/components/BookCover";
import { GenreShelfView } from "@/components/GenreShelfView";
import { RealOpenBook } from "@/components/RealOpenBook";
import {
  ensureBookRecord,
  getBookRecord,
  loadLibraryStore,
  saveLibraryStore,
  type BookRecord,
  type LibraryStoreData,
  type ReadingShelfStatus,
} from "@/lib/library-store";
import {
  fetchBooksBySubject,
  searchOpenLibraryBooks,
} from "@/lib/open-library";
import type { Book } from "@/lib/types";

interface GenreSpine {
  id: string;
  label: string;
  subject: string;
  color: string;
  width: number; // px on desktop
  height: number; // px on desktop
}

// Exactly 8 books on the TOP shelf
const TOP_SHELF_GENRES: GenreSpine[] = [
  { id: "romance", label: "Romance", subject: "romance", color: "#6d202d", width: 54, height: 224 },
  { id: "fantasy", label: "Fantasy", subject: "fantasy", color: "#1d4233", width: 62, height: 246 },
  { id: "mystery", label: "Mystery & Thriller", subject: "mystery", color: "#1b2b44", width: 58, height: 236 },
  { id: "classics", label: "Classics", subject: "classic_literature", color: "#78571e", width: 52, height: 228 },
  { id: "scifi", label: "Science Fiction", subject: "science_fiction", color: "#1f404a", width: 60, height: 242 },
  { id: "historical", label: "Historical Fiction", subject: "historical_fiction", color: "#5e331c", width: 64, height: 250 },
  { id: "horror", label: "Horror", subject: "horror", color: "#341925", width: 50, height: 220 },
  { id: "nonfiction", label: "Non-fiction", subject: "nonfiction", color: "#4e3c22", width: 58, height: 234 },
];

// Exactly 7 books on the BOTTOM shelf
const BOTTOM_SHELF_GENRES: GenreSpine[] = [
  { id: "poetry", label: "Poetry", subject: "poetry", color: "#4f253c", width: 54, height: 226 },
  { id: "ya", label: "Young Adult", subject: "young_adult", color: "#284c45", width: 60, height: 240 },
  { id: "biography", label: "Biography", subject: "biography", color: "#5b321d", width: 66, height: 248 },
  { id: "selfhelp", label: "Self-help", subject: "self_help", color: "#6e5624", width: 56, height: 230 },
  { id: "philosophy", label: "Philosophy", subject: "philosophy", color: "#263147", width: 64, height: 244 },
  { id: "adventure", label: "Adventure", subject: "adventure", color: "#66281c", width: 58, height: 236 },
  { id: "graphic", label: "Graphic Novels", subject: "graphic_novels", color: "#373a24", width: 62, height: 242 },
];

type Mode = "home" | "genre" | "my_books" | "available" | "search";

interface RemovedUndo {
  book: Book;
  record: BookRecord | null;
}

export default function InkmoodLandingPage() {
  const savedHomeScrollRef = useRef(0);
  const savedShelfScrollRef = useRef(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [store, setStore] = useState<LibraryStoreData | null>(null);
  const [mode, setMode] = useState<Mode>("home");
  const [listView, setListView] = useState(false);
  const [myFilter, setMyFilter] = useState<"all" | ReadingShelfStatus>("all");

  const [activeGenre, setActiveGenre] = useState<GenreSpine | null>(null);
  const [genreBooks, setGenreBooks] = useState<Book[]>([]);
  const [genreLoading, setGenreLoading] = useState(false);
  const [genreError, setGenreError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Book[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [activeBook, setActiveBook] = useState<Book | null>(null);
  const [removedUndo, setRemovedUndo] = useState<RemovedUndo | null>(null);

  useEffect(() => {
    setStore(loadLibraryStore());
  }, []);

  // Last book marked "reading" for the Continue reading bookmark (hidden if none)
  const continueReadingBook = useMemo(() => {
    if (!store) return null;
    const readingBooks = store.books.filter(
      (b) => store.records[b.open_library_key]?.status === "reading"
    );
    if (readingBooks.length === 0) return null;
    readingBooks.sort((a, b) => {
      const ta = store.records[a.open_library_key]?.progress.updatedAt || "";
      const tb = store.records[b.open_library_key]?.progress.updatedAt || "";
      return tb.localeCompare(ta);
    });
    return readingBooks[0];
  }, [store]);

  const myBooks = useMemo(() => {
    if (!store) return [];
    return store.books.filter((b) => {
      const rec = getBookRecord(store, b);
      if (myFilter === "all") return true;
      return rec.status === myFilter;
    });
  }, [store, myFilter]);

  const isSaved = (book: Book) => {
    if (!store) return false;
    return store.books.some((b) => b.open_library_key === book.open_library_key);
  };

  const handleToggleSave = (book: Book) => {
    if (!store) return;
    if (isSaved(book)) {
      const prevRecord = store.records[book.open_library_key] || null;
      const nextBooks = store.books.filter(
        (b) => b.open_library_key !== book.open_library_key
      );
      const nextRecords = { ...store.records };
      delete nextRecords[book.open_library_key];
      const next = { books: nextBooks, records: nextRecords };
      setStore(next);
      saveLibraryStore(next);
      setRemovedUndo({ book, record: prevRecord });
    } else {
      const updated = ensureBookRecord(store, book);
      setStore(updated);
      saveLibraryStore(updated);
      setRemovedUndo(null);
    }
  };

  const handleUndoRemove = () => {
    if (!store || !removedUndo) return;
    const updated = ensureBookRecord(store, removedUndo.book);
    if (removedUndo.record) {
      updated.records[removedUndo.book.open_library_key] = removedUndo.record;
    }
    setStore(updated);
    saveLibraryStore(updated);
    setRemovedUndo(null);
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

  const handleOpenBook = (book: Book) => {
    savedShelfScrollRef.current = window.scrollY;
    if (store) {
      const updated = ensureBookRecord(store, book);
      setStore(updated);
      saveLibraryStore(updated);
    }
    setActiveBook(book);
  };

  const handleCloseBook = () => {
    setActiveBook(null);
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedShelfScrollRef.current, behavior: "auto" });
    });
  };

  const loadGenreBooks = async (genre: GenreSpine) => {
    setGenreLoading(true);
    setGenreError(null);
    try {
      const fetched = await fetchBooksBySubject(genre.subject, genre.label, 16);
      setGenreBooks(fetched);
    } catch {
      setGenreError(
        `Unable to load ${genre.label} books from Open Library.`
      );
      setGenreBooks([]);
    } finally {
      setGenreLoading(false);
    }
  };

  const handleSelectGenre = (genre: GenreSpine) => {
    savedHomeScrollRef.current = window.scrollY;
    setActiveGenre(genre);
    setMode("genre");
    window.scrollTo({ top: 0, behavior: "auto" });
    loadGenreBooks(genre);
  };

  const handleGoHome = () => {
    setMode("home");
    setActiveGenre(null);
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedHomeScrollRef.current, behavior: "auto" });
    });
  };

  const runSearch = async (term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    savedHomeScrollRef.current = window.scrollY;
    setMode("search");
    setSearchLoading(true);
    setSearchError(null);
    try {
      const found = await searchOpenLibraryBooks(trimmed);
      setSearchResults(found);
    } catch {
      setSearchError(
        "We couldn’t complete your search right now. Check your connection and try again."
      );
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(query);
  };

  const listItems =
    mode === "my_books"
      ? myBooks
      : mode === "search"
      ? searchResults
      : store?.books || [];

  const renderGenreSpine = (genre: GenreSpine) => (
    <button
      key={genre.id}
      type="button"
      onClick={() => handleSelectGenre(genre)}
      aria-label={`Open ${genre.label} library`}
      style={{
        backgroundColor: genre.color,
        width: `${genre.width}px`,
        height: `${genre.height}px`,
      }}
      className="im-leather-spine"
    >
      <span className="im-gold-band top-[14px]" aria-hidden="true" />
      <span className="im-gold-band top-[21px]" aria-hidden="true" />
      <span className="im-spine-gold-text text-[14px] sm:text-[15px]">
        {genre.label}
      </span>
      <span className="im-gold-band bottom-[21px]" aria-hidden="true" />
      <span className="im-gold-band bottom-[14px]" aria-hidden="true" />
    </button>
  );

  return (
    <div className="im-warm-wall relative -mb-16 -mt-6 ml-[calc(50%-50vw)] mr-[calc(50%-50vw)] min-h-[100dvh] w-screen text-[#f3e6cb] sm:-mt-10">
      {/* LANDING PAGE: Search bar at top + 15 genres on top shelf + My/Available Books on lower shelf */}
      {mode === "home" && (
        <main className="mx-auto flex w-full max-w-6xl flex-col items-center px-3 pb-16 pt-5 sm:px-6 sm:pt-7">
          {/* Search bar at the top */}
          <div className="mb-4 flex w-full max-w-[960px] flex-wrap items-center justify-between gap-3">
            <form
              onSubmit={handleSearchSubmit}
              className="flex w-full max-w-md flex-1 gap-1.5"
            >
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#b99e72]"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search books by title or author..."
                  aria-label="Search books"
                  className="min-h-[42px] w-full rounded-[2px] border border-[#b58b42]/50 bg-[#120a05] pl-9 pr-2.5 text-xs text-[#f3e6cb] placeholder-[#a8916b] outline-none focus:border-[#ebd093]"
                />
              </div>
              <button
                type="submit"
                className="brass-plate min-h-[42px] rounded-[2px] px-4 text-xs font-bold uppercase tracking-wider"
              >
                Search
              </button>
            </form>

            {/* Continue Reading Bookmark (hidden if no book is marked Reading) */}
            {continueReadingBook && store && (
              <button
                type="button"
                onClick={() => handleOpenBook(continueReadingBook)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-sm border border-[#c9a45c]/65 bg-[#24150c]/95 px-3 py-1.5 text-left text-[#f4e6c8] shadow-md transition hover:border-[#ebd093] hover:bg-[#311d11] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ebd093]"
              >
                <Bookmark
                  className="h-4 w-4 shrink-0 text-[#e0b868]"
                  aria-hidden="true"
                />
                <span className="text-[10px] uppercase tracking-[0.14em] text-[#cbb691]">
                  Continue reading
                </span>
                <span className="max-w-[150px] truncate font-serif-display text-sm font-semibold text-[#f7ecd2] sm:max-w-[200px]">
                  {continueReadingBook.title}
                </span>
              </button>
            )}
          </div>

          {/* ONE dark old-wood bookcase: ALL 15 genre books in one row on top shelf; My Books & Available Books on lower shelf */}
          <div
            className="im-wood-case !max-w-[960px]"
            role="navigation"
            aria-label="Inkmood genre bookcase"
          >
            <div className="im-wood-crown" aria-hidden="true" />

            {/* Top Shelf: ALL 15 genre books in one single row (swipe sideways on phones, >=44px wide) */}
            <div
              className="im-shelf-bay !justify-start overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:!justify-center"
              aria-label="All 15 genres shelf"
            >
              {[...TOP_SHELF_GENRES, ...BOTTOM_SHELF_GENRES].map((genre) => (
                <button
                  key={genre.id}
                  type="button"
                  onClick={() => handleSelectGenre(genre)}
                  aria-label={`Open ${genre.label} library`}
                  style={{
                    backgroundColor: genre.color,
                    width: `${Math.max(48, Math.round(genre.width * 0.88))}px`,
                    height: `${genre.height}px`,
                  }}
                  className="im-leather-spine"
                >
                  <span className="im-gold-band top-[14px]" aria-hidden="true" />
                  <span className="im-gold-band top-[21px]" aria-hidden="true" />
                  <span className="im-spine-gold-text text-[13px]">
                    {genre.label}
                  </span>
                  <span className="im-gold-band bottom-[21px]" aria-hidden="true" />
                  <span className="im-gold-band bottom-[14px]" aria-hidden="true" />
                </button>
              ))}
            </div>
            <div className="im-wood-plank" aria-hidden="true" />

            {/* Lower Shelf: My Books, Available Books & List View */}
            <div
              className="im-shelf-bay flex-wrap !items-center !justify-center gap-3 !py-8"
              aria-label="Your library shelves"
            >
              <button
                type="button"
                onClick={() => {
                  savedHomeScrollRef.current = window.scrollY;
                  setMode("my_books");
                }}
                className="brass-plate min-h-[46px] rounded-[2px] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.14em]"
              >
                My Books
              </button>
              <button
                type="button"
                onClick={() => {
                  savedHomeScrollRef.current = window.scrollY;
                  setMode("available");
                }}
                className="min-h-[46px] rounded-[2px] border border-[#c9a45c]/65 bg-[#2d1a0e] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#f4e6c8] shadow-md transition hover:bg-[#3f2515]"
              >
                Available Books
              </button>
              <button
                type="button"
                onClick={() => {
                  savedHomeScrollRef.current = window.scrollY;
                  setListView(true);
                  setMode("available");
                }}
                aria-label="Open List View"
                className="inline-flex min-h-[46px] items-center gap-1.5 rounded-[2px] border border-[#c9a45c]/45 bg-[#1f1209] px-4 py-2.5 text-xs font-medium text-[#e9d8b6] transition hover:bg-[#311d11]"
              >
                <List className="h-4 w-4" aria-hidden="true" />
                <span>List View</span>
              </button>
            </div>
            <div className="im-wood-plank" aria-hidden="true" />
          </div>
        </main>
      )}

      {/* GENRE LIBRARY (FULL VINTAGE BOOKCASE) */}
      {mode === "genre" && activeGenre && (
        <GenreShelfView
          genreLabel={activeGenre.label}
          genreColor={activeGenre.color}
          books={genreBooks}
          loading={genreLoading}
          error={genreError}
          onRetry={() => loadGenreBooks(activeGenre)}
          onHome={handleGoHome}
          onOpenBook={handleOpenBook}
          onToggleSave={handleToggleSave}
          isSaved={isSaved}
        />
      )}

      {/* MY BOOKS / AVAILABLE BOOKS / SEARCH LIST VIEW */}
      {(mode === "my_books" || mode === "available" || mode === "search") && (
        <section
          aria-label={
            mode === "my_books"
              ? "My Books"
              : mode === "search"
              ? "Search results"
              : "Available Books"
          }
          className="im-genre-enter mx-auto w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#b58b42]/35 pb-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleGoHome}
                className="brass-plate min-h-[44px] rounded-[2px] px-3.5 py-2 text-xs font-bold uppercase tracking-[0.12em]"
              >
                Home
              </button>
              <h1 className="font-serif-display text-2xl font-semibold text-[#f5e7c8]">
                {mode === "my_books"
                  ? "My Books"
                  : mode === "search"
                  ? `Results for “${query}”`
                  : "Available Books"}
              </h1>
            </div>

            {mode === "my_books" && (
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["all", "All"],
                    ["want_to_read", "Want to Read"],
                    ["reading", "Reading"],
                    ["finished", "Finished"],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setMyFilter(val)}
                    className={`min-h-[38px] rounded-[2px] border px-3 text-xs font-medium ${
                      myFilter === val
                        ? "border-[#ebd093] bg-[#6b2d38] text-[#f7ecd2]"
                        : "border-[#b58b42]/45 bg-[#22130b] text-[#e6d5b2]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {mode === "available" && (
              <button
                type="button"
                onClick={() => setListView((v) => !v)}
                className="min-h-[38px] rounded-[2px] border border-[#b58b42]/45 px-3 text-xs text-[#e9d8b6]"
              >
                {listView ? "Grid View" : "List View"}
              </button>
            )}
          </div>

          {mode === "search" && searchLoading && (
            <div
              role="status"
              className="flex flex-col items-center justify-center py-16 text-center"
            >
              <Loader2 className="h-7 w-7 animate-spin text-[#d8b66c]" />
              <p className="mt-3 text-sm text-[#e6d5b2]">
                Searching Open Library...
              </p>
            </div>
          )}

          {mode === "search" && !searchLoading && searchError && (
            <div
              role="alert"
              className="rounded-sm border border-[#a1463b]/55 bg-[#2a130e]/90 p-8 text-center"
            >
              <p className="font-serif-display text-xl text-[#f5e5cf]">
                Search didn’t go through
              </p>
              <p className="mt-1 text-xs text-[#d6b9ac]">{searchError}</p>
              <button
                type="button"
                onClick={() => runSearch(query)}
                className="brass-plate mt-4 min-h-[44px] rounded-[2px] px-4 py-2 text-xs font-bold uppercase tracking-wider"
              >
                Try again
              </button>
            </div>
          )}

          {!(mode === "search" && (searchLoading || searchError)) &&
            listItems.length === 0 && (
              <div className="rounded-sm border border-[#b58b42]/30 bg-[#1d1109]/85 px-6 py-16 text-center">
                <p className="font-serif-display text-2xl text-[#f2dfb6]">
                  {mode === "my_books"
                    ? "Your shelf is waiting"
                    : "No books found"}
                </p>
                <p className="mt-2 text-xs text-[#c7b08a]">
                  {mode === "my_books"
                    ? "Explore a genre shelf or search for a book to start filling your collection."
                    : "Try a different title or author, or browse a genre shelf from Home."}
                </p>
                <button
                  type="button"
                  onClick={handleGoHome}
                  className="brass-plate mt-5 min-h-[44px] rounded-[2px] px-5 py-2 text-xs font-bold uppercase tracking-wider"
                >
                  Browse genres
                </button>
              </div>
            )}

          {!(mode === "search" && (searchLoading || searchError)) &&
            listItems.length > 0 && (
              <ul
                className={
                  listView || mode === "search"
                    ? "flex flex-col gap-3"
                    : "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
                }
              >
                {listItems.map((book) => (
                  <li
                    key={book.open_library_key}
                    className="flex items-center gap-3.5 rounded-sm border border-[#b58b42]/35 bg-[#22130b]/95 p-3"
                  >
                    <BookCover
                      title={book.title}
                      author={book.author}
                      src={book.cover_url}
                      className="aspect-[2/3] h-auto w-[56px] shrink-0 rounded-[2px]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-serif-display text-base font-semibold text-[#f7ecd2]">
                        {book.title}
                      </p>
                      <p className="truncate text-xs italic text-[#cbb691]">
                        {book.author}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenBook(book)}
                          className="brass-plate min-h-[36px] rounded-[2px] px-3 text-xs font-bold uppercase tracking-wider"
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleSave(book)}
                          className="min-h-[36px] rounded-[2px] border border-[#b58b42]/55 px-3 text-xs text-[#f3e6cb] hover:bg-[#3a2214]"
                        >
                          {isSaved(book) ? "Remove" : "Save"}
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
        </section>
      )}

      {/* Undo Removing a Book Bar (no auto-dismiss timers) */}
      {removedUndo && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 z-50 flex w-[calc(100vw-24px)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-sm border border-[#d7b676] bg-[#24140a] px-4 py-3 text-xs text-[#f5e7c8] shadow-2xl"
        >
          <span className="truncate">
            Removed <strong>{removedUndo.book.title}</strong>.
          </span>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleUndoRemove}
              className="brass-plate inline-flex min-h-[36px] items-center gap-1 rounded-[2px] px-3 text-xs font-bold uppercase"
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              Undo
            </button>
            <button
              type="button"
              onClick={() => setRemovedUndo(null)}
              aria-label="Dismiss undo notice"
              className="p-1 text-[#cbb691] hover:text-[#f5e7c8]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Existing Full-Screen StPageFlip Open Book */}
      {activeBook && store && (
        <RealOpenBook
          book={activeBook}
          store={store}
          onUpdateRecord={handleUpdateRecord}
          onClose={handleCloseBook}
        />
      )}
    </div>
  );
}
