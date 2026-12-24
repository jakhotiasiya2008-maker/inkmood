"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface PreviewBook {
  id: string;
  title: string;
  author: string;
  coverId: number | null;
  color: string;
  ink: "foil" | "ink";
  material: "leather" | "cloth" | "linen";
  width: number; // >= 44px
  height: number; // px
  setLabel?: string;
  lean?: number; // degrees
}

const CUBBY_ONE: PreviewBook[] = [
  { id: "sh", title: "The Secret History", author: "Donna Tartt", coverId: 744854, color: "#5e2524", ink: "foil", material: "leather", width: 54, height: 248 },
  { id: "pir", title: "Piranesi", author: "Susanna Clarke", coverId: 10226290, color: "#223c3b", ink: "foil", material: "cloth", width: 46, height: 222 },
  { id: "cir", title: "Circe", author: "Madeline Miller", coverId: 8739376, color: "#8c6b36", ink: "ink", material: "cloth", width: 52, height: 240 },
  { id: "pp", title: "Pride and Prejudice", author: "Jane Austen", coverId: 14348537, color: "#283649", ink: "foil", material: "leather", width: 50, height: 234, setLabel: "VOL. I" },
  { id: "em", title: "Emma", author: "Jane Austen", coverId: null, color: "#283649", ink: "foil", material: "leather", width: 50, height: 234, setLabel: "VOL. II" },
  { id: "ll", title: "Legends & Lattes", author: "Travis Baldree", coverId: 13028635, color: "#68422b", ink: "foil", material: "cloth", width: 48, height: 228 },
  { id: "bc", title: "Before the Coffee Gets Cold", author: "Toshikazu Kawaguchi", coverId: 10138333, color: "#c9baa0", ink: "ink", material: "linen", width: 46, height: 214, lean: 6 },
];

const CUBBY_TWO_UPRIGHT: PreviewBook[] = [
  { id: "wh", title: "Wuthering Heights", author: "Emily Brontë", coverId: null, color: "#3d2822", ink: "foil", material: "leather", width: 50, height: 242 },
  { id: "je", title: "Jane Eyre", author: "Charlotte Brontë", coverId: null, color: "#4f2127", ink: "foil", material: "leather", width: 52, height: 246 },
  { id: "fr", title: "Frankenstein", author: "Mary Shelley", coverId: null, color: "#2b3d33", ink: "foil", material: "cloth", width: 48, height: 224 },
  { id: "dg", title: "The Picture of Dorian Gray", author: "Oscar Wilde", coverId: null, color: "#423447", ink: "foil", material: "cloth", width: 46, height: 230 },
  { id: "dr", title: "Dracula", author: "Bram Stoker", coverId: null, color: "#212124", ink: "foil", material: "leather", width: 52, height: 238 },
];

const FLAT_STACK: PreviewBook[] = [
  { id: "gg", title: "The Great Gatsby", author: "F. Scott Fitzgerald", coverId: null, color: "#243b4a", ink: "foil", material: "cloth", width: 170, height: 32 },
  { id: "ic", title: "Invisible Cities", author: "Italo Calvino", coverId: null, color: "#765432", ink: "foil", material: "cloth", width: 158, height: 28 },
  { id: "tm", title: "The Time Machine", author: "H. G. Wells", coverId: null, color: "#a8977c", ink: "ink", material: "linen", width: 146, height: 26 },
];

