"use client";

import React, { useEffect, useState } from "react";
import type { Book } from "@/lib/types";

/**
 * Tactile 3D book-opening transition:
 * Book lifts from shelf -> front cover opens -> pages turn into its world.
 * Respects prefers-reduced-motion automatically.
 */
export function BookOpeningOverlay({
  book,
  spineColor = "#4A3347",
  onComplete,
}: {
  book: Book | null;
  spineColor?: string;
  onComplete: () => void;
}) {
  const [stage, setStage] = useState<"idle" | "lifted" | "opened" | "turning">(
    "idle"
  );

  useEffect(() => {
    if (!book) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      const t = setTimeout(onComplete, 220);
      return () => clearTimeout(t);
    }

    const t1 = setTimeout(() => setStage("lifted"), 60);
    const t2 = setTimeout(() => setStage("opened"), 520);
    const t3 = setTimeout(() => setStage("turning"), 1020);
    const t4 = setTimeout(() => onComplete(), 1620);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [book, onComplete]);

  if (!book) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#181310]/80 px-6 text-center text-[#FAF7F1] backdrop-blur-sm"
      role="status"
      aria-label={`Opening ${book.title}`}
    >
      <div style={{ perspective: "1200px" }} className="mb-8">
        <div
          style={{
            transformStyle: "preserve-3d",
            transition: "transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)",
            transform:
              stage === "turning"
                ? "translateX(56px) scale(1.04) rotateY(-4deg)"
                : stage === "opened"
                ? "translateX(44px) translateY(-8px) scale(1.03) rotateY(-6deg)"
                : stage === "lifted"
                ? "translateY(-18px) scale(1.05) rotateY(-10deg)"
                : "translateY(0) scale(0.95)",
          }}
          className="relative h-[280px] w-[200px]"
        >
          {/* Inside cream pages */}
          <div className="absolute inset-y-1 left-0 right-1 flex flex-col justify-between rounded-r-xl border border-[#241D18]/15 bg-[#FAF5EB] p-5 text-left text-[#241D18] shadow-inner">
            <div>
              <p className="font-mono-note text-[10px] uppercase tracking-[0.2em] text-[#6A5F55]">
                Contents
              </p>
              <p className="font-serif-display mt-1 text-lg font-semibold leading-tight">
                {book.title}
              </p>
              <ul className="mt-4 space-y-1.5 text-xs text-[#5E3F29]">
                <li>I. Overview</li>
                <li>II. Mood Boards</li>
                <li>III. Quotes &amp; Notes</li>
                <li>IV. Reviews</li>
                <li>V. Aesthetic</li>
              </ul>
            </div>
            <p className="text-[10px] italic text-[#6A5F55]">
              Opening chapter world…
            </p>
          </div>

          {/* Turning leaf */}
          <div
            style={{
              transformOrigin: "left center",
              transition:
                "transform 0.68s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease",
              transform:
                stage === "turning" ? "rotateY(-150deg)" : "rotateY(0deg)",
              opacity: stage === "turning" ? 1 : 0,
            }}
            className="pointer-events-none absolute inset-y-1 left-0 right-1 rounded-r-xl border border-[#241D18]/10 bg-[#F3ECE0]"
          />

          {/* Front cover swinging open */}
          <div
            style={{
              transformOrigin: "left center",
              backfaceVisibility: "hidden",
              transition: "transform 0.78s cubic-bezier(0.22, 1, 0.36, 1)",
              transform:
                stage === "opened" || stage === "turning"
                  ? "rotateY(-158deg)"
                  : "rotateY(0deg)",
              backgroundColor: spineColor,
            }}
            className="absolute inset-0 flex flex-col justify-between rounded-r-xl rounded-l-sm p-5 text-left text-[#FAF7F1] shadow-2xl"
          >
            <span className="text-[10px] uppercase tracking-[0.2em] opacity-75">
              {book.author}
            </span>
            <div>
              <p className="font-serif-display text-2xl font-semibold leading-tight">
                {book.title}
              </p>
              <div className="mt-3 h-px w-10 bg-white/40" />
            </div>
          </div>
        </div>
      </div>

      <p className="font-serif-display text-lg font-medium">
        {stage === "turning"
          ? "Entering this book’s world…"
          : stage === "opened"
          ? "Opening the cover…"
          : `Lifting ${book.title} from the shelf…`}
      </p>
      <button
        type="button"
        onClick={onComplete}
        className="mt-4 text-xs text-white/65 underline-offset-4 hover:text-white hover:underline"
      >
        Skip animation
      </button>
    </div>
  );
}
