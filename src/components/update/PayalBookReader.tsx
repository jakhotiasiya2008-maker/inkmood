"use client";

import React, { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  PenLine,
  Star,
  X,
} from "lucide-react";
import { BRAND_MASTHEAD, BRAND_NAME } from "@/lib/brand";
import type { BookRecord, BookReview } from "@/lib/library-store";
import {
  PAYAL_BIO,
  PAYAL_BOOK_DETAILS,
  PAYAL_WEBSITE_URL,
} from "@/lib/payal-books";

type PayalSection = "contents" | "about" | "author" | "reviews" | "mementos";

const SECTIONS: Array<{
  id: PayalSection;
  num: string;
  title: string;
  sub: string;
}> = [
  { id: "about", num: "I", title: "About this book", sub: "Overview, themes & who it's for" },
  { id: "author", num: "II", title: "About the author", sub: "Payal Patnaik & website" },
  { id: "reviews", num: "III", title: "Reviews", sub: "Write the first reader review" },
  { id: "mementos", num: "IV", title: "My Mementos", sub: "Save your private notes & quotes" },
];

export function PayalBookReader({
  bookKey,
  record,
  onUpdateRecord,
  onClose,
}: {
  bookKey: string;
  record: BookRecord;
  onUpdateRecord: (patch: Partial<BookRecord>) => void;
  onClose: () => void;
}) {
  const details = PAYAL_BOOK_DETAILS[bookKey];
  const [section, setSection] = useState<PayalSection>("contents");
  const [coverFailed, setCoverFailed] = useState(false);

  // Reviews form (real browser-storage reviews only)
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [revName, setRevName] = useState("");
  const [revRating, setRevRating] = useState(0);
  const [revBody, setRevBody] = useState("");

  // Private mementos notes (saved on this device)
  const mementoKey = `shelf_mate_mementos_${bookKey}_v1`;
  const [noteDraft, setNoteDraft] = useState("");
  const [notes, setNotes] = useState<
    Array<{ id: string; text: string; createdAt: string }>
  >([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(mementoKey);
      if (raw) setNotes(JSON.parse(raw));
    } catch {
      // Ignore storage errors
    }
  }, [mementoKey]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!details) return null;

  const idx =
    section === "contents" ? -1 : SECTIONS.findIndex((s) => s.id === section);
  const goPrev = () => {
    if (idx <= 0) setSection("contents");
    else setSection(SECTIONS[idx - 1].id);
  };
  const goNext = () => {
    if (idx < SECTIONS.length - 1) setSection(SECTIONS[idx + 1].id);
  };

  const realReviews = record.reviews.filter((r) => !r.isSample);

  const handleSaveReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revBody.trim()) return;
    const entry: BookReview = {
      id: `rev-${Date.now()}`,
      author: revName.trim() || "Reader",
      rating: revRating,
      body: revBody.trim(),
      spoiler: false,
      createdAt: new Date().toISOString(),
    };
    onUpdateRecord({ reviews: [entry, ...record.reviews] });
    setRevName("");
    setRevRating(0);
    setRevBody("");
    setShowReviewForm(false);
  };

  const handleAddMemento = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = noteDraft.trim();
    if (!clean) return;
    const next = [
      { id: `mem-${Date.now()}`, text: clean, createdAt: new Date().toISOString() },
      ...notes,
    ];
    setNotes(next);
    setNoteDraft("");
    try {
      window.localStorage.setItem(mementoKey, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  };

  const renderCoverArt = () =>
    !coverFailed ? (
      <img
        src={details.coverUrl}
        alt={`${details.title} cover`}
        onError={() => setCoverFailed(true)}
        className="mx-auto max-h-[66%] w-auto max-w-[82%] rounded-[3px] object-contain shadow-[0_18px_36px_rgba(32,16,8,0.34)]"
      />
    ) : (
      <div
        style={{ backgroundColor: details.spineColor }}
        className="mx-auto flex aspect-[2/3] w-[200px] max-w-[78%] flex-col items-center justify-center rounded-[3px] border border-[#d7b676]/65 p-5 text-center text-[#f7ecd2] shadow-[0_18px_36px_rgba(32,16,8,0.34)]"
      >
        <p className="text-[10px] uppercase tracking-[0.2em] text-[#e4c580]">
          {BRAND_NAME}
        </p>
        <p className="mt-3 font-serif-display text-xl font-semibold leading-snug">
          {details.title}
        </p>
        <p className="mt-2 text-xs italic text-[#e3c993]">
          {details.authorLabel}
        </p>
      </div>
    );

  const renderSpread = (): { left: React.ReactNode; right: React.ReactNode } => {
    switch (section) {
      case "contents":
        return {
          left: (
            <div className="mb-page-inner items-center justify-center gap-4 text-center">
              {renderCoverArt()}
              <div>
                <h2 className="font-serif-display text-2xl font-bold leading-snug text-[#22160f]">
                  {details.title}
                </h2>
                {details.subtitle && (
                  <p className="mt-1 text-sm italic text-[#634833]">
                    {details.subtitle}
                  </p>
                )}
                <p className="mt-1 text-sm font-medium text-[#5e4736]">
                  {details.authorLabel}
                </p>
              </div>
              <a
                href={details.amazonUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mb-btn mb-btn-active inline-flex items-center gap-1.5 !px-4 !py-1.5 !text-[13px]"
              >
                Buy on Amazon
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          ),
          right: (
            <div className="mb-page-inner gap-3">
              <div className="flex items-baseline justify-between gap-2 text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">{BRAND_NAME} Edition</span>
                <span className="text-[#5e4736]">Contents</span>
              </div>
              <div className="ed-double-rule" />
              <h2 className="font-serif-display text-3xl font-bold text-[#22160f]">
                Contents
              </h2>
              <nav aria-label="Book contents" className="mt-2 flex-1 space-y-2">
                {SECTIONS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSection(s.id)}
                    className="group flex w-full items-baseline gap-3 border-b border-[#3e271a]/15 py-2.5 text-left transition hover:border-[#8f3d24]/60 hover:bg-[#3e271a]/[0.04]"
                  >
                    <span className="w-8 shrink-0 font-serif-display text-xs font-semibold text-[#8f3d24]">
                      {s.num}.
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-serif-display text-xl font-semibold leading-tight text-[#22160f] group-hover:text-[#6b2230]">
                        {s.title}
                      </span>
                      <span className="block truncate text-xs italic text-[#634833]">
                        {s.sub}
                      </span>
                    </span>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-[#8f3d24]/60 transition group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </nav>
            </div>
          ),
        };

      case "about":
        return {
          left: (
            <div className="mb-page-inner gap-3">
              <div className="flex items-baseline justify-between gap-2 text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">{BRAND_MASTHEAD}</span>
                <span className="text-[#5e4736]">Overview</span>
              </div>
              <div className="ed-double-rule" />
              <header className="text-center">
                <h2 className="font-serif-display text-[clamp(26px,3.8vh,40px)] font-bold leading-[1.08] text-[#22160f]">
                  {details.title}
                </h2>
                {details.subtitle && (
                  <p className="mt-1 text-sm italic text-[#634833]">
                    {details.subtitle}
                  </p>
                )}
                <p className="mt-1 text-[15px] italic text-[#5e4736]">
                  {details.authorLabel}
                </p>
                <div
                  className="mt-2.5 flex flex-wrap justify-center gap-1.5"
                  role="group"
                  aria-label="Reading status"
                >
                  {(
                    [
                      ["want_to_read", "Want to read"],
                      ["reading", "Reading"],
                      ["finished", "Finished"],
                    ] as const
                  ).map(([val, label]) => {
                    const active = record.status === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onUpdateRecord({ status: val, dnf: false })}
                        className={`mb-btn !px-3 !py-1 !text-[12px] ${
                          active ? "mb-btn-active" : ""
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </header>

              <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-[145px_1fr]">
                {!coverFailed && (
                  <img
                    src={details.coverUrl}
                    alt={`${details.title} cover`}
                    onError={() => setCoverFailed(true)}
                    className="mx-auto w-[140px] rounded-[2px] object-contain shadow-[0_10px_22px_rgba(32,16,8,0.28)] sm:w-full"
                  />
                )}
                <p className={`ed-dropcap text-justify text-[16px] leading-[1.62] text-[#261910] ${coverFailed ? "sm:col-span-2" : ""}`}>
                  {details.about}
                </p>
              </div>

              <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-[#3e271a]/25 pt-3">
                <a
                  href={details.amazonUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mb-btn mb-btn-active inline-flex items-center gap-1.5 !px-4 !py-1.5 !text-[13px]"
                >
                  Buy on Amazon
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          ),
          right: (
            <div className="mb-page-inner justify-center gap-6">
              <div className="flex items-baseline justify-between gap-2 text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">Themes &amp; Readers</span>
                <span className="text-[#5e4736]">Guide</span>
              </div>
              <div className="ed-double-rule -mt-3" />

              <section className="space-y-2.5">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8f3d24]">
                  Themes
                </h3>
                <div className="flex flex-wrap gap-2">
                  {details.themes.map((t) => (
                    <span
                      key={t}
                      className="rounded-full border border-[#8f3d24]/40 bg-[#fffaf0] px-3.5 py-1 font-serif-display text-base capitalize text-[#2b1a10] shadow-sm"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </section>

              <section className="space-y-2 border-t border-[#3e271a]/20 pt-5">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8f3d24]">
                  Who it&apos;s for
                </h3>
                <p className="font-serif-display text-xl italic leading-relaxed text-[#2a1b12]">
                  {details.whoItsFor}
                </p>
              </section>
            </div>
          ),
        };

      case "author":
        return {
          left: (
            <div className="mb-page-inner items-center justify-center gap-4 text-center">
              <div className="flex h-36 w-36 items-center justify-center rounded-full border-4 border-[#d4b168]/70 bg-[#5e2a34] font-serif-display text-5xl font-semibold text-[#fdf6e8] shadow-lg">
                PP
              </div>
              <div>
                <h2 className="font-serif-display text-3xl font-bold text-[#22160f]">
                  Payal Patnaik
                </h2>
                <p className="mt-1 text-sm italic text-[#5e4736]">
                  Book Coach and Author
                </p>
              </div>
            </div>
          ),
          right: (
            <div className="mb-page-inner justify-center gap-5">
              <div className="flex items-baseline justify-between text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">About the author</span>
                <span className="text-[#5e4736]">Profile</span>
              </div>
              <div className="ed-double-rule -mt-2" />
              <p className="font-serif-display text-xl leading-relaxed text-[#22160f]">
                {PAYAL_BIO}
              </p>
              <div className="flex flex-wrap gap-2 border-t border-[#3e271a]/20 pt-4">
                <a
                  href={PAYAL_WEBSITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mb-btn mb-btn-active inline-flex items-center gap-1.5 !px-4 !py-1.5 !text-[13px]"
                >
                  Visit authorpayal.app
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <a
                  href={details.amazonUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mb-btn inline-flex items-center gap-1.5 !px-4 !py-1.5 !text-[13px]"
                >
                  Buy on Amazon
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          ),
        };

      case "reviews":
        return {
          left: (
            <div className="mb-page-inner justify-center gap-4 text-center">
              <div className="w-full text-left text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                Reviews
              </div>
              <div className="ed-double-rule -mt-2" />
              <PenLine
                className="mx-auto h-8 w-8 text-[#8f3d24]/70"
                aria-hidden="true"
              />
              <h2 className="font-serif-display text-2xl font-bold text-[#22160f]">
                Be the first to share a review
              </h2>
              <p className="mx-auto max-w-xs text-sm italic text-[#5e4736]">
                Only real reader thoughts appear here. Tell fellow readers what
                stayed with you after reading <em>{details.title}</em>.
              </p>
              <button
                type="button"
                onClick={() => setShowReviewForm(true)}
                className="mb-btn mb-btn-active mx-auto !px-5 !py-2 !text-[13.5px]"
              >
                Write the first review
              </button>
            </div>
          ),
          right: (
            <div className="mb-page-inner gap-3">
              <div className="flex items-baseline justify-between text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">Reader Reviews</span>
                <span className="text-[#5e4736]">
                  {realReviews.length}{" "}
                  {realReviews.length === 1 ? "review" : "reviews"}
                </span>
              </div>
              <div className="ed-double-rule" />

              {showReviewForm && (
                <form
                  onSubmit={handleSaveReview}
                  className="space-y-2.5 rounded-[3px] border border-[#3e271a]/25 bg-[#fffaf0] p-4 shadow-sm"
                >
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        aria-label={`Rate ${s} stars`}
                        onClick={() => setRevRating(s)}
                      >
                        <Star
                          className={`h-5 w-5 ${
                            s <= revRating
                              ? "fill-[#b8862b] text-[#b8862b]"
                              : "text-[#9c8460]"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={revName}
                    onChange={(e) => setRevName(e.target.value)}
                    placeholder="Your name (optional)"
                    className="w-full rounded-[2px] border border-[#3e271a]/25 bg-white px-2.5 py-1.5 text-sm text-[#22160f]"
                  />
                  <textarea
                    rows={3}
                    value={revBody}
                    onChange={(e) => setRevBody(e.target.value)}
                    placeholder="Write your honest thoughts…"
                    className="w-full rounded-[2px] border border-[#3e271a]/25 bg-white px-2.5 py-1.5 text-sm text-[#22160f]"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="mb-btn mb-btn-active !px-3.5 !py-1 !text-[12.5px]"
                    >
                      Save review
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowReviewForm(false)}
                      className="mb-btn !px-3.5 !py-1 !text-[12.5px]"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {realReviews.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-[3px] border border-dashed border-[#3e271a]/30 p-6 text-center text-sm italic text-[#634833]">
                  No reviews yet — your words could be the first on this page.
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {realReviews.map((r) => (
                    <li
                      key={r.id}
                      className="rounded-[3px] border border-[#3e271a]/20 bg-[#fffaf0] p-3.5 shadow-sm"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#22160f]">
                          {r.author}
                        </span>
                        {r.rating > 0 && (
                          <span className="font-semibold text-[#8c6419]">
                            {r.rating}/5
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm text-[#2a1b12]">{r.body}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ),
        };

      case "mementos":
        return {
          left: (
            <div className="mb-page-inner gap-3">
              <div className="flex items-baseline justify-between text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">My Mementos</span>
                <span className="text-[#5e4736]">Private on this device</span>
              </div>
              <div className="ed-double-rule" />
              <p className="text-sm italic text-[#5e4736]">
                Keep a quiet line, personal reflection, or reminder from{" "}
                <em>{details.title}</em>. Everything here stays private in your
                browser.
              </p>
              <form onSubmit={handleAddMemento} className="space-y-2.5">
                <textarea
                  rows={4}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Write your first private note or quote…"
                  className="w-full rounded-[2px] border border-[#3e271a]/30 bg-[#fffaf0] p-3 text-sm text-[#22160f] outline-none focus:border-[#8f3d24]"
                />
                <button
                  type="submit"
                  className="mb-btn mb-btn-active !px-4 !py-1.5 !text-[13px]"
                >
                  Save memento
                </button>
              </form>
            </div>
          ),
          right: (
            <div className="mb-page-inner gap-3">
              <div className="flex items-baseline justify-between text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">Saved Keepsakes</span>
                <span className="text-[#5e4736]">
                  {notes.length} {notes.length === 1 ? "note" : "notes"}
                </span>
              </div>
              <div className="ed-double-rule" />
              {notes.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-[3px] border border-dashed border-[#3e271a]/30 p-6 text-center text-sm italic text-[#634833]">
                  Your memento page is ready whenever a line stays with you.
                  Save your first note on the left.
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {notes.map((n) => (
                    <li
                      key={n.id}
                      className="rounded-[3px] border border-[#3e271a]/20 bg-[#fffaf0] p-3.5 text-sm text-[#22160f] shadow-sm"
                    >
                      <p>{n.text}</p>
                      <p className="mt-1 text-[10.5px] text-[#7a5d44]">
                        {new Date(n.createdAt).toLocaleDateString()} · Private
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ),
        };
    }
  };

  const { left, right } = renderSpread();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Open book: ${details.title}`}
      className="fixed inset-0 z-[180] flex flex-col bg-[#160c07]/92 p-2 backdrop-blur-sm sm:p-4"
    >
      <div className="mx-auto mb-2 flex w-full max-w-[1380px] items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setSection("contents")}
          className="mb-btn !px-3 !py-1 !text-[12.5px]"
        >
          Contents
        </button>
        <p className="truncate font-serif-display text-sm font-semibold text-[#f5e7c8] sm:text-base">
          {details.title}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mb-btn inline-flex items-center gap-1 !px-3 !py-1 !text-[12.5px]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Close
        </button>
      </div>

      <div className="mx-auto flex min-h-0 w-full max-w-[1380px] flex-1 items-center justify-center">
        <div className="mb-rim sos-book-shell flex h-full max-h-[calc(100dvh-112px)] w-full flex-col overflow-y-auto md:grid md:grid-cols-2 md:overflow-hidden">
          <div className="mb-page left shrink-0 md:h-full md:min-h-0 md:overflow-hidden md:border-r md:border-[#3e271a]/20">
            {left}
          </div>
          <div className="mb-page right shrink-0 border-t border-[#3e271a]/20 md:h-full md:min-h-0 md:overflow-hidden md:border-t-0">
            {right}
          </div>
        </div>
      </div>

      <div className="mx-auto mt-2 flex w-full max-w-[1380px] items-center justify-between gap-2">
        <button
          type="button"
          onClick={goPrev}
          disabled={section === "contents"}
          className="mb-btn inline-flex items-center gap-1 !px-3.5 !py-1 !text-[12.5px] disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Previous
        </button>
        <span className="text-xs italic text-[#d9c5a0]">
          {section === "contents"
            ? "Contents"
            : `${SECTIONS[idx].num}. ${SECTIONS[idx].title}`}
        </span>
        <button
          type="button"
          onClick={goNext}
          disabled={idx === SECTIONS.length - 1}
          className="mb-btn inline-flex items-center gap-1 !px-3.5 !py-1 !text-[12.5px] disabled:opacity-40"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