function PrintedSpineCover({
  coverId,
  title,
  ink,
}: {
  coverId: number | null;
  title: string;
  ink: "foil" | "ink";
}) {
  const [failed, setFailed] = useState(false);

  if (!coverId || failed) {
    return (
      <div
        aria-hidden="true"
        className={`rp-printed-emblem ${
          ink === "foil" ? "border-[#d8bc82]/55 text-[#d8bc82]/75" : "border-[#2a1f16]/45 text-[#2a1f16]/65"
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.2">
          <path d="M12 3l6 9-6 9-6-9 6-9z" />
          <circle cx="12" cy="12" r="2.2" />
        </svg>
      </div>
    );
  }

  return (
    <div className="rp-spine-cover-inset">
      <img
        src={`https://covers.openlibrary.org/b/id/${coverId}-S.jpg`}
        alt={`${title} miniature cover`}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
      <div aria-hidden="true" className="rp-spine-cover-curve" />
    </div>
  );
}

function UprightSpine({
  book,
  selected,
  onSelect,
}: {
  book: PreviewBook;
  selected: boolean;
  onSelect: () => void;
}) {
  const textClass =
    book.ink === "foil" ? "rp-text-foil" : "rp-text-ink";

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${book.title} by ${book.author}`}
      style={{
        backgroundColor: book.color,
        width: `${book.width}px`,
        height: `${book.height}px`,
        transform: book.lean ? `rotate(${book.lean}deg)` : undefined,
        transformOrigin: "bottom left",
        marginLeft: book.lean ? "6px" : undefined,
        marginRight: book.lean ? "18px" : undefined,
      }}
      className={`rp-spine rp-mat-${book.material} ${selected ? "is-selected" : ""}`}
    >
      {/* Headband edge & worn top crease */}
      <span aria-hidden="true" className="rp-headcap" />
      <span aria-hidden="true" className={`rp-crease top-[12px]`} />
      <span aria-hidden="true" className={`rp-crease bottom-[14px]`} />

      {/* Subtle matching-set mark */}
      {book.setLabel && (
        <span className={`rp-set-mark ${textClass}`}>{book.setLabel}</span>
      )}

      {/* Vertical Title & smaller Author */}
      <div className="rp-spine-text-wrap">
        <span className={`rp-spine-title ${textClass}`}>{book.title}</span>
        <span className={`rp-spine-author ${textClass}`}>{book.author}</span>
      </div>

      {/* Miniature Open Library cover printed into the spine (or plain emblem) */}
      <PrintedSpineCover
        coverId={book.coverId}
        title={book.title}
        ink={book.ink}
      />

      {/* Cylindrical spine curvature & crease lighting overlay */}
      <span aria-hidden="true" className="rp-spine-curve-shade" />
    </button>
  );
}

export default function ShelfPreviewPage() {
  const [selected, setSelected] = useState<PreviewBook>(CUBBY_ONE[0]);

  return (
    <div className="rp-wall relative -mb-16 -mt-6 ml-[calc(50%-50vw)] mr-[calc(50%-50vw)] min-h-[100dvh] w-screen pb-16 pt-6 sm:-mt-10">
      <div className="mx-auto max-w-6xl px-4 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] border border-[#b98f5c]/45 bg-[#20140e] px-3 py-1.5 text-xs font-medium text-[#e9d7b8] hover:border-[#d8b482]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back
            </Link>
            <div>
              <p className="font-mono-note text-[10px] uppercase tracking-[0.2em] text-[#a79c8e]">
                Photographic Shelf Study — One Section
              </p>
              <h1 className="font-serif-display text-xl font-semibold text-[#efe2c8] sm:text-2xl">
                Reddish-Brown Walnut &amp; Deep Teal-Black Back Panel
              </h1>
            </div>
          </div>
          <p className="text-xs text-[#a99e8f]">
            Click or use Tab + Enter on any spine
          </p>
        </div>
      </div>

      {/* Flat front-facing full-width wooden bookcase section */}
      <section
        aria-label="Finished bookcase shelf section"
        className="rp-case w-full"
      >
        {/* Top horizontal wooden shelf beam */}
        <div aria-hidden="true" className="rp-wood-beam h-5 w-full" />

        {/* Row of recessed cubbies separated by vertical wooden dividers */}
        <div className="rp-row-scroll flex w-full items-stretch">
          {/* Outer left vertical divider */}
          <div aria-hidden="true" className="rp-wood-divider w-5 shrink-0" />

          {/* CUBBY 1: 7 upright books incl. matching 2-vol set & leaning book */}
          <div className="rp-cubby flex min-w-max flex-1 items-end justify-start gap-[2px] px-5 pt-9">
            {CUBBY_ONE.map((book) => (
              <UprightSpine
                key={book.id}
                book={book}
                selected={selected.id === book.id}
                onSelect={() => setSelected(book)}
              />
            ))}
          </div>

          {/* Center vertical divider */}
          <div aria-hidden="true" className="rp-wood-divider w-6 shrink-0" />

          {/* CUBBY 2: 5 upright books + 1 flat stack of 3 horizontal books */}
          <div className="rp-cubby flex min-w-max flex-1 items-end justify-start gap-[2px] px-5 pt-9">
            {CUBBY_TWO_UPRIGHT.map((book) => (
              <UprightSpine
                key={book.id}
                book={book}
                selected={selected.id === book.id}
                onSelect={() => setSelected(book)}
              />
            ))}

            {/* Flat horizontal stack resting directly on the shelf wood */}
            <div className="ml-5 flex flex-col items-start justify-end">
              {[...FLAT_STACK].reverse().map((book) => {
                const isSel = selected.id === book.id;
                return (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => setSelected(book)}
                    aria-pressed={isSel}
                    aria-label={`${book.title} by ${book.author}`}
                    style={{
                      backgroundColor: book.color,
                      width: `${book.width}px`,
                      height: `${book.height}px`,
                    }}
                    className={`rp-flat-spine rp-mat-${book.material} ${
                      isSel ? "is-selected" : ""
                    }`}
                  >
                    <span
                      className={`truncate text-[10px] font-medium ${
                        book.ink === "foil" ? "rp-text-foil" : "rp-text-ink"
                      }`}
                    >
                      {book.title}
                    </span>
                    <span
                      className={`ml-2 shrink-0 text-[8.5px] opacity-80 ${
                        book.ink === "foil" ? "rp-text-foil" : "rp-text-ink"
                      }`}
                    >
                      {book.author.split(" ").pop()}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Outer right vertical divider */}
          <div aria-hidden="true" className="rp-wood-divider w-5 shrink-0" />
        </div>

        {/* Bottom horizontal wooden shelf plank with shadow underneath */}
        <div aria-hidden="true" className="rp-wood-beam h-6 w-full shadow-[0_14px_26px_rgba(0,0,0,0.65)]" />
      </section>

      {/* Quiet caption strip confirming keyboard/click selection */}
      <div className="mx-auto mt-6 max-w-6xl px-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#4b382d]/60 pt-3 text-xs text-[#d6c8b0]">
          <span>
            Selected: <strong className="text-[#f4e8d2]">{selected.title}</strong>{" "}
            <span className="italic text-[#b4a58f]">— {selected.author}</span>
            {selected.setLabel ? ` · Matching set (${selected.setLabel})` : ""}
          </span>
          <span className="text-[#9b8f80]">
            Real textures · Vertical title &amp; author · Open Library spine cover · Soft overhead light
          </span>
        </div>
      </div>
    </div>
  );
}
