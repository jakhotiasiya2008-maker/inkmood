"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, BookOpen, List, Loader2, RotateCcw } from "lucide-react";
import type { Book } from "@/lib/types";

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
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [previewPos, setPreviewPos] = useState<{
    left?: number;
    top?: number;
    bottom?: number;
    mobile?: boolean;
  } | null>(null);
  const [tappedKey, setTappedKey] = useState<string | null>(null);
  const [openingKey, setOpeningKey] = useState<string | null>(null);
  const [showListView, setShowListView] = useState(false);

  const showTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (showTimerRef.current !== null) {
      window.clearTimeout(showTimerRef.current);
      showTimerRef.current = null;
    }
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  useEffect(() => () => clearTimers(), []);

  const computePosition = (el: HTMLElement | null) => {
    if (typeof window === "undefined" || !el) return null;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const popW = 216;
    const popH = 468;
    if (vw < 640) {
      // Phone: anchor safely to bottom edge so Open Book & Add/Remove never clip
      return {
        bottom: 16,
        mobile: true,
      };
    }
    const rect = el.getBoundingClientRect();
    let left = rect.right + 12;
    if (left + popW > vw - 12) {
      left = Math.max(12, rect.left - popW - 12);
    }
    const top = Math.max(12, Math.min(vh - popH - 12, Math.round(rect.top - 12)));
    return { left, top, mobile: false };
  };

  const scheduleShowPreview = (book: Book, el: HTMLElement, immediate = false) => {
    clearTimers();
    const pos = computePosition(el);
    if (immediate) {
      setSelectedBook(book);
      setPreviewPos(pos);
      return;
    }
    showTimerRef.current = window.setTimeout(() => {
      setSelectedBook(book);
      setPreviewPos(pos);
    }, 150);
  };

  const scheduleHidePreview = () => {
    if (showTimerRef.current !== null) {
      window.clearTimeout(showTimerRef.current);
      showTimerRef.current = null;
    }
    hideTimerRef.current = window.setTimeout(() => {
      setSelectedBook(null);
      setPreviewPos(null);
      setTappedKey(null);
    }, 180);
  };

  const currentBook = selectedBook;
  const currentColor = currentBook
    ? SPINE_PALETTE[
        deterministicHash(currentBook.open_library_key) % SPINE_PALETTE.length
      ]
    : genreColor;

  const triggerOpen = (book: Book) => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      onOpenBook(book);
      return;
    }
    setOpeningKey(book.open_library_key);
    window.setTimeout(() => {
      setOpeningKey(null);
      onOpenBook(book);
    }, 260);
  };

  // Sort A-Z by title ignoring leading A, An, The (stays sorted as more books load)
  const sortedBooks = useMemo(() => {
    return [...books].sort((a, b) =>
      sortKeyTitle(a.title).localeCompare(sortKeyTitle(b.title))
    );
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
      className="im-genre-enter w-full pb-16 pt-4"
    >
      {/* Top Bar: visible Home button + genre heading + optional List View toggle */}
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
            <p className="font-mono-note text-[10px] uppercase tracking-[0.2em] text-[#cbb691]">
              Genre Library
            </p>
            <h1 className="font-serif-display text-2xl font-semibold text-[#f5e7c8] sm:text-3xl">
              {genreLabel}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowListView((v) => !v)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] border border-[#b58b42]/50 bg-[#22130b] px-3 py-1.5 text-xs font-medium text-[#e9d8b6] hover:bg-[#311d11]"
        >
          <List className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{showListView ? "Bookcase View" : "List View"}</span>
        </button>
      </div>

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
                      const width = 56 + ((h >> 3) % 16); // ~64px desktop, >=52px phone
                      const lean = h % 7 === 0 ? 4 : h % 9 === 0 ? -4 : 0;
                      const isActive =
                        currentBook?.open_library_key === book.open_library_key;
                      const isOpening = openingKey === book.open_library_key;

                      return (
                        <button
                          key={book.open_library_key}
                          type="button"
                          onMouseEnter={(e) => scheduleShowPreview(book, e.currentTarget)}
                          onMouseLeave={scheduleHidePreview}
                          onFocus={(e) => scheduleShowPreview(book, e.currentTarget, true)}
                          onBlur={scheduleHidePreview}
                          onClick={(e) => {
                            if (tappedKey === book.open_library_key) {
                              clearTimers();
                              setSelectedBook(null);
                              triggerOpen(book);
                            } else {
                              scheduleShowPreview(book, e.currentTarget, true);
                              setTappedKey(book.open_library_key);
                            }
                          }}
                          aria-label={`${book.title} by ${book.author}`}
                          title={`${book.title} — ${book.author}`}
                          style={{
                            backgroundColor: color,
                            height: `${height}px`,
                            width: `${width}px`,
                            transform: isOpening
                              ? undefined
                              : isActive
                              ? `translateY(-6px)${lean ? ` rotate(${lean}deg)` : ""}`
                              : lean
                              ? `rotate(${lean}deg)`
                              : undefined,
                            transformOrigin: "bottom center",
                            marginLeft: lean < 0 ? "6px" : undefined,
                            marginRight: lean > 0 ? "10px" : undefined,
                          }}
                          className={`gl-spine ${isActive ? "is-active" : ""} ${
                            isOpening ? "is-opening" : ""
                          }`}
                        >
                          <span className="im-spine-embroidery" aria-hidden="true" />
                          <span className="im-gold-band top-[10px]" aria-hidden="true" />
                          <div className="relative z-10 flex min-h-0 flex-1 flex-row-reverse items-center justify-center gap-0.5 py-1.5">
                            <span className="gl-title">
                              {shortenTitle(book.title)}
                            </span>
                            <span className="gl-author">
                              {shortenTitle(book.author, 20)}
                            </span>
                          </div>
                          <SpineCoverLabel
                            title={book.title}
                            src={book.cover_url}
                          />
                          <span className="im-gold-band bottom-[7px]" aria-hidden="true" />
                        </button>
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
                      const isActive =
                        currentBook?.open_library_key === book.open_library_key;
                      const isOpening = openingKey === book.open_library_key;

                      return (
                        <button
                          key={book.open_library_key}
                          type="button"
                          onMouseEnter={(e) => scheduleShowPreview(book, e.currentTarget)}
                          onMouseLeave={scheduleHidePreview}
                          onFocus={(e) => scheduleShowPreview(book, e.currentTarget, true)}
                          onBlur={scheduleHidePreview}
                          onClick={(e) => {
                            if (tappedKey === book.open_library_key) {
                              clearTimers();
                              setSelectedBook(null);
                              triggerOpen(book);
                            } else {
                              scheduleShowPreview(book, e.currentTarget, true);
                              setTappedKey(book.open_library_key);
                            }
                          }}
                          aria-label={`${book.title} by ${book.author}`}
                          title={`${book.title} — ${book.author}`}
                          style={{
                            backgroundColor: color,
                            height: `${height}px`,
                            width: `${width}px`,
                            transform: isOpening
                              ? undefined
                              : isActive
                              ? `translateY(-6px)${lean ? ` rotate(${lean}deg)` : ""}`
                              : lean
                              ? `rotate(${lean}deg)`
                              : undefined,
                            transformOrigin: "bottom center",
                            marginLeft: lean < 0 ? "6px" : undefined,
                            marginRight: lean > 0 ? "10px" : undefined,
                          }}
                          className={`gl-spine ${isActive ? "is-active" : ""} ${
                            isOpening ? "is-opening" : ""
                          }`}
                        >
                          <span className="im-spine-embroidery" aria-hidden="true" />
                          <span className="im-gold-band top-[10px]" aria-hidden="true" />
                          <div className="relative z-10 flex min-h-0 flex-1 flex-row-reverse items-center justify-center gap-0.5 py-1.5">
                            <span className="gl-title">
                              {shortenTitle(book.title)}
                            </span>
                            <span className="gl-author">
                              {shortenTitle(book.author, 20)}
                            </span>
                          </div>
                          <SpineCoverLabel
                            title={book.title}
                            src={book.cover_url}
                          />
                          <span className="im-gold-band bottom-[7px]" aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>

                  <div className="gl-divider" aria-hidden="true" />
                </div>
                <div className="gl-plank" aria-hidden="true" />
              </div>
            ))}
          </div>

          {/* Improved Floating Cover Preview beside the spine (~180px full uncropped cover) */}
          {currentBook && previewPos && (
            <div
              role="region"
              aria-label={`Preview: ${currentBook.title}`}
              onMouseEnter={clearTimers}
              onMouseLeave={scheduleHidePreview}
              style={
                previewPos.mobile
                  ? {
                      position: "fixed",
                      left: "50%",
                      bottom: `${previewPos.bottom ?? 16}px`,
                      transform: "translateX(-50%)",
                      width: "216px",
                      maxHeight: "calc(100dvh - 32px)",
                    }
                  : {
                      position: "fixed",
                      left: `${previewPos.left}px`,
                      top: `${previewPos.top}px`,
                      width: "216px",
                      maxHeight: "calc(100dvh - 24px)",
                    }
              }
              className="z-[120] flex flex-col items-center gap-2.5 overflow-y-auto rounded-sm border border-[#c9a45c]/65 bg-[#1b1008]/97 p-3.5 text-center shadow-[0_24px_48px_-12px_rgba(0,0,0,0.85)] transition-opacity duration-200 motion-reduce:transition-none"
            >
              <PreviewCover
                title={currentBook.title}
                author={currentBook.author}
                src={currentBook.cover_url}
                color={currentColor}
                large
              />
              <div className="w-full min-w-0">
                <p className="line-clamp-2 font-serif-display text-[15px] font-semibold leading-snug text-[#f7ecd2]">
                  {currentBook.title}
                </p>
                <p className="mt-0.5 line-clamp-1 text-xs italic text-[#d8c39b]">
                  {currentBook.author}
                </p>
              </div>
              <div className="flex w-full flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    clearTimers();
                    const b = currentBook;
                    setSelectedBook(null);
                    setTappedKey(null);
                    triggerOpen(b);
                  }}
                  className="brass-plate min-h-[38px] w-full rounded-[2px] px-3 py-1.5 text-xs font-bold uppercase tracking-wider"
                >
                  Open Book
                </button>
                {onAddToReading && (
                  <button
                    type="button"
                    onClick={() => {
                      clearTimers();
                      const b = currentBook;
                      setSelectedBook(null);
                      setTappedKey(null);
                      onAddToReading(b);
                    }}
                    className="min-h-[36px] w-full rounded-[2px] border border-[#c28e97]/65 bg-[#6b2d38] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#fdf5e6] hover:bg-[#7d3542]"
                  >
                    Add to Reading
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onToggleSave(currentBook)}
                  className="min-h-[36px] w-full rounded-[2px] border border-[#c9a45c]/55 px-3 py-1 text-xs uppercase tracking-wider text-[#f3e6cb] hover:bg-[#331e11]"
                >
                  {isSaved(currentBook) ? "Remove" : "Add"}
                </button>
              </div>
            </div>
          )}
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
    </section>
  );
}
