"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { BookPullAnimation } from "@/components/BookPullAnimation";
import { GenreShelfView } from "@/components/GenreShelfView";
import { ShelfBook3D } from "@/components/ShelfBook3D";
import { MinimalOpenBook } from "@/components/MinimalOpenBook";
import { UpdatedOpenBook } from "@/components/update/UpdatedOpenBook";
import { SummerOfSeventeenBook } from "@/components/update/SummerOfSeventeenBook";
import { PersonalizedBookshelf } from "@/components/PersonalizedBookshelf";
import { BRAND_NAME } from "@/lib/brand";
import { USE_UPDATE } from "@/lib/feature-flags";
import {
  SUMMER_OF_SEVENTEEN_BOOK,
  VEDANT_AUTHOR_ID,
  safeAssetOrHttpUrl,
} from "@/lib/summer-of-seventeen";
import {
  getFeaturedExpiryDate,
  isFeaturedActive,
  loadFeaturedStore,
  type FeaturedListing,
} from "@/lib/featured-store";
import {
  ensureBookRecord,
  getBookRecord,
  loadLibraryStore,
  safeExternalHttpUrl,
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

const HARRY_POTTER_BOOK: Book = {
  id: "ol-OL82563W",
  open_library_key: "OL82563W",
  title: "Harry Potter and the Philosopher's Stone",
  author: "J. K. Rowling",
  cover_url: "https://covers.openlibrary.org/b/id/15155833-M.jpg",
  total_pages: 223,
  first_publish_year: 1997,
  metadata: {
    genre: "Fantasy",
    tags: ["fantasy", "magic", "boarding-school"],
  },
};

const CHRISTMAS_CAROL_BOOK: Book = {
  id: "ol-OL32466W",
  open_library_key: "OL32466W",
  title: "A Christmas Carol",
  author: "Charles Dickens",
  cover_url: "https://covers.openlibrary.org/b/id/12875748-L.jpg",
  total_pages: 104,
  first_publish_year: 1843,
  metadata: {
    genre: "Classics",
    tags: ["classics", "christmas", "winter", "london"],
  },
};

// Exact A-Z order left to right across the single top shelf
const ORDERED_GENRES: GenreSpine[] = [
  { id: "adventure", label: "Adventure", subject: "adventure", color: "#66281c", width: 52, height: 236 },
  { id: "biography", label: "Biography", subject: "biography", color: "#5b321d", width: 56, height: 248 },
  { id: "classics", label: "Classics", subject: "classic_literature", color: "#78571e", width: 50, height: 228 },
  { id: "fantasy", label: "Fantasy", subject: "fantasy", color: "#1d4233", width: 54, height: 246 },
  { id: "graphic", label: "Graphic Novels", subject: "graphic_novels", color: "#373a24", width: 54, height: 242 },
  { id: "historical", label: "Historical Fiction", subject: "historical_fiction", color: "#5e331c", width: 56, height: 250 },
  { id: "horror", label: "Horror", subject: "horror", color: "#341925", width: 48, height: 220 },
  { id: "mystery", label: "Mystery & Thriller", subject: "mystery", color: "#1b2b44", width: 52, height: 236 },
  { id: "nonfiction", label: "Non-fiction", subject: "nonfiction", color: "#4e3c22", width: 52, height: 234 },
  { id: "philosophy", label: "Philosophy", subject: "philosophy", color: "#263147", width: 56, height: 244 },
  { id: "poetry", label: "Poetry", subject: "poetry", color: "#4f253c", width: 48, height: 226 },
  { id: "romance", label: "Romance", subject: "romance", color: "#6d202d", width: 50, height: 224 },
  { id: "scifi", label: "Science Fiction", subject: "science_fiction", color: "#1f404a", width: 54, height: 242 },
  { id: "selfhelp", label: "Self-help", subject: "self_help", color: "#6e5624", width: 50, height: 230 },
  { id: "ya", label: "Young Adult Contemporary Fiction", subject: "young_adult", color: "#284c45", width: 56, height: 244 },
];

// One tiny stitched muted-gold motif per genre (no boxes, no stickers)
function GenreStitchedMotif({ id }: { id: string }) {
  const paths: Record<string, React.ReactNode> = {
    adventure: <path d="M12 4l4 8-4 8-4-8 4-8z" />,
    biography: <path d="M7 18c2-6 6-11 11-13-1 5-4 9-11 13z" />,
    classics: <path d="M6 19h12M8 19V9m4 10V9m4 10V9M5 9h14l-7-4-7 4z" />,
    fantasy: <path d="M12 4l2.1 5.3L20 10l-4.5 3.6L17 19l-5-3-5 3 1.5-5.4L4 10l5.9-.7L12 4z" />,
    graphic: <path d="M5 5h14v14H5zM12 5v14M5 12h7" />,
    historical: <path d="M7 5h10M7 19h10M8 5c0 4 8 4 8 7s-8 3-8 7" />,
    horror: <path d="M15.5 5.5A7 7 0 1 0 18.5 16a5.5 5.5 0 0 1-3-10.5z" />,
    mystery: <><circle cx="10.5" cy="10.5" r="4.5" /><path d="M14 14l4.5 4.5" /></>,
    nonfiction: <path d="M5 7c3-1 5-1 7 1 2-2 4-2 7-1v11c-3-1-5-1-7 1-2-2-4-2-7-1V7z" />,
    philosophy: <><circle cx="12" cy="12" r="5" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3" /></>,
    poetry: <path d="M18 4c-5 1-9 5-11 13l-2 3m4-6c3 0 5-2 6-4" />,
    romance: <><circle cx="12" cy="10" r="3" /><path d="M12 13v7M12 16c-2 0-3-1-3-2M12 16c2 0 3-1 3-2M9 10c0-2 2-3 3-3s3 1 3 3" /></>,
    scifi: <><circle cx="12" cy="12" r="3.5" /><ellipse cx="12" cy="12" rx="8" ry="3" transform="rotate(-22 12 12)" /></>,
    selfhelp: <><circle cx="12" cy="12" r="3.5" /><path d="M12 4v2M12 18v2M4 12h2M18 12h2M6.5 6.5l1.5 1.5M16 16l1.5 1.5" /></>,
    ya: <path d="M12 19V9m0 4c-3 0-4-2-4-4 2 0 4 1 4 4zm0-2c3 0 4-2 4-4-2 0-4 1-4 4z" />,
  };
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="relative z-10 mt-1 h-4 w-4 shrink-0 text-[#e4c580]/80"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[id] || <circle cx="12" cy="12" r="3" />}
    </svg>
  );
}

