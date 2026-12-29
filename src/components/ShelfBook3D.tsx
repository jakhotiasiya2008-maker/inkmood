"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Book } from "@/lib/types";

function shorten(text: string, max = 22): string {
  const clean = text.trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

function upgradeCoverUrl(src: string | null): string | null {
  if (!src) return null;
  if (src.includes("covers.openlibrary.org")) {
    return src.replace(/-[SM]\.jpg(\?.*)?$/i, "-L.jpg$1");
  }
  return src;
}

export interface ShelfBook3DProps {
  book: Book;
  spineColor: string;
  height: number;
  width: number;
  /** Slight lean on the shelf at rest (deg) */
  lean?: number;
  /** Controlled by parent shelf so only ONE book can be out at a time */
  isHalfOut: boolean;
  /** Called on first click/tap to slide halfway out, or toggle back */
  onHalfOut: (book: Book, el: HTMLElement | null) => void;
  /** Called when closing a half-out book (Escape / outside click) */
  onReturn: () => void;
  /** Called after the full 3D pull-out -> turn -> cover-open animation finishes */
  onOpen: (book: Book) => void;
  /** Optional custom spine artwork (e.g. /cover.png for The Summer of Seventeen) */
  customSpineArt?: string | null;
  customSpinePosition?: string;
  /** Optional compact title shown on the spine */
  spineTitle?: string;
  /** Optional stitched motif rendered on genre spines */
  customMotif?: React.ReactNode;
  /** Skip cover label inset (e.g. for genre spines on the home shelf) */
  hideCoverLabel?: boolean;
  /** Skip the 3D book-open portal (e.g. when a genre spine opens its shelf page) */
  skipOpenPortal?: boolean;
}

/**
 * Shared real CSS 3D hardcover book component used on EVERY shelf:
 * Home Featured shelf, Home 15-genre shelf, and every Genre/Search inner shelf.
 */
export function ShelfBook3D({
  book,
  spineColor,
  height,
  width,
  lean = 0,
  isHalfOut,
  onHalfOut,
  onReturn,
  onOpen,
  customSpineArt = null,
  customSpinePosition = "center 78%",
  spineTitle,
  customMotif,
  hideCoverLabel = false,
  skipOpenPortal = false,
}: ShelfBook3DProps) {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const isPointerHoverRef = useRef(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const [labelFailed, setLabelFailed] = useState(false);
  const [stage, setStage] = useState<"idle" | "turn" | "open">("idle");
  const [startRect, setStartRect] = useState<DOMRect | null>(null);
  const [mounted, setMounted] = useState(false);

  const clearHoverTimer = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  useEffect(() => {
    setMounted(true);
    return () => clearHoverTimer();
  }, []);

  const coverSrc = coverFailed ? null : upgradeCoverUrl(book.cover_url);
  const labelSrc = labelFailed ? null : book.cover_url;
  const depth = Math.round(height * 0.62); // front-to-back book cover width

  // Handle Escape when this book is half-out
  useEffect(() => {
    if (!isHalfOut) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onReturn();
        btnRef.current?.blur();
      }
    };
    const onDocPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (btnRef.current && target && !btnRef.current.contains(target)) {
        // Ignore clicks inside the floating preview popover (it handles its own Open Book click)
        const el = target instanceof Element ? target : null;
        if (el?.closest("[data-sb3d-ignore-outside='true']")) return;
        onReturn();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onDocPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onDocPointerDown);
    };
  }, [isHalfOut, onReturn]);

  const startOpeningSequence = () => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || skipOpenPortal) {
      onReturn();
      onOpen(book);
      return;
    }
    const rect = btnRef.current?.getBoundingClientRect() || null;
    setStartRect(rect);
    setStage("turn");

    // Step 1 (~0.5s): pull fully out, move to centre, turn spine -> front cover
    window.setTimeout(() => {
      setStage("open");
    }, 520);

    // Step 2 (~0.5s): swing front cover open like a real book, then show book page
    window.setTimeout(() => {
      setStage("idle");
      setStartRect(null);
      onReturn();
      onOpen(book);
    }, 1060);
  };

  // Hover pull-out (desktop mouse only) with ~100ms delay so sweeping across shelves doesn't make books jump.
  // Attached to the steady non-moving .sb3d-slot wrapper so the hit-area never shifts or flickers.
  const handleSlotPointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || stage !== "idle") return;
    isPointerHoverRef.current = true;
    clearHoverTimer();
    hoverTimerRef.current = window.setTimeout(() => {
      if (isPointerHoverRef.current) {
        onHalfOut(book, btnRef.current);
      }
    }, 100);
  };

  const handleSlotPointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    isPointerHoverRef.current = false;
    clearHoverTimer();
    if (isHalfOut && stage === "idle") {
      onReturn();
    }
  };

  const handleFocus = () => {
    if (stage !== "idle") return;
    clearHoverTimer();
    if (!isHalfOut) {
      onHalfOut(book, btnRef.current);
    }
  };

  const handleBlur = () => {
    clearHoverTimer();
    if (isHalfOut && stage === "idle" && !isPointerHoverRef.current) {
      onReturn();
    }
  };

  const handleClick = () => {
    clearHoverTimer();
    if (stage !== "idle") return;
    if (!isHalfOut) {
      onHalfOut(book, btnRef.current);
    } else {
      startOpeningSequence();
    }
  };

  const spineBgImage = customSpineArt
    ? `url('${customSpineArt}')`
    : undefined;

  const displayTitle = spineTitle || shorten(book.title, 22);
  const displayAuthor = shorten(book.author, 20);

  // Rest vs tilted 3D pop-out: slides out, tilts & turns in true 3D to reveal the front cover
  const restTransform = lean ? `rotateZ(${lean}deg)` : "translate3d(0,0,0)";
  const halfOutTransform =
    "translate3d(0, -10px, 90px) rotateX(-6deg) rotateY(-46deg) scale(1.05)";

  const bookIsHiddenDuringPortal = stage !== "idle";

  return (
    <>
      <div
        className={`sb3d-slot ${isHalfOut ? "is-half-out" : ""}`}
        onPointerEnter={handleSlotPointerEnter}
        onPointerLeave={handleSlotPointerLeave}
        style={{
          width: `${width}px`,
          height: `${height}px`,
          marginLeft: lean < 0 ? "5px" : undefined,
          marginRight: lean > 0 ? "9px" : undefined,
        }}
      >
        {/* Small title & author label positioned cleanly above the tilted book */}
        {isHalfOut && stage === "idle" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-full left-0 z-50 mb-10 max-w-[210px] text-left drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]"
          >
            <p className="truncate font-serif-display text-xs font-semibold leading-tight text-[#f7ecd2]">
              {book.title}
            </p>
            {book.author && (
              <p className="truncate text-[10.5px] italic leading-tight text-[#e0c898]">
                {book.author}
              </p>
            )}
          </div>
        )}

        <button
          ref={btnRef}
          type="button"
          onClick={handleClick}
          onFocus={handleFocus}
          onBlur={handleBlur}
          aria-expanded={isHalfOut}
          aria-label={book.author ? `${book.title} by ${book.author}` : book.title}
          title={book.author ? `${book.title} — ${book.author}` : book.title}
          className={`sb3d-book ${isHalfOut ? "is-half-out" : ""}`}
          style={{
            width: `${width}px`,
            height: `${height}px`,
            transform: isHalfOut ? halfOutTransform : restTransform,
            opacity: bookIsHiddenDuringPortal ? 0 : 1,
          }}
        >
          {/* Contact shadow cast onto the wooden plank */}
          <span className="sb3d-shadow" aria-hidden="true" />

          {/* SPINE FACE (faces reader at rest) */}
          <span
            className="sb3d-face sb3d-spine"
            style={{
              width: `${width}px`,
              height: `${height}px`,
              backgroundColor: spineColor,
              backgroundImage: spineBgImage,
              backgroundSize: customSpineArt ? "cover" : undefined,
              backgroundPosition: customSpineArt
                ? customSpinePosition
                : undefined,
            }}
          >
            <span className="im-spine-embroidery" aria-hidden="true" />
            <span className="im-gold-band top-[10px]" aria-hidden="true" />
            {customSpineArt ? (
              <span className="relative z-10 my-auto flex flex-col items-center justify-center rounded-[2px] border border-[#d4b168]/75 bg-[#22120a] px-1.5 py-3 shadow-[0_6px_14px_rgba(0,0,0,0.72)]">
                <span className="flex flex-row-reverse items-center justify-center gap-1">
                  <span
                    className="font-serif-display font-semibold tracking-[0.02em] text-[#fbf1dc]"
                    style={{
                      writingMode: "vertical-rl",
                      transform: "rotate(180deg)",
                      fontSize: "13px",
                      lineHeight: 1.05,
                    }}
                  >
                    {displayTitle}
                  </span>
                  {book.author && (
                    <span
                      className="font-serif-display italic text-[#e3c993]"
                      style={{
                        writingMode: "vertical-rl",
                        transform: "rotate(180deg)",
                        fontSize: "10.5px",
                        lineHeight: 1.05,
                      }}
                    >
                      {book.author}
                    </span>
                  )}
                </span>
              </span>
            ) : (
              <span className="relative z-10 flex min-h-0 flex-1 flex-row-reverse items-center justify-center gap-0.5 py-2">
                <span className="gl-title">{displayTitle}</span>
                {book.author && <span className="gl-author">{displayAuthor}</span>}
              </span>
            )}
            {customMotif}
            {!customSpineArt && !hideCoverLabel && (
              labelSrc ? (
                <span aria-hidden="true" className="gl-cover-label">
                  <img
                    src={labelSrc}
                    alt=""
                    loading="lazy"
                    onError={() => setLabelFailed(true)}
                    className="h-full w-full object-cover"
                  />
                </span>
              ) : (
                <span
                  aria-hidden="true"
                  className="gl-cover-label flex items-center justify-center text-[#d8bc82]/80"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.3"
                  >
                    <path d="M12 3l6 9-6 9-6-9 6-9z" />
                    <circle cx="12" cy="12" r="2" />
                  </svg>
                </span>
              )
            )}
            <span className="im-gold-band bottom-[7px]" aria-hidden="true" />
          </span>

          {/* RIGHT SIDE / FRONT COVER FACE (visible as book tips & turns!) */}
          <span
            className="sb3d-face sb3d-side-cover"
            style={{
              width: `${depth}px`,
              height: `${height}px`,
              left: `${width}px`,
              backgroundColor: spineColor,
            }}
          >
            {coverSrc ? (
              <img
                src={coverSrc}
                alt=""
                onError={() => setCoverFailed(true)}
                className="h-full w-full object-contain bg-[#1b1008]"
              />
            ) : (
              <span className="flex h-full w-full flex-col items-center justify-center border border-[#d7b676]/45 p-3 text-center text-[#f4e4bf]">
                <span className="font-serif-display text-xs font-semibold leading-snug">
                  {book.title}
                </span>
                <span className="mt-1 text-[10px] italic text-[#d8c49e]">
                  {book.author}
                </span>
              </span>
            )}
          </span>

          {/* LEFT SIDE / BACK COVER */}
          <span
            className="sb3d-face sb3d-back-cover"
            style={{
              width: `${depth}px`,
              height: `${height}px`,
              left: `-${depth}px`,
              backgroundColor: spineColor,
            }}
          />

          {/* TOP PAGE BLOCK (recessed behind the spine lip, thin cream strip when tilted) */}
          <span
            className="sb3d-face sb3d-top-pages"
            style={{
              width: `${Math.max(12, width - 6)}px`,
              height: `${Math.max(20, depth - 8)}px`,
              left: "3px",
              top: `-${Math.max(20, depth - 8) - 2}px`,
            }}
          />

          {/* FORE-EDGE PAGES (between front and back covers) */}
          <span
            className="sb3d-face sb3d-fore-pages"
            style={{
              width: `${Math.max(12, width - 6)}px`,
              height: `${height - 10}px`,
              left: "3px",
              top: "5px",
              transform: `translateZ(-${depth - 2}px)`,
            }}
          />
        </button>
      </div>

      {/* PORTAL: Full 3D pull-out -> move to centre -> turn spine to front cover -> open like a real book */}
      {mounted &&
        stage !== "idle" &&
        createPortal(
          <div
            className="sb3d-portal-backdrop"
            role="presentation"
            aria-hidden="true"
          >
            <div
              className={`sb3d-portal-book ${
                stage === "open" ? "is-open" : "is-turn"
              }`}
              style={{
                // Starting position fallback
                ["--sb3d-start-x" as string]: startRect
                  ? `${startRect.left + startRect.width / 2 - window.innerWidth / 2}px`
                  : "0px",
                ["--sb3d-start-y" as string]: startRect
                  ? `${startRect.top + startRect.height / 2 - window.innerHeight / 2}px`
                  : "0px",
              }}
            >
              {/* Inside right page revealed when cover swings open */}
              <div className="sb3d-portal-pages">
                <p className="font-serif-display text-lg font-semibold text-[#2a1b12]">
                  {book.title}
                </p>
                <p className="mt-1 text-xs italic text-[#6e523a]">
                  by {book.author}
                </p>
              </div>

              {/* Front hardcover that swings open 162° from spine (warm cream inside face, zero mirrored text) */}
              <div
                className="sb3d-portal-cover"
                style={{ backgroundColor: spineColor }}
              >
                <div className="sb3d-portal-cover-front">
                  {coverSrc ? (
                    <img
                      src={coverSrc}
                      alt={`${book.title} cover`}
                      className="h-full w-full object-contain bg-[#1b1008]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center border border-[#d7b676]/55 p-6 text-center text-[#f4e4bf]">
                      <p className="font-serif-display text-xl font-semibold">
                        {book.title}
                      </p>
                      <p className="mt-2 text-xs italic text-[#d8c49e]">
                        {book.author}
                      </p>
                    </div>
                  )}
                </div>
                <div className="sb3d-portal-cover-back" aria-hidden="true" />
              </div>

              {/* Spine attached to the left side */}
              <div
                className="sb3d-portal-spine"
                style={{
                  backgroundColor: spineColor,
                  backgroundImage: spineBgImage,
                  backgroundSize: customSpineArt ? "cover" : undefined,
                  backgroundPosition: customSpineArt
                    ? customSpinePosition
                    : undefined,
                }}
              />
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
