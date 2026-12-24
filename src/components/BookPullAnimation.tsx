"use client";

import React, { useEffect, useState } from "react";
import type { Book } from "@/lib/types";
import { BookCover } from "./BookCover";

export type BookPullPhase = "slide" | "center" | "open" | "close";

export function BookPullAnimation({
  book,
  direction = "open",
  onComplete,
}: {
  book: Book;
  direction?: "open" | "close";
  onComplete: () => void;
}) {
  const [phase, setPhase] = useState<BookPullPhase>(
    direction === "close" ? "open" : "slide"
  );
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const isReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(isReduced);

    if (isReduced) {
      const t = window.setTimeout(onComplete, 200);
      return () => window.clearTimeout(t);
    }

    if (direction === "open") {
      // 0ms: spine slides out -> 400ms: turns 90° to center showing front cover -> 900ms: cover swings open 180° -> 1500ms: reveal open book
      const t1 = window.setTimeout(() => setPhase("center"), 380);
      const t2 = window.setTimeout(() => setPhase("open"), 880);
      const t3 = window.setTimeout(onComplete, 1480);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
        window.clearTimeout(t3);
      };
    }

    // Closing reverses it smoothly back to the shelf
    const t1 = window.setTimeout(() => setPhase("center"), 50);
    const t2 = window.setTimeout(() => setPhase("close"), 480);
    const t3 = window.setTimeout(onComplete, 860);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [direction, onComplete]);

  if (reduced) {
    return (
      <div
        aria-hidden="true"
        className="bp-backdrop bp-fade-only"
      >
        <div className="w-[180px] overflow-hidden rounded shadow-2xl">
          <BookCover
            title={book.title}
            author={book.author}
            src={book.cover_url}
            className="aspect-[2/3] h-auto w-full rounded-none border-0"
          />
        </div>
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="bp-backdrop">
      <div className={`bp-book-3d phase-${phase}`}>
        {/* Solid aged paper block revealed when cover swings open */}
        <div className="bp-pages-block">
          <p className="text-lg font-semibold leading-tight">{book.title}</p>
          <p className="mt-1 text-xs italic opacity-80">{book.author}</p>
        </div>

        {/* Solid 3D spine thickness */}
        <div className="bp-spine-face">
          <span className="im-spine-gold-text text-[11px]">
            {book.title}
          </span>
        </div>

        {/* Solid front cover swinging open 180° from spine */}
        <div className="bp-front-cover">
          <BookCover
            title={book.title}
            author={book.author}
            src={book.cover_url}
            className="h-full w-full rounded-none border-0"
          />
        </div>
      </div>
    </div>
  );
}