type Mode = "home" | "genre" | "my_books" | "available" | "search";

interface RemovedUndo {
  book: Book;
  record: BookRecord | null;
}

export default function InkmoodLandingPage() {
  const router = useRouter();
  const savedHomeScrollRef = useRef(0);
  const savedShelfScrollRef = useRef(0);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [featuredHalfOutKey, setFeaturedHalfOutKey] = useState<string | null>(
    null
  );

  const [store, setStore] = useState<LibraryStoreData | null>(null);
  const [featuredListings, setFeaturedListings] = useState<FeaturedListing[]>(
    []
  );
  const [mode, setMode] = useState<Mode>("home");
  const [listView, setListView] = useState(false);
  const [myFilter, setMyFilter] = useState<"all" | ReadingShelfStatus>("all");

  const [activeGenre, setActiveGenre] = useState<GenreSpine | null>(null);
  const [genreBooks, setGenreBooks] = useState<Book[]>([]);
  const [genreLoading, setGenreLoading] = useState(false);
  const [genreError, setGenreError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Book[]>([]);
  const [similarResults, setSimilarResults] = useState<Book[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [activeBook, setActiveBook] = useState<Book | null>(null);
  const [animBook, setAnimBook] = useState<Book | null>(null);
  const [animDir, setAnimDir] = useState<"open" | "close">("open");
  const [removedUndo, setRemovedUndo] = useState<RemovedUndo | null>(null);
  const [readingPromptBook, setReadingPromptBook] = useState<Book | null>(null);
  const [startUnit, setStartUnit] = useState<"chapter" | "page">("chapter");
  const [startPageInput, setStartPageInput] = useState("");
  const [startTotalInput, setStartTotalInput] = useState("");

  useEffect(() => {
    const loaded = loadLibraryStore();
    setStore(loaded);
    setFeaturedListings(
      loadFeaturedStore().listings.filter((l) => isFeaturedActive(l))
    );

    // Restore open book on refresh via ?book=<key> (works for local books without Open Library IDs)
    if (typeof window !== "undefined") {
      const bookKey = new URLSearchParams(window.location.search).get("book");
      if (bookKey) {
        const localMatches = [
          SUMMER_OF_SEVENTEEN_BOOK,
          HARRY_POTTER_BOOK,
          CHRISTMAS_CAROL_BOOK,
        ];
        const found =
          localMatches.find((b) => b.open_library_key === bookKey) ||
          loaded.books.find((b) => b.open_library_key === bookKey) ||
          null;
        if (found) {
          const ensured = ensureBookRecord(loaded, found);
          setStore(ensured);
          saveLibraryStore(ensured);
          setActiveBook(found);
        }
      }
    }
  }, []);

  // Escape returns a half-pulled featured book back into the wooden shelf
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && featuredHalfOutKey) {
        setFeaturedHalfOutKey(null);
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [featuredHalfOutKey]);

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

  const handleOpenBook = (book: Book, skipLegacyAnim = false) => {
    savedShelfScrollRef.current = window.scrollY;
    if (store) {
      const updated = ensureBookRecord(store, book);
      setStore(updated);
      saveLibraryStore(updated);
    }
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("book", book.open_library_key);
      window.history.replaceState({}, "", url.toString());
    }
    if (skipLegacyAnim) {
      setActiveBook(book);
      return;
    }
    setAnimDir("open");
    setAnimBook(book);
  };

  const handleAddToReading = (book: Book) => {
    if (!store) return;
    const updated = ensureBookRecord(store, book);
    const prev = getBookRecord(updated, book);
    updated.records[book.open_library_key] = {
      ...prev,
      status: "reading",
      dnf: false,
      spoilerMode: prev.spoilerMode || "safe",
      progress: {
        ...prev.progress,
        updatedAt: new Date().toISOString(),
      },
    };
    setStore(updated);
    saveLibraryStore(updated);
    setStartUnit(prev.trackBy === "page" ? "page" : "chapter");
    if (prev.trackBy === "page") {
      setStartPageInput(prev.progress.currentPage > 0 ? String(prev.progress.currentPage) : "");
      setStartTotalInput(
        prev.progress.totalPages > 0
          ? String(prev.progress.totalPages)
          : book.total_pages
          ? String(book.total_pages)
          : ""
      );
    } else {
      setStartPageInput(prev.currentChapter ? String(prev.currentChapter) : "");
      setStartTotalInput(prev.chapterCount ? String(prev.chapterCount) : "10");
    }
    setReadingPromptBook(book);
  };

  const handleConfirmStartReading = (e: React.FormEvent) => {
    e.preventDefault();
    if (!store || !readingPromptBook) return;
    const b = readingPromptBook;
    const updated = ensureBookRecord(store, b);
    const prev = getBookRecord(updated, b);
    if (startUnit === "chapter") {
      const totalCh = Math.max(1, Number(startTotalInput) || prev.chapterCount || 10);
      const currCh = Math.max(0, Math.min(totalCh, Number(startPageInput) || 0));
      updated.records[b.open_library_key] = {
        ...prev,
        trackBy: "chapter",
        currentChapter: currCh,
        chapterCount: totalCh,
        status: currCh >= totalCh ? "finished" : "reading",
        spoilerMode: "safe",
        hasSetProgress: true,
        progress: { ...prev.progress, updatedAt: new Date().toISOString() },
      };
    } else {
      const total = Math.max(1, Number(startTotalInput) || prev.progress.totalPages || b.total_pages || 300);
      const curr = Math.max(0, Math.min(total, Number(startPageInput) || 0));
      updated.records[b.open_library_key] = {
        ...prev,
        trackBy: "page",
        status: curr >= total ? "finished" : "reading",
        spoilerMode: "safe",
        hasSetProgress: true,
        progress: {
          currentPage: curr,
          totalPages: total,
          updatedAt: new Date().toISOString(),
        },
      };
    }
    setStore(updated);
    saveLibraryStore(updated);
    setReadingPromptBook(null);
    setAnimDir("open");
    setAnimBook(b);
  };

  const handleCloseBook = () => {
    if (!activeBook) return;
    const closing = activeBook;
    setActiveBook(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("book");
      window.history.replaceState({}, "", url.toString());
    }
    setAnimDir("close");
    setAnimBook(closing);
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedShelfScrollRef.current, behavior: "auto" });
    });
  };

  const loadGenreBooks = async (genre: GenreSpine) => {
    setGenreLoading(true);
    setGenreError(null);
    try {
      const fetched = await fetchBooksBySubject(genre.subject, genre.label, 16);
      if (genre.id === "fantasy") {
        const hasHp = fetched.some(
          (b) =>
            b.open_library_key === HARRY_POTTER_BOOK.open_library_key ||
            b.title.toLowerCase().includes("philosopher's stone") ||
            b.title.toLowerCase().includes("sorcerer's stone")
        );
        setGenreBooks(hasHp ? fetched : [HARRY_POTTER_BOOK, ...fetched]);
      } else if (genre.id === "classics") {
        const hasCc = fetched.some(
          (b) =>
            b.open_library_key === CHRISTMAS_CAROL_BOOK.open_library_key ||
            b.title.toLowerCase().includes("christmas carol")
        );
        setGenreBooks(hasCc ? fetched : [CHRISTMAS_CAROL_BOOK, ...fetched]);
      } else if (genre.id === "ya") {
        const hasSos = fetched.some(
          (b) =>
            b.open_library_key === SUMMER_OF_SEVENTEEN_BOOK.open_library_key
        );
        setGenreBooks(hasSos ? fetched : [SUMMER_OF_SEVENTEEN_BOOK, ...fetched]);
      } else {
        setGenreBooks(fetched);
      }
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
    setSimilarResults([]);
    try {
      const fetchedRaw = await searchOpenLibraryBooks(trimmed);
      const qLower = trimmed.toLowerCase();
      const wantsHp =
        qLower.includes("harry potter") ||
        qLower.includes("philosopher") ||
        qLower.includes("sorcerer");
      const alreadyHasHp = fetchedRaw.some(
        (b) => b.open_library_key === HARRY_POTTER_BOOK.open_library_key
      );
      let found =
        wantsHp && !alreadyHasHp
          ? [HARRY_POTTER_BOOK, ...fetchedRaw]
          : fetchedRaw;
      const wantsCc =
        qLower.includes("christmas carol") || qLower.includes("scrooge");
      const alreadyHasCc = found.some(
        (b) => b.open_library_key === CHRISTMAS_CAROL_BOOK.open_library_key
      );
      if (wantsCc && !alreadyHasCc) {
        found = [CHRISTMAS_CAROL_BOOK, ...found];
      }
      const wantsSos =
        qLower.includes("summer of seventeen") ||
        qLower.includes("vedant") ||
        qLower.includes("baviskar") ||
        qLower.includes("9789334640229");
      const alreadyHasSos = found.some(
        (b) =>
          b.open_library_key === SUMMER_OF_SEVENTEEN_BOOK.open_library_key
      );
      if (wantsSos && !alreadyHasSos) {
        found = [SUMMER_OF_SEVENTEEN_BOOK, ...found];
      }
      setSearchResults(found);

      // Fetch similar books by top result's author & subject, without duplicates
      if (found.length > 0) {
        const top = found[0];
        const seen = new Set(found.map((b) => b.open_library_key));
        const seenTitles = new Set(found.map((b) => b.title.trim().toLowerCase()));
        const byAuthor = top.author && top.author !== "Unknown Author"
          ? await searchOpenLibraryBooks(top.author).catch(() => [])
          : [];
        const subjectSlug = (top.metadata?.tags?.[0] || "fiction")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "_");
        const bySubject = await fetchBooksBySubject(subjectSlug, "Similar", 10).catch(
          () => []
        );
        const merged: Book[] = [];
        for (const cand of [...byAuthor, ...bySubject]) {
          const normTitle = cand.title.trim().toLowerCase();
          if (!seen.has(cand.open_library_key) && !seenTitles.has(normTitle)) {
            seen.add(cand.open_library_key);
            seenTitles.add(normTitle);
            merged.push(cand);
          }
          if (merged.length >= 12) break;
        }
        setSimilarResults(merged);
      }
    } catch {
      setSearchError(
        "We couldn’t complete your search right now. Check your connection and try again."
      );
      setSearchResults([]);
      setSimilarResults([]);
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
          {/* Featured This Month — REAL dark old-wood bookcase (upright spine out, no flat cards) */}
          <section
            aria-labelledby="featured-this-month-heading"
            className="mb-6 w-full max-w-[960px]"
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2">
                <Sparkles
                  className="sm-featured-icon h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <h2
                  id="featured-this-month-heading"
                  className="sm-featured-heading font-serif-display text-lg font-semibold"
                >
                  Featured This Month
                </h2>
              </div>
              <Link
                href={`/authors/${VEDANT_AUTHOR_ID}`}
                className="sm-featured-link text-xs font-semibold underline underline-offset-2 hover:opacity-80"
              >
                {SUMMER_OF_SEVENTEEN_BOOK.author} →
              </Link>
            </div>

            <div className="im-wood-case !max-w-[960px]">
              <div className="carved-vine-crown" aria-hidden="true">
                <span className="carved-rosette left-2" />
                <span className="carved-rosette right-2" />
              </div>

              <div
                className="im-shelf-bay !items-end !justify-start !gap-3 !px-6 !pb-0 !pt-8 sm:!gap-5 sm:!px-8"
                aria-label="Featured This Month wooden shelf"
              >
                {/* Upright book spine using cover.png golden field & doorway art */}
                {(() => {
                  const isHalfOut =
                    featuredHalfOutKey ===
                    SUMMER_OF_SEVENTEEN_BOOK.open_library_key;
                  return (
                    <div className="flex flex-wrap items-center gap-6 sm:gap-9">
                      <ShelfBook3D
                        book={SUMMER_OF_SEVENTEEN_BOOK}
                        spineColor="#7b4e14"
                        height={282}
                        width={88}
                        isHalfOut={isHalfOut}
                        customSpineArt="/summer-spine-bg.png"
                        customSpinePosition="center 50%"
                        spineTitle="The Summer of Seventeen"
                        onHalfOut={(b) =>
                          setFeaturedHalfOutKey(b.open_library_key)
                        }
                        onReturn={() => setFeaturedHalfOutKey(null)}
                        onOpen={(b) => {
                          setFeaturedHalfOutKey(null);
                          handleOpenBook(b, true);
                        }}
                      />

                      <div className="mb-6 min-w-[200px] max-w-sm space-y-2">
                        <h3 className="font-serif-display text-2xl font-semibold leading-tight text-[#f7ecd2] sm:text-3xl">
                          {SUMMER_OF_SEVENTEEN_BOOK.title}
                        </h3>
                        <p className="text-sm italic text-[#e3c993]">
                          by{" "}
                          <Link
                            href={`/authors/${VEDANT_AUTHOR_ID}`}
                            className="font-semibold not-italic text-[#f7ecd2] underline decoration-[#d4b168]/60 underline-offset-4 hover:text-[#ebd093]"
                          >
                            {SUMMER_OF_SEVENTEEN_BOOK.author}
                          </Link>
                        </p>
                        <p className="pt-1 font-serif-display text-base italic leading-relaxed text-[#e8d9bc]">
                          “Some summers change us the most.”
                        </p>
                        <div className="flex flex-wrap items-center gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => {
                              setFeaturedHalfOutKey(null);
                              handleOpenBook(SUMMER_OF_SEVENTEEN_BOOK, true);
                            }}
                            className="brass-plate inline-flex min-h-[42px] items-center gap-2 rounded-[2px] px-5 py-2 text-xs font-bold uppercase tracking-[0.12em]"
                          >
                            <BookOpen className="h-4 w-4" aria-hidden="true" />
                            Open this book
                          </button>
                          <Link
                            href={`/books/${encodeURIComponent(
                              SUMMER_OF_SEVENTEEN_BOOK.open_library_key
                            )}`}
                            className="text-xs font-semibold text-[#e3c993] underline underline-offset-2 hover:text-[#f7ecd2]"
                          >
                            Full book page
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
              <div className="im-wood-plank" aria-hidden="true" />
            </div>
          </section>

          {/* Featured (paid) shelf — hidden completely when nothing active is featured */}
          {featuredListings.length > 0 && (
            <section
              aria-labelledby="featured-paid-heading"
              className="sm-featured-shelf mb-5 w-full max-w-[960px] rounded-sm px-4 py-4 sm:px-5"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles
                    className="h-4 w-4 shrink-0 sm-featured-icon"
                    aria-hidden="true"
                  />
                  <h2
                    id="featured-paid-heading"
                    className="sm-featured-heading font-serif-display text-lg font-semibold"
                  >
                    Featured (paid)
                  </h2>
                </div>
                <Link
                  href="/featured"
                  className="sm-featured-link text-[11.5px] font-semibold underline underline-offset-2"
                >
                  Request a spot
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {featuredListings.map((item) => {
                  const cover = safeExternalHttpUrl(item.coverUrl);
                  return (
                    <article
                      key={item.id}
                      className="sm-featured-item flex items-center gap-3 rounded-sm p-3"
                    >
                      {cover ? (
                        <img
                          src={cover}
                          alt={item.title}
                          className="aspect-[2/3] h-auto w-[44px] shrink-0 rounded-[2px] object-cover"
                        />
                      ) : (
                        <div
                          aria-hidden="true"
                          className="sm-featured-monogram flex aspect-[2/3] w-[44px] shrink-0 items-center justify-center rounded-[2px] font-serif-display text-xs font-semibold"
                        >
                          {item.title.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-serif-display text-sm font-semibold sm-featured-title">
                          {item.title}
                        </p>
                        <p className="truncate text-[11.5px] italic sm-featured-meta">
                          {item.author}
                          {item.genre ? ` · ${item.genre}` : ""}
                        </p>
                        <p className="mt-1 text-[10px] sm-featured-dates">
                          Starts {item.startDate} · Expires{" "}
                          {getFeaturedExpiryDate(item.startDate)}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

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
            aria-label={`${BRAND_NAME} genre bookcase`}
          >
            <div className="carved-vine-crown" aria-hidden="true">
              <span className="carved-rosette left-2" />
              <span className="carved-rosette right-2" />
            </div>

            {/* Top Shelf: ALL 15 genre books in A-Z order — exact same ShelfBook3D real 3D pull-out */}
            <div
              className="im-shelf-bay !justify-start overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:!justify-center lg:!overflow-visible"
              aria-label="All 15 genres shelf"
            >
              {ORDERED_GENRES.map((genre) => {
                const genreKey = `genre-${genre.id}`;
                const genreBookObj: Book = {
                  id: genreKey,
                  open_library_key: genreKey,
                  title: genre.label,
                  author: "",
                  cover_url: null,
                  total_pages: null,
                  first_publish_year: null,
                  metadata: { genre: genre.label },
                };
                return (
                  <ShelfBook3D
                    key={genre.id}
                    book={genreBookObj}
                    spineColor={genre.color}
                    width={genre.width}
                    height={genre.height}
                    spineTitle={genre.label}
                    customMotif={<GenreStitchedMotif id={genre.id} />}
                    hideCoverLabel
                    skipOpenPortal
                    isHalfOut={featuredHalfOutKey === genreKey}
                    onHalfOut={() => setFeaturedHalfOutKey(genreKey)}
                    onReturn={() => setFeaturedHalfOutKey(null)}
                    onOpen={() => {
                      setFeaturedHalfOutKey(null);
                      handleSelectGenre(genre);
                    }}
                  />
                );
              })}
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

          {/* About Us section */}
          <section
            aria-labelledby="about-us-heading"
            className="sm-about-card mt-8 w-full max-w-[960px] rounded-sm px-6 py-7 sm:px-9 sm:py-8"
          >
            <p className="sm-about-kicker text-[11px] font-semibold uppercase tracking-[0.22em]">
              About Us
            </p>
            <h2
              id="about-us-heading"
              className="sm-about-heading mt-1.5 font-serif-display text-2xl font-semibold sm:text-3xl"
            >
              A quiet corner for readers
            </h2>
            <p className="sm-about-body mt-3 max-w-2xl text-[15px] leading-relaxed sm:text-base">
              {BRAND_NAME} is a cozy corner for readers and authors. Discover
              books, share what you felt, and find people who loved them.
            </p>

            {/* Space reserved for the owner's personal story */}
            <div className="sm-about-story mt-5 rounded-sm px-5 py-4">
              <p className="sm-about-story-label text-[10px] font-semibold uppercase tracking-[0.18em]">
                Our Story
              </p>
              <p className="sm-about-story-text mt-1.5 font-serif-display text-sm italic leading-relaxed sm:text-[15px]">
                Space reserved for your own story — share how {BRAND_NAME} began,
                what books shaped you, and what kind of reading room you hope
                to build here.
              </p>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs">
              <Link
                href="/community"
                className="sm-about-kicker font-semibold underline underline-offset-2"
              >
                Explore Community
              </Link>
              <Link
                href="/authors"
                className="sm-about-kicker font-semibold underline underline-offset-2"
              >
                Explore Authors (demo)
              </Link>
              <Link
                href="/featured"
                className="sm-about-kicker font-semibold underline underline-offset-2"
              >
                Request a featured spot
              </Link>
            </div>
          </section>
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
          onOpenBook={(b) => handleOpenBook(b, true)}
          onToggleSave={handleToggleSave}
          onAddToReading={handleAddToReading}
          isSaved={isSaved}
        />
      )}

      {/* SEARCH RESULTS AS BOOKSHELVES ("Your search" + "Similar books") */}
      {mode === "search" && (
        <div className="w-full space-y-6">
          <GenreShelfView
            genreLabel="Your search"
            genreColor="#6b2d38"
            books={searchResults}
            loading={searchLoading}
            error={searchError}
            onRetry={() => runSearch(query)}
            onHome={handleGoHome}
            onOpenBook={(b) => handleOpenBook(b, true)}
            onToggleSave={handleToggleSave}
            onAddToReading={handleAddToReading}
            isSaved={isSaved}
          />
          {!searchLoading && !searchError && similarResults.length > 0 && (
            <GenreShelfView
              genreLabel="Similar books"
              genreColor="#4a3723"
              books={similarResults}
              loading={false}
              error={null}
              onRetry={() => runSearch(query)}
              onHome={handleGoHome}
              onOpenBook={(b) => handleOpenBook(b, true)}
              onToggleSave={handleToggleSave}
              onAddToReading={handleAddToReading}
              isSaved={isSaved}
            />
          )}
        </div>
      )}

      {/* MY BOOKS / AVAILABLE BOOKS LIST VIEW */}
      {(mode === "my_books" || mode === "available") && (
        <section
          aria-label={mode === "my_books" ? "My Books" : "Available Books"}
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
                {mode === "my_books" ? "My Books" : "Available Books"}
              </h1>
            </div>

            {mode === "my_books" && (
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["all", "All"],
                    ["want_to_read", "Want to Read"],
                    ["reading", "Reading"],
                    ["paused", "Paused"],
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
                {listView ? "Shelf View" : "List View"}
              </button>
            )}
          </div>

          {listItems.length === 0 && (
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

          {listItems.length > 0 && mode === "available" && !listView && (
            <PersonalizedBookshelf
              books={listItems}
              onOpenBook={(b) => handleOpenBook(b, true)}
            />
          )}

          {listItems.length > 0 && (mode !== "available" || listView) && (
            <ul
              className={
                listView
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

      {/* Solid 3D Book Pull-Out & Cover Swing Animation (~1.5s) */}
      {animBook && (
        <BookPullAnimation
          book={animBook}
          direction={animDir}
          onComplete={() => {
            if (animDir === "open") {
              setActiveBook(animBook);
            }
            setAnimBook(null);
          }}
        />
      )}

      {/* Compact page prompt when adding a book to Reading */}
      {readingPromptBook && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Set reading page for ${readingPromptBook.title}`}
          className="fixed inset-0 z-[220] flex items-center justify-center bg-black/65 p-4"
        >
          <form
            onSubmit={handleConfirmStartReading}
            className="w-full max-w-sm space-y-4 rounded-[4px] border border-[#c9a45c]/60 bg-[#22140c] p-5 text-[#f5ebd6] shadow-2xl"
          >
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#f2cf83]">
                Added to Reading · Shield: SAFE
              </p>
              <h2 className="mt-1 font-serif-display text-xl font-semibold">
                {readingPromptBook.title}
              </h2>
              <p className="mt-0.5 text-xs italic text-[#cbb691]">
                Track by chapter (default) or page so later spoilers stay hidden.
              </p>
            </div>
            <div className="flex gap-1.5">
              {(["chapter", "page"] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  aria-pressed={startUnit === u}
                  onClick={() => {
                    setStartUnit(u);
                    setStartPageInput("");
                    setStartTotalInput(u === "chapter" ? "10" : String(readingPromptBook.total_pages || 300));
                  }}
                  className={`flex-1 rounded-[2px] border px-2 py-1 text-xs font-semibold uppercase ${
                    startUnit === u
                      ? "border-[#c28e97] bg-[#6b2d38] text-[#fdf5e6]"
                      : "border-[#a57c46]/40 bg-[#170e08] text-[#d6c2a2]"
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <label className="block">
                <span className="text-xs text-[#d6c2a2]">
                  {startUnit === "chapter" ? "Current chapter" : "Current page"}
                </span>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={startPageInput}
                  onChange={(e) => setStartPageInput(e.target.value)}
                  placeholder="0"
                  className="mt-1 w-full rounded-[2px] border border-[#a57c46]/50 bg-[#170e08] px-2.5 py-1.5 text-[#f5ebd6] outline-none focus:border-[#f2cf83]"
                />
              </label>
              <label className="block">
                <span className="text-xs text-[#d6c2a2]">
                  {startUnit === "chapter" ? "Total chapters" : "Total pages"}
                </span>
                <input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={startTotalInput}
                  onChange={(e) => setStartTotalInput(e.target.value)}
                  placeholder={startUnit === "chapter" ? "10" : "300"}
                  className="mt-1 w-full rounded-[2px] border border-[#a57c46]/50 bg-[#170e08] px-2.5 py-1.5 text-[#f5ebd6] outline-none focus:border-[#f2cf83]"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setReadingPromptBook(null)}
                className="rounded-[2px] border border-[#a57c46]/45 px-3 py-1.5 text-xs text-[#e6d5b2]"
              >
                Skip for now
              </button>
              <button
                type="submit"
                className="rounded-[2px] border border-[#c28e97] bg-[#6b2d38] px-4 py-1.5 text-xs font-semibold text-[#fdf5e6] hover:bg-[#7d3542]"
              >
                Save &amp; Open
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Open Book switched cleanly by single USE_UPDATE flag (all original code & data preserved) */}
      {activeBook && store && (
        activeBook.open_library_key ===
        SUMMER_OF_SEVENTEEN_BOOK.open_library_key ? (
          <SummerOfSeventeenBook
            record={getBookRecord(store, activeBook)}
            onUpdateRecord={(p) =>
              handleUpdateRecord(activeBook.open_library_key, p)
            }
            onClose={handleCloseBook}
          />
        ) : USE_UPDATE ? (
          <UpdatedOpenBook
            book={activeBook}
            store={store}
            onUpdateRecord={handleUpdateRecord}
            onClose={handleCloseBook}
          />
        ) : (
          <MinimalOpenBook
            book={activeBook}
            store={store}
            onUpdateRecord={handleUpdateRecord}
            onClose={handleCloseBook}
          />
        )
      )}
    </div>
  );
}
