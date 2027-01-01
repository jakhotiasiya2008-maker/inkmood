"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Compass,
  Feather,
  Flame,
  Flower2,
  List,
  Loader2,
  Mail,
  MessageSquare,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import type { Book } from "@/lib/types";
import { ShelfBook3D } from "./ShelfBook3D";
import { GenreCommunityPanel } from "./GenreCommunityPanel";

// Deep muted vintage cloth & leather palette matching landing page
const SPINE_PALETTE = [
  "#5d1f22", // oxblood burgundy
  "#1e3d2d", // forest green
  "#1b2d47", // midnight navy
  "#7b5a1e", // antique ochre
  "#1f404a", // deep teal
  "#4a2d1a", // dark walnut brown
  "#452135", // plum wine
  "#383322", // olive buckram
];

function deterministicHash(str: string) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

function sortKeyTitle(title: string): string {
  return title
    .trim()
    .replace(/^(a|an|the)\s+/i, "")
    .toLowerCase();
}

function shortenTitle(title: string, max = 22) {
  const clean = title.trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

function SpineCoverLabel({
  title,
  src,
}: {
  title: string;
  src: string | null;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        aria-hidden="true"
        className="gl-cover-label flex items-center justify-center text-[#d8bc82]/80"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.3">
          <path d="M12 3l6 9-6 9-6-9 6-9z" />
          <circle cx="12" cy="12" r="2" />
        </svg>
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="gl-cover-label">
      <img
        src={src}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

function upgradeCoverUrl(src: string | null): string | null {
  if (!src) return null;
  if (src.includes("covers.openlibrary.org")) {
    return src.replace(/-[SM]\.jpg(\?.*)?$/i, "-L.jpg$1");
  }
  return src;
}

function PreviewCover({
  title,
  author,
  src,
  color,
  large = false,
}: {
  title: string;
  author?: string;
  src: string | null;
  color: string;
  large?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = upgradeCoverUrl(src);

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (!resolvedSrc || failed) {
    return (
      <div
        aria-hidden="true"
        style={{ backgroundColor: color }}
        className={`flex shrink-0 flex-col items-center justify-center rounded-[2px] border border-[#d7b676]/65 text-center text-[#f4e4bf] shadow-inner ${
          large
            ? "aspect-[2/3] w-[180px] p-4"
            : "h-24 w-16 p-1.5"
        }`}
      >
        <div
          className={`flex h-full w-full flex-col items-center justify-center border border-[#d7b676]/40 ${
            large ? "px-3 py-4" : "p-1"
          }`}
        >
          <span
            className={`font-serif-display font-semibold leading-tight ${
              large ? "line-clamp-4 text-[16px]" : "line-clamp-3 text-[9px]"
            }`}
          >
            {title}
          </span>
          {large && author && (
            <span className="mt-2 line-clamp-2 text-[12px] italic text-[#dfcaa0]">
              {author}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={`${title} cover`}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={
        large
          ? "max-h-[270px] w-[180px] shrink-0 rounded-[2px] border border-[#d7b676]/45 bg-[#120b06] object-contain shadow-lg"
          : "h-24 w-16 shrink-0 rounded-[2px] border border-[#d7b676]/45 object-cover shadow-md"
      }
    />
  );
}

type GenreThemeId =
  | "mystery"
  | "philosophy"
  | "fantasy"
  | "romance"
  | "horror"
  | "science-fiction"
  | "classics"
  | "historical-fiction"
  | "ya"
  | "poetry"
  | "adventure"
  | "biography"
  | "graphic-novels"
  | "non-fiction"
  | "self-help";

interface GenreRoomMeta {
  theme: GenreThemeId;
  light: boolean;
  eyebrow: string;
  tagline: string;
  stamp: string;
  icon: "search" | "feather" | "flame" | "flower" | "mail" | "sparkles" | "compass" | "book";
}

function resolveGenreRoom(label: string): GenreRoomMeta | null {
  const k = label.trim().toLowerCase();
  if (k.includes("mystery")) {
    return {
      theme: "mystery",
      light: false,
      eyebrow: "Case File · Genre Library",
      tagline: "Dim lamplight, fog & open case files — hover a spine to inspect a clue.",
      stamp: "Dossier No. 03",
      icon: "search",
    };
  }
  if (k.includes("philosophy")) {
    return {
      theme: "philosophy",
      light: true,
      eyebrow: "Study Room · Genre Library",
      tagline: "Soft daylight, pale stone & marble margins — linger over every shelf.",
      stamp: "Colonnade Study",
      icon: "feather",
    };
  }
  if (k.includes("fantasy")) {
    return {
      theme: "fantasy",
      light: false,
      eyebrow: "Candlelit Tavern · Genre Library",
      tagline: "Deep green, antique gold, inked maps & wax seals — pull a tale from the hearth.",
      stamp: "Tavern Noticeboard",
      icon: "flame",
    };
  }
  if (k.includes("romance")) {
    return {
      theme: "romance",
      light: true,
      eyebrow: "Rose Parlour · Genre Library",
      tagline: "Warm blush, pressed flowers & handwritten letters — linger between chapters.",
      stamp: "Sealed with Rose",
      icon: "flower",
    };
  }
  if (k.includes("horror")) {
    return {
      theme: "horror",
      light: false,
      eyebrow: "Midnight Cellar · Genre Library",
      tagline: "Near-black walls, muted crimson & a flickering candle — read with the lights on.",
      stamp: "After Midnight",
      icon: "flame",
    };
  }
  if (k.includes("science")) {
    return {
      theme: "science-fiction",
      light: false,
      eyebrow: "Observatory Deck · Genre Library",
      tagline: "Midnight blue, cool cyan glow & star charts — chart your next orbit.",
      stamp: "Sector 07",
      icon: "sparkles",
    };
  }
  if (k.includes("classic")) {
    return {
      theme: "classics",
      light: false,
      eyebrow: "Grand Library · Genre Library",
      tagline: "Rich mahogany, antique parchment & gold-leaf ribbons — timeless editions await.",
      stamp: "Folio Reserve",
      icon: "book",
    };
  }
  if (k.includes("historical")) {
    return {
      theme: "historical-fiction",
      light: false,
      eyebrow: "Archivist's Room · Genre Library",
      tagline: "Warm sepia, aged walnut, vintage postmarks & wax-sealed letters.",
      stamp: "Archive Drawer",
      icon: "mail",
    };
  }
  if (k.includes("young adult") || k.includes("contemporary")) {
    return {
      theme: "ya",
      light: false,
      eyebrow: "Golden Hour · Genre Library",
      tagline: "Warm sunlit honey-oak, Polaroid pins & margin notes from unforgettable summers.",
      stamp: "Veranda Shelf",
      icon: "sparkles",
    };
  }
  if (k.includes("poetry")) {
    return {
      theme: "poetry",
      light: false,
      eyebrow: "Inkwell Table · Genre Library",
      tagline: "Dusty plum, pressed blossoms & dip-pen stanzas worth reading twice.",
      stamp: "Verse & Petal",
      icon: "feather",
    };
  }
  if (k.includes("adventure")) {
    return {
      theme: "adventure",
      light: false,
      eyebrow: "Atlas Room · Genre Library",
      tagline: "Warm terracotta, weathered teak, brass compass rose & torn map edges.",
      stamp: "Field Chart",
      icon: "compass",
    };
  }
  if (k.includes("biography")) {
    return {
      theme: "biography",
      light: false,
      eyebrow: "Portrait Gallery · Genre Library",
      tagline: "Deep chestnut, muted ochre & vintage archive labels celebrating remarkable lives.",
      stamp: "Gallery Ledger",
      icon: "book",
    };
  }
  if (k.includes("graphic")) {
    return {
      theme: "graphic-novels",
      light: false,
      eyebrow: "Folio Studio · Genre Library",
      tagline: "Charcoal, warm mustard, halftone corners & bold illustrated storytelling.",
      stamp: "Issue No. 01",
      icon: "sparkles",
    };
  }
  if (k.includes("non-fiction") || k.includes("nonfiction")) {
    return {
      theme: "non-fiction",
      light: false,
      eyebrow: "Reference Desk · Genre Library",
      tagline: "Crisp dark slate, muted brass & index-card tabs for curious minds.",
      stamp: "Catalog Index",
      icon: "book",
    };
  }
  if (k.includes("self-help") || k.includes("self help")) {
    return {
      theme: "self-help",
      light: true,
      eyebrow: "Morning Corner · Genre Library",
      tagline: "Soft warm ivory, calm sage green & pale ash wood for unhurried reflection.",
      stamp: "Quiet Page",
      icon: "feather",
    };
  }
  return null;
}

function RoomIcon({ icon, className }: { icon: GenreRoomMeta["icon"]; className?: string }) {
  switch (icon) {
    case "search":
      return <Search className={className} aria-hidden="true" />;
    case "feather":
      return <Feather className={className} aria-hidden="true" />;
    case "flame":
      return <Flame className={className} aria-hidden="true" />;
    case "flower":
      return <Flower2 className={className} aria-hidden="true" />;
    case "mail":
      return <Mail className={className} aria-hidden="true" />;
    case "sparkles":
      return <Sparkles className={className} aria-hidden="true" />;
    case "compass":
      return <Compass className={className} aria-hidden="true" />;
    default:
      return <BookOpen className={className} aria-hidden="true" />;
  }
}

export function GenreShelfView({
  genreLabel,
  genreColor,
  books,
  loading,
  error,
  onRetry,
  onHome,
  onOpenBook,
  onToggleSave,
  onAddToReading,
  isSaved,
}: {
  genreLabel: string;
  genreColor: string;
  books: Book[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onHome: () => void;
  onOpenBook: (book: Book) => void;
  onToggleSave: (book: Book) => void;
  onAddToReading?: (book: Book) => void;
  isSaved: (book: Book) => boolean;
}) {
  const [tappedKey, setTappedKey] = useState<string | null>(null);
  const [showListView, setShowListView] = useState(false);

  const roomMeta = resolveGenreRoom(genreLabel);
  const genreTheme = roomMeta?.theme;
  const isLightTheme = Boolean(roomMeta?.light);

  // Escape smoothly returns any half-slid-out book back into the shelf
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && tappedKey) {
        setTappedKey(null);
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [tappedKey]);

  const triggerOpen = (book: Book) => {
    onOpenBook(book);
  };

  // Sort A-Z by title ignoring leading A, An, The — keep The Summer of Seventeen pinned first
  const sortedBooks = useMemo(() => {
    return [...books].sort((a, b) => {
      if (a.open_library_key === "isbn-9789334640229") return -1;
      if (b.open_library_key === "isbn-9789334640229") return 1;
      return sortKeyTitle(a.title).localeCompare(sortKeyTitle(b.title));
    });
  }, [books]);

  // Arrange sorted books left-to-right across each row, then down to the next shelf
  const rows: Array<[Book[], Book[]]> = [];
  for (let i = 0; i < sortedBooks.length; i += 8) {
    const slice = sortedBooks.slice(i, i + 8);
    const mid = Math.ceil(slice.length / 2);
    rows.push([slice.slice(0, mid), slice.slice(mid)]);
  }

  return (
    <section
      aria-label={`${genreLabel} library bookcase`}
      data-genre-theme={genreTheme}
      data-theme-mode={isLightTheme ? "light" : "dark"}
      className="genre-room im-genre-enter w-full pb-16 pt-4"
    >
      {/* Top Bar: visible Home button + genre heading + Join the discussion link + optional List View toggle */}
      <div className="mx-auto mb-4 flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onHome}
            className="brass-plate inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.12em]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Home
          </button>
          <div>
            <p
              className={`font-mono-note inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] ${
                isLightTheme ? "text-[#5f4d3b]" : "text-[#cbb691]"
              }`}
            >
              {roomMeta ? (
                <>
                  <RoomIcon
                    icon={roomMeta.icon}
                    className={`h-3 w-3 ${isLightTheme ? "text-[#7a4b3a]" : "text-[#e4c580]"}`}
                  />
                  {roomMeta.eyebrow}
                </>
              ) : (
                "Genre Library"
              )}
            </p>
            <h1
              className={`font-serif-display text-2xl font-semibold sm:text-3xl ${
                isLightTheme ? "text-[#241c17]" : "text-[#f5e7c8]"
              }`}
            >
              {genreLabel}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Small jump link scrolling down to this genre's community inside the same room */}
          <a
            href="#genre-community"
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] border px-3 py-1.5 text-xs font-semibold transition ${
              isLightTheme
                ? "border-[#8a6f52]/45 bg-[#fffdf9] text-[#2b221a] hover:bg-[#f2e8df]"
                : genreTheme === "mystery"
                ? "border-[#9fb2ca]/45 bg-[#131d2a] text-[#e4ebf5] hover:bg-[#1c2a3c]"
                : genreTheme === "science-fiction"
                ? "border-[#72c6d4]/45 bg-[#0f222d] text-[#d8f1f5] hover:bg-[#163140]"
                : "border-[#b58b42]/50 bg-[#22130b] text-[#e9d8b6] hover:bg-[#311d11]"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            Spill the Ink
          </a>

          <button
            type="button"
            onClick={() => setShowListView((v) => !v)}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] border px-3 py-1.5 text-xs font-medium transition ${
              isLightTheme
                ? "border-[#8a6f52]/45 bg-[#fffdf9] text-[#2b221a] hover:bg-[#f2e8df]"
                : genreTheme === "mystery"
                ? "border-[#9fb2ca]/45 bg-[#131d2a] text-[#e4ebf5] hover:bg-[#1c2a3c]"
                : genreTheme === "science-fiction"
                ? "border-[#72c6d4]/45 bg-[#0f222d] text-[#d8f1f5] hover:bg-[#163140]"
                : "border-[#b58b42]/50 bg-[#22130b] text-[#e9d8b6] hover:bg-[#311d11]"
            }`}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{showListView ? "Bookcase View" : "List View"}</span>
          </button>
        </div>
      </div>

      {/* Subtle thematic room accent strip */}
      {roomMeta && (
        <div
          className={`mx-auto mb-4 flex max-w-[1440px] items-center justify-between gap-3 px-3 text-[11px] sm:px-6 ${
            isLightTheme ? "text-[#584738]" : "text-[#d9cbb0]"
          }`}
        >
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 ${
              isLightTheme
                ? "border-[#8a6f52]/30 bg-[#fffdf9]/90"
                : "border-[#c9a45c]/30 bg-[#140e0a]/65"
            }`}
          >
            <RoomIcon
              icon={roomMeta.icon}
              className={`h-3.5 w-3.5 shrink-0 ${
                isLightTheme ? "text-[#7a4b3a]" : "text-[#e4c580]"
              }`}
            />
            <span>{roomMeta.tagline}</span>
          </span>
          <span
            className={`hidden rounded-[2px] border px-2.5 py-0.5 font-mono-note text-[9.5px] uppercase tracking-[0.18em] sm:inline-block ${
              isLightTheme
                ? "border-[#8a6f52]/25 bg-[#fffdf9]/85 text-[#664e36]"
                : "border-[#c9a45c]/28 bg-[#140e0a]/60 text-[#e4c580]"
            }`}
          >
            {roomMeta.stamp}
          </span>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div
          role="status"
          aria-live="polite"
          className="gl-case flex min-h-[380px] flex-col items-center justify-center px-6 py-20 text-center"
        >
          <Loader2 className="h-7 w-7 animate-spin text-[#d8b66c]" />
          <p className="mt-3 font-serif-display text-lg text-[#f2dfb6]">
            Gathering {genreLabel} volumes...
          </p>
          <p className="mt-1 text-xs text-[#b9a27c]">
            Fetching titles &amp; covers from Open Library.
          </p>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div
          role="alert"
          className="gl-case flex flex-col items-center justify-center px-6 py-16 text-center"
        >
          <AlertCircle className="h-7 w-7 text-[#e08b7d]" />
          <p className="mt-3 font-serif-display text-xl text-[#f5e5cf]">
            We couldn’t reach this shelf right now
          </p>
          <p className="mt-1 max-w-md text-xs text-[#d6b9ac]">
            {error} Please check your connection and try again, or return Home to pick another genre.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={onRetry}
              className="brass-plate inline-flex min-h-[42px] items-center gap-1.5 rounded-[2px] px-4 py-2 text-xs font-bold uppercase tracking-wider"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </button>
            <button
              type="button"
              onClick={onHome}
              className="min-h-[42px] rounded-[2px] border border-[#b58b42]/50 px-4 py-2 text-xs uppercase tracking-wider text-[#e9d8b6] hover:bg-[#331e11]"
            >
              Home
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && books.length === 0 && (
        <div className="gl-case flex flex-col items-center justify-center px-6 py-16 text-center">
          <BookOpen className="h-7 w-7 text-[#cbb691]" />
          <p className="mt-3 font-serif-display text-xl text-[#f2dfb6]">
            This shelf is quiet for now
          </p>
          <p className="mt-1 text-xs text-[#b9a27c]">
            No books were returned for {genreLabel}.
          </p>
          <button
            type="button"
            onClick={onHome}
            className="brass-plate mt-4 min-h-[42px] rounded-[2px] px-4 py-2 text-xs font-bold uppercase tracking-wider"
          >
            Back to Home
          </button>
        </div>
      )}

      {/* DEFAULT: Full-screen dark brown wooden bookcase with vertical dividers & packed upright spines */}
      {!loading && !error && books.length > 0 && !showListView && (
        <>
          <div className="gl-case">
            <div className="carved-vine-crown">
              <span className="carved-rosette left-2.5" aria-hidden="true" />
              <span className="brass-genre-plate">
                <span className="brass-rivet" aria-hidden="true" />
                {genreLabel}
                <span className="brass-rivet" aria-hidden="true" />
              </span>
              <span className="carved-rosette right-2.5" aria-hidden="true" />
            </div>
            {rows.map(([leftBay, rightBay], rowIdx) => (
              <div key={`gl-row-${rowIdx}`}>
                <div className="gl-row-wrap">
                  <div className="gl-divider" aria-hidden="true" />

                  <div className="gl-bay">
                    {leftBay.map((book, idx) => {
                      const h = deterministicHash(book.open_library_key + rowIdx + idx);
                      const color = SPINE_PALETTE[h % SPINE_PALETTE.length];
                      const height = 226 + (h % 42);
                      const width = 56 + ((h >> 3) % 16);
                      const lean = h % 7 === 0 ? 4 : h % 9 === 0 ? -4 : 0;
                      const isSummerCover =
                        book.open_library_key === "isbn-9789334640229";

                      return (
                        <ShelfBook3D
                          key={book.open_library_key}
                          book={book}
                          spineColor={isSummerCover ? "#7b4e14" : color}
                          height={isSummerCover ? 276 : height}
                          width={isSummerCover ? 84 : width}
                          lean={isSummerCover ? 0 : lean}
                          isHalfOut={tappedKey === book.open_library_key}
                          customSpineArt={isSummerCover ? "/summer-spine-bg.png" : null}
                          customSpinePosition={isSummerCover ? "center 50%" : undefined}
                          spineTitle={isSummerCover ? "The Summer of Seventeen" : undefined}
                          onHalfOut={(b) => setTappedKey(b.open_library_key)}
                          onReturn={() => setTappedKey(null)}
                          onOpen={(b) => {
                            setTappedKey(null);
                            onOpenBook(b);
                          }}
                        />
                      );
                    })}
                  </div>

                  {/* Center vertical wood divider */}
                  <div className="gl-divider" aria-hidden="true" />

                  <div className="gl-bay">
                    {rightBay.map((book, idx) => {
                      const h = deterministicHash(book.open_library_key + "r" + rowIdx + idx);
                      const color = SPINE_PALETTE[h % SPINE_PALETTE.length];
                      const height = 226 + (h % 42);
                      const width = 56 + ((h >> 3) % 16);
                      const lean = h % 8 === 0 ? -4 : h % 11 === 0 ? 4 : 0;
                      const isSummerCover =
                        book.open_library_key === "isbn-9789334640229";

                      return (
                        <ShelfBook3D
                          key={book.open_library_key}
                          book={book}
                          spineColor={isSummerCover ? "#7b4e14" : color}
                          height={isSummerCover ? 276 : height}
                          width={isSummerCover ? 84 : width}
                          lean={isSummerCover ? 0 : lean}
                          isHalfOut={tappedKey === book.open_library_key}
                          customSpineArt={isSummerCover ? "/summer-spine-bg.png" : null}
                          customSpinePosition={isSummerCover ? "center 50%" : undefined}
                          spineTitle={isSummerCover ? "The Summer of Seventeen" : undefined}
                          onHalfOut={(b) => setTappedKey(b.open_library_key)}
                          onReturn={() => setTappedKey(null)}
                          onOpen={(b) => {
                            setTappedKey(null);
                            onOpenBook(b);
                          }}
                        />
                      );
                    })}
                  </div>

                  <div className="gl-divider" aria-hidden="true" />
                </div>
                <div className="gl-plank" aria-hidden="true" />
              </div>
            ))}
          </div>
        </>
      )}

      {/* OPTIONAL List View (never the default) */}
      {!loading && !error && books.length > 0 && showListView && (
        <div className="mx-auto max-w-5xl px-3 sm:px-6">
          <ul className="flex flex-col gap-3">
            {books.map((book) => {
              const color =
                SPINE_PALETTE[
                  deterministicHash(book.open_library_key) % SPINE_PALETTE.length
                ];
              return (
                <li
                  key={book.open_library_key}
                  className="flex items-center gap-3.5 rounded-sm border border-[#b58b42]/35 bg-[#1f1209]/95 p-3"
                >
                  <PreviewCover
                    title={book.title}
                    src={book.cover_url}
                    color={color}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-serif-display text-base font-semibold text-[#f7ecd2]">
                      {book.title}
                    </p>
                    <p className="text-xs italic text-[#cbb691]">
                      {book.author}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => triggerOpen(book)}
                        className="brass-plate min-h-[36px] rounded-[2px] px-3 text-xs font-bold uppercase tracking-wider"
                      >
                        Open Book
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleSave(book)}
                        className="min-h-[36px] rounded-[2px] border border-[#b58b42]/55 px-3 text-xs text-[#f3e6cb] hover:bg-[#331e11]"
                      >
                        {isSaved(book) ? "Remove" : "Add"}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {/* COMMUNITY SECTION: directly below the shelves so it feels like one room */}
      <div
        id="genre-community"
        className="genre-room-rule mt-12 scroll-mt-6 border-t border-[#b58b42]/25 pt-10"
      >
        <GenreCommunityPanel
          genreLabel={genreLabel}
          availableBookTitles={books.map((b) => b.title)}
          availableBooks={books.map((b) => ({
            title: b.title,
            coverUrl: b.cover_url,
          }))}
        />
      </div>
    </section>
  );
}
