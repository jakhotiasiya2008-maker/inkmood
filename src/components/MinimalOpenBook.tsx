"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PageFlip } from "page-flip";
import type { Book } from "@/lib/types";
import type {
  BookRecord,
  BookReview,
  LibraryStoreData,
  PageNote,
  PageNoteFeeling,
  PageNoteReply,
  ReadingShelfStatus,
} from "@/lib/library-store";
import { getBookRecord } from "@/lib/library-store";
import { BookCover } from "./BookCover";

const stopFlip = (e: React.SyntheticEvent) => e.stopPropagation();

const FEELINGS: PageNoteFeeling[] = [
  "Changed me",
  "This is the title",
  "I cried",
  "I smiled",
  "I'm furious",
];

const TABS = [
  { page: 0, label: "Overview" },
  { page: 2, label: "Reviews" },
  { page: 4, label: "Community" },
] as const;

export function MinimalOpenBook({
  book,
  store,
  onUpdateRecord,
  onClose,
}: {
  book: Book;
  store: LibraryStoreData;
  onUpdateRecord: (bookKey: string, patch: Partial<BookRecord>) => void;
  onClose: () => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<PageFlip | null>(null);
  const currentRef = useRef<number>(0);

  const [currentPage, setCurrentPage] = useState(0);
  const [spreadMode, setSpreadMode] = useState(true);
  const [workDescription, setWorkDescription] = useState<string | null>(null);
  const [descExpanded, setDescExpanded] = useState(false);

  // Page input state
  const record = getBookRecord(store, book);
  const [pageDraft, setPageDraft] = useState<string>(
    record.progress.currentPage > 0 ? String(record.progress.currentPage) : ""
  );
  const [unlockedToast, setUnlockedToast] = useState<string | null>(null);

  // Reviews form state (hidden until tapped; stars start empty)
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewBody, setReviewBody] = useState("");
  const [reviewSpoiler, setReviewSpoiler] = useState(false);
  const [revealedReviews, setRevealedReviews] = useState<Record<string, boolean>>({});

  // Page Notes form state (hidden until tapped)
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [notePageInput, setNotePageInput] = useState<string>(
    record.progress.currentPage > 0 ? String(record.progress.currentPage) : ""
  );
  const [noteFeeling, setNoteFeeling] = useState<PageNoteFeeling>("Changed me");
  const [noteBody, setNoteBody] = useState("");
  const [openReplyId, setOpenReplyId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const patch = (next: Partial<BookRecord>) =>
    onUpdateRecord(book.open_library_key, next);

  // Lock background scroll while open
  useEffect(() => {
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
    };
  }, []);

  // Fetch Open Library work description fallback if edition description is missing
  useEffect(() => {
    setWorkDescription(null);
    if (book.metadata?.description?.trim()) return;
    if (!book.open_library_key || !/^OL\d+W$/i.test(book.open_library_key)) return;
    let cancelled = false;
    fetch(`https://openlibrary.org/works/${book.open_library_key}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const raw =
          typeof data.description === "string"
            ? data.description
            : typeof data.description?.value === "string"
            ? data.description.value
            : null;
        if (raw && raw.trim()) setWorkDescription(raw.trim());
      })
      .catch(() => {
        // Hide description quietly when unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [book.open_library_key, book.metadata?.description]);

  // Keep pageDraft synced when switching books
  useEffect(() => {
    setPageDraft(
      record.progress.currentPage > 0 ? String(record.progress.currentPage) : ""
    );
    setNotePageInput(
      record.progress.currentPage > 0 ? String(record.progress.currentPage) : ""
    );
  }, [book.open_library_key]); // eslint-disable-line react-hooks/exhaustive-deps

  // Build StPageFlip with curling pages & reduced-motion support
  const build = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const leaves = Array.from(stage.querySelectorAll<HTMLElement>(".mb-page"));
    if (leaves.length === 0) return;

    if (flipRef.current) {
      try {
        currentRef.current = flipRef.current.getCurrentPageIndex();
      } catch {
        // Keep last index
      }
    }

    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (w === 0 || h === 0) return;

    const spread = w > 700 && w > h;
    setSpreadMode(spread);
    const pageW = Math.floor(spread ? w / 2 : w);

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const wrapper = document.createElement("div");
    wrapper.style.width = `${spread ? pageW * 2 : pageW}px`;
    wrapper.style.height = `${h}px`;
    wrapper.style.margin = "0 auto";
    stage.appendChild(wrapper);

    leaves.forEach((el, i) => {
      el.classList.remove("left", "right");
      el.classList.add(spread && i % 2 === 0 ? "left" : "right");
      el.setAttribute("data-density", "soft");
    });

    const pf = new PageFlip(wrapper, {
      width: pageW,
      height: h,
      size: "fixed",
      usePortrait: true,
      showCover: false,
      drawShadow: true,
      maxShadowOpacity: 0.35,
      flippingTime: reducedMotion ? 1 : 950,
      mobileScrollSupport: false,
      startPage: Math.min(currentRef.current, leaves.length - 1),
    });

    pf.loadFromHTML(leaves);
    pf.on("flip", (e) => {
      const idx = Number(e.data);
      if (!Number.isNaN(idx)) {
        currentRef.current = idx;
        setCurrentPage(idx);
      }
    });

    flipRef.current = pf;

    return () => {
      leaves.forEach((leaf) => {
        leaf.removeAttribute("style");
        stage.appendChild(leaf);
      });
      try {
        pf.destroy();
      } catch {
        // Ignore teardown issues
      }
      wrapper.remove();
      flipRef.current = null;
    };
  }, []);

  useEffect(() => {
    let cleanup = build();
    let timer: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        cleanup?.();
        cleanup = build();
      }, 200);
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
      cleanup?.();
    };
  }, [build]);

  const flipNext = () => flipRef.current?.flipNext("bottom");
  const flipPrev = () => flipRef.current?.flipPrev("bottom");
  const flipTo = (idx: number) => {
    const pf = flipRef.current;
    if (!pf) return;
    pf.flip(idx, "bottom");
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "ArrowRight") flipNext();
      if (e.key === "ArrowLeft") flipPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const effectiveDescription =
    book.metadata?.description?.trim() || workDescription?.trim() || null;

  const readerPage = record.progress.currentPage || 0;

  // Real ratings average ONLY (excludes samples and unrated 0-star entries)
  const { avgRating, ratingCount } = useMemo(() => {
    const rated = record.reviews.filter(
      (r) => !r.isSample && typeof r.rating === "number" && r.rating > 0
    );
    if (rated.length === 0) return { avgRating: null, ratingCount: 0 };
    const sum = rated.reduce((acc, r) => acc + r.rating, 0);
    return {
      avgRating: Math.round((sum / rated.length) * 10) / 10,
      ratingCount: rated.length,
    };
  }, [record.reviews]);

  // Page notes sorted strictly in page order
  const sortedNotes = useMemo(() => {
    const list = record.pageNotes || [];
    return [...list].sort((a, b) => a.pageNumber - b.pageNumber);
  }, [record.pageNotes]);

  const handleSaveCurrentPage = (raw: string) => {
    setPageDraft(raw);
    const parsed = raw.trim() === "" ? 0 : Math.max(0, Math.floor(Number(raw) || 0));
    const prevPage = record.progress.currentPage || 0;
    const total = record.progress.totalPages || book.total_pages || 0;

    // Check if any page notes were just unlocked
    const newlyUnlocked = (record.pageNotes || []).filter(
      (n) => n.pageNumber > prevPage && n.pageNumber <= parsed
    );

    patch({
      progress: {
        currentPage: parsed,
        totalPages: total,
        updatedAt: new Date().toISOString(),
      },
      hasSetProgress: parsed > 0,
      status:
        total > 0 && parsed >= total
          ? "finished"
          : parsed > 0 && record.status === "want_to_read"
          ? "reading"
          : record.status,
    });

    if (newlyUnlocked.length > 0) {
      const msg =
        newlyUnlocked.length === 1
          ? `Someone left you a note on page ${newlyUnlocked[0].pageNumber}.`
          : `Someone left you ${newlyUnlocked.length} notes up to page ${parsed}.`;
      setUnlockedToast(msg);
      setTimeout(() => setUnlockedToast((t) => (t === msg ? null : t)), 4500);
    }
  };

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBody.trim() && reviewRating === 0) return;
    const rev: BookReview = {
      id: `rev-${Date.now()}`,
      author: "You",
      rating: reviewRating,
      body: reviewBody.trim(),
      spoiler: reviewSpoiler,
      createdAt: new Date().toISOString(),
    };
    patch({ reviews: [rev, ...record.reviews] });
    setReviewRating(0);
    setReviewBody("");
    setReviewSpoiler(false);
    setShowReviewForm(false);
  };

  const handleAddPageNote = (e: React.FormEvent) => {
    e.preventDefault();
    const pg = Math.max(1, Math.floor(Number(notePageInput) || readerPage || 1));
    if (!noteBody.trim()) return;
    const entry: PageNote = {
      id: `pn-${Date.now()}`,
      pageNumber: pg,
      feeling: noteFeeling,
      note: noteBody.trim(),
      author: "A reader",
      meTooCount: 0,
      meTooByMe: false,
      replies: [],
      createdAt: new Date().toISOString(),
    };
    patch({ pageNotes: [...(record.pageNotes || []), entry] });
    setNoteBody("");
    setShowNoteForm(false);
  };

  const handleMeToo = (noteId: string) => {
    patch({
      pageNotes: (record.pageNotes || []).map((n) => {
        if (n.id !== noteId) return n;
        const nextByMe = !n.meTooByMe;
        return {
          ...n,
          meTooByMe: nextByMe,
          meTooCount: Math.max(0, (n.meTooCount || 0) + (nextByMe ? 1 : -1)),
        };
      }),
    });
  };

  const handleAddReply = (noteId: string) => {
    const body = (replyDrafts[noteId] || "").trim();
    if (!body) return;
    const reply: PageNoteReply = {
      id: `pnr-${Date.now()}`,
      author: "You",
      body,
      createdAt: new Date().toISOString(),
    };
    patch({
      pageNotes: (record.pageNotes || []).map((n) =>
        n.id === noteId ? { ...n, replies: [...n.replies, reply] } : n
      ),
    });
    setReplyDrafts((p) => ({ ...p, [noteId]: "" }));
    setOpenReplyId(null);
  };

  const activeTabPage =
    currentPage >= 4 ? 4 : currentPage >= 2 ? 2 : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Open book: ${book.title}`}
      className="fixed inset-0 z-[150] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#2b2019]"
      style={{
        fontFamily: 'var(--font-eb-garamond), "EB Garamond", Georgia, serif',
      }}
    >
      {/* Minimal Top Bar: 3 Tabs + Close (always fits on 390px phone!) */}
      <header
        onPointerDown={stopFlip}
        onMouseDown={stopFlip}
        onTouchStart={stopFlip}
        className="z-[180] flex shrink-0 items-center justify-between gap-2 bg-[#2b2019] px-3 py-2.5 sm:px-6"
      >
        <nav
          aria-label="Book chapters"
          className="flex items-center gap-3 sm:gap-5"
        >
          {TABS.map((t) => {
            const active = activeTabPage === t.page;
            return (
              <button
                key={t.label}
                type="button"
                onClick={() => flipTo(t.page)}
                aria-current={active ? "page" : undefined}
                className={`border-b pb-0.5 text-[14px] tracking-[0.02em] transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f2e6cc] sm:text-[15px] ${
                  active
                    ? "border-[#722229] font-semibold text-[#f8f1e4]"
                    : "border-transparent text-[#d5c5ab] hover:text-[#f8f1e4]"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onClose}
          className="rounded-sm px-2.5 py-1 text-[13px] text-[#e6dac6] transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#f2e6cc]"
        >
          Close
        </button>
      </header>

      {/* Gentle unlocked-note whisper */}
      {unlockedToast && (
        <div
          role="status"
          className="fixed left-1/2 top-12 z-[200] -translate-x-1/2 rounded-full border border-[#722229]/30 bg-[#f7efe0] px-4 py-1.5 text-[13px] italic text-[#241b13] shadow-sm"
        >
          {unlockedToast}
        </div>
      )}

      {/* StPageFlip Stage */}
      <div
        ref={stageRef}
        className="min-h-0 w-full flex-1 overflow-hidden"
      >
        {/* PAGE 1 (LEFT): OVERVIEW — COVER, TITLE, AUTHOR */}
        <section
          className={`mb-page ${spreadMode ? "left" : "right"}`}
          data-density="soft"
        >
          <div
            onPointerDown={stopFlip}
            onPointerUp={stopFlip}
            onMouseDown={stopFlip}
            onMouseUp={stopFlip}
            onClick={stopFlip}
            onTouchStart={stopFlip}
            onWheel={stopFlip}
            className="mb-page-inner items-center justify-center text-center"
          >
            <div className="mb-7 overflow-hidden shadow-[0_18px_36px_-18px_rgba(36,27,19,0.5)]">
              <BookCover
                title={book.title}
                author={book.author}
                src={book.cover_url}
                className="aspect-[2/3] h-auto w-[180px] rounded-none sm:w-[225px]"
              />
            </div>
            <h1 className="max-w-sm text-[1.65em] font-medium leading-[1.2] text-[#241b13]">
              {book.title}
            </h1>
            <p className="mt-2 text-[0.95em] italic text-[#5e4c3a]">
              {book.author}
            </p>
            <p className="mt-auto pt-6 text-[0.75em] text-[#7a6855]">1</p>
          </div>
        </section>

        {/* PAGE 2 (RIGHT): OVERVIEW — DESCRIPTION, STATUS, "I'M ON PAGE __" */}
        <section className="mb-page right" data-density="soft">
          <div
            onPointerDown={stopFlip}
            onPointerUp={stopFlip}
            onMouseDown={stopFlip}
            onMouseUp={stopFlip}
            onClick={stopFlip}
            onTouchStart={stopFlip}
            onWheel={stopFlip}
            className="mb-page-inner justify-center"
          >
            <div className="mx-auto w-full max-w-md space-y-8">
              <h2 className="text-[1.45em] font-medium text-[#241b13]">
                Overview
              </h2>

              {effectiveDescription && (
                <div className="space-y-2 text-[0.94em] leading-[1.65] text-[#2f241a]">
                  <p className={descExpanded ? "" : "line-clamp-6"}>
                    {effectiveDescription}
                  </p>
                  {effectiveDescription.length > 260 && (
                    <button
                      type="button"
                      onClick={() => setDescExpanded((v) => !v)}
                      className="text-[0.82em] text-[#722229] underline underline-offset-4 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#722229]"
                    >
                      {descExpanded ? "Read less" : "Read more"}
                    </button>
                  )}
                </div>
              )}

              <div className="space-y-2.5 border-t border-[#241b13]/12 pt-6">
                <p className="text-[0.72em] uppercase tracking-[0.14em] text-[#6d5b49]">
                  Status
                </p>
                <div className="flex flex-wrap gap-5">
                  {(
                    [
                      ["want_to_read", "Want to read"],
                      ["reading", "Reading"],
                      ["finished", "Finished"],
                    ] as Array<[ReadingShelfStatus, string]>
                  ).map(([val, label]) => {
                    const active = record.status === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => patch({ status: val })}
                        aria-pressed={active}
                        className={`border-b pb-0.5 text-[0.9em] transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#722229] ${
                          active
                            ? "border-[#722229] font-semibold text-[#722229]"
                            : "border-transparent text-[#5e4c3a] hover:text-[#241b13]"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-baseline gap-2.5 border-t border-[#241b13]/12 pt-6 text-[0.95em] text-[#241b13]">
                <label htmlFor="mb-current-page" className="text-[#5e4c3a]">
                  I&apos;m on page
                </label>
                <input
                  id="mb-current-page"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={pageDraft}
                  onChange={(e) => handleSaveCurrentPage(e.target.value)}
                  placeholder="__"
                  className="w-16 border-b border-[#241b13]/40 bg-transparent px-1 pb-0.5 text-center text-[#241b13] outline-none placeholder:text-[#8a7763] focus:border-[#722229]"
                />
                {record.progress.totalPages > 0 && (
                  <span className="text-[0.82em] italic text-[#7a6855]">
                    of {record.progress.totalPages}
                  </span>
                )}
              </div>
            </div>
            <p className="mt-auto pt-6 text-center text-[0.75em] text-[#7a6855]">2</p>
          </div>
        </section>

        {/* PAGE 3 (LEFT): REVIEWS — AVERAGE, ONE "WRITE A REVIEW" BUTTON, COLLAPSIBLE FORM */}
        <section
          className={`mb-page ${spreadMode ? "left" : "right"}`}
          data-density="soft"
        >
          <div
            onPointerDown={stopFlip}
            onPointerUp={stopFlip}
            onMouseDown={stopFlip}
            onMouseUp={stopFlip}
            onClick={stopFlip}
            onTouchStart={stopFlip}
            onWheel={stopFlip}
            className="mb-page-inner"
          >
            <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 pt-4">
              <div className="space-y-1.5">
                <h2 className="text-[1.45em] font-medium text-[#241b13]">
                  Reviews
                </h2>
                {avgRating !== null ? (
                  <p className="text-[0.92em] text-[#5e4c3a]">
                    <span className="text-[1.1em] font-medium text-[#722229]">
                      {avgRating.toFixed(1)}
                    </span>{" "}
                    / 5 average from {ratingCount}{" "}
                    {ratingCount === 1 ? "rating" : "ratings"}
                  </p>
                ) : (
                  <p className="text-[0.88em] italic text-[#7a6855]">
                    No ratings yet.
                  </p>
                )}
              </div>

              {!showReviewForm ? (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowReviewForm(true)}
                    className="border-b border-[#722229] pb-0.5 text-[0.92em] font-medium text-[#722229] transition hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#722229]"
                  >
                    Write a review
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleAddReview}
                  className="space-y-4 border-t border-[#241b13]/12 pt-4"
                >
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        aria-label={`Rate ${s} star${s === 1 ? "" : "s"}`}
                        aria-pressed={reviewRating >= s}
                        onClick={() => setReviewRating(reviewRating === s ? 0 : s)}
                        className={`text-[1.35em] leading-none transition focus-visible:outline-2 focus-visible:outline-[#722229] ${
                          reviewRating >= s
                            ? "text-[#722229]"
                            : "text-[#bba992] hover:text-[#722229]"
                        }`}
                      >
                        {reviewRating >= s ? "★" : "☆"}
                      </button>
                    ))}
                    <span className="ml-1 text-[0.8em] italic text-[#7a6855]">
                      {reviewRating > 0 ? `${reviewRating} / 5` : "Not rated"}
                    </span>
                  </div>

                  <textarea
                    value={reviewBody}
                    onChange={(e) => setReviewBody(e.target.value)}
                    rows={4}
                    placeholder="What stayed with you?"
                    className="w-full resize-none border-b border-[#241b13]/25 bg-transparent py-1.5 text-[0.92em] leading-relaxed text-[#241b13] outline-none placeholder:italic placeholder:text-[#8a7763] focus:border-[#722229]"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="flex cursor-pointer items-center gap-2 text-[0.82em] text-[#5e4c3a]">
                      <input
                        type="checkbox"
                        checked={reviewSpoiler}
                        onChange={(e) => setReviewSpoiler(e.target.checked)}
                        className="accent-[#722229]"
                      />
                      Contains spoilers
                    </label>
                    <div className="flex items-center gap-4 text-[0.88em]">
                      <button
                        type="button"
                        onClick={() => {
                          setShowReviewForm(false);
                          setReviewRating(0);
                          setReviewBody("");
                          setReviewSpoiler(false);
                        }}
                        className="text-[#6d5b49] hover:text-[#241b13]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="border-b border-[#722229] pb-0.5 font-medium text-[#722229] hover:opacity-75"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
            <p className="mt-auto pt-6 text-center text-[0.75em] text-[#7a6855]">3</p>
          </div>
        </section>

        {/* PAGE 4 (RIGHT): REVIEWS — READER REVIEWS WITH SPOILER FOLDING */}
        <section className="mb-page right" data-density="soft">
          <div
            onPointerDown={stopFlip}
            onPointerUp={stopFlip}
            onMouseDown={stopFlip}
            onMouseUp={stopFlip}
            onClick={stopFlip}
            onTouchStart={stopFlip}
            onWheel={stopFlip}
            className="mb-page-inner"
          >
            <div className="mx-auto flex w-full max-w-md flex-1 flex-col pt-4">
              {record.reviews.length === 0 ? (
                <p className="my-auto text-center text-[0.92em] italic text-[#7a6855]">
                  No reviews yet. Be the first to share a thought.
                </p>
              ) : (
                <div className="divide-y divide-[#241b13]/12">
                  {record.reviews.map((rev) => {
                    const isFolded = rev.spoiler && !revealedReviews[rev.id];
                    return (
                      <article key={rev.id} className="space-y-2 py-5 first:pt-0">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="text-[0.88em] font-medium text-[#241b13]">
                            {rev.author}
                            {rev.isSample && (
                              <span className="ml-1.5 font-normal italic text-[#7a6855]">
                                (sample)
                              </span>
                            )}
                          </p>
                          {rev.rating > 0 && (
                            <span
                              aria-label={`${rev.rating} out of 5 stars`}
                              className="text-[0.82em] tracking-wider text-[#722229]"
                            >
                              {"★".repeat(rev.rating)}
                            </span>
                          )}
                        </div>
                        {isFolded ? (
                          <div className="flex items-center justify-between gap-3 py-1">
                            <p className="text-[0.84em] italic text-[#7a6855]">
                              Spoiler folded away.
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedReviews((p) => ({ ...p, [rev.id]: true }))
                              }
                              className="text-[0.82em] text-[#722229] underline underline-offset-4 hover:opacity-75"
                            >
                              Read spoiler
                            </button>
                          </div>
                        ) : (
                          <>
                            <p className="text-[0.92em] leading-[1.6] text-[#2f241a]">
                              {rev.body}
                            </p>
                            {rev.spoiler && (
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedReviews((p) => ({ ...p, [rev.id]: false }))
                                }
                                className="text-[0.76em] italic text-[#7a6855] hover:text-[#241b13]"
                              >
                                Fold spoiler
                              </button>
                            )}
                          </>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
            <p className="mt-auto pt-6 text-center text-[0.75em] text-[#7a6855]">4</p>
          </div>
        </section>

        {/* PAGE 5 (LEFT): COMMUNITY — PAGE NOTES INTRO & "LEAVE A NOTE ON THIS PAGE" */}
        <section
          className={`mb-page ${spreadMode ? "left" : "right"}`}
          data-density="soft"
        >
          <div
            onPointerDown={stopFlip}
            onPointerUp={stopFlip}
            onMouseDown={stopFlip}
            onMouseUp={stopFlip}
            onClick={stopFlip}
            onTouchStart={stopFlip}
            onWheel={stopFlip}
            className="mb-page-inner"
          >
            <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 pt-4">
              <div className="space-y-2">
                <h2 className="text-[1.45em] font-medium text-[#241b13]">
                  Page Notes
                </h2>
                <p className="text-[0.9em] leading-relaxed text-[#5e4c3a]">
                  Small folded slips tucked between pages. A note opens only
                  once you reach its page.
                </p>
                <p className="text-[0.82em] italic text-[#7a6855]">
                  {readerPage > 0
                    ? `You are on page ${readerPage}.`
                    : "Set your current page on Overview to unlock notes as you read."}
                </p>
              </div>

              {!showNoteForm ? (
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setNotePageInput(readerPage > 0 ? String(readerPage) : "");
                      setShowNoteForm(true);
                    }}
                    className="border-b border-[#722229] pb-0.5 text-[0.92em] font-medium text-[#722229] transition hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#722229]"
                  >
                    Leave a note on this page
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleAddPageNote}
                  className="space-y-4 border-t border-[#241b13]/12 pt-4"
                >
                  <div className="flex items-baseline gap-2.5 text-[0.9em]">
                    <label htmlFor="pn-page" className="text-[#5e4c3a]">
                      Page
                    </label>
                    <input
                      id="pn-page"
                      type="number"
                      min={1}
                      required
                      inputMode="numeric"
                      value={notePageInput}
                      onChange={(e) => setNotePageInput(e.target.value)}
                      placeholder="100"
                      className="w-20 border-b border-[#241b13]/35 bg-transparent px-1 pb-0.5 text-center text-[#241b13] outline-none focus:border-[#722229]"
                    />
                  </div>

                  <div className="space-y-2">
                    <p className="text-[0.72em] uppercase tracking-[0.14em] text-[#6d5b49]">
                      Feeling
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-2">
                      {FEELINGS.map((f) => {
                        const active = noteFeeling === f;
                        return (
                          <button
                            key={f}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setNoteFeeling(f)}
                            className={`border-b pb-0.5 text-[0.84em] transition ${
                              active
                                ? "border-[#722229] font-medium text-[#722229]"
                                : "border-transparent text-[#5e4c3a] hover:text-[#241b13]"
                            }`}
                          >
                            {f}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <textarea
                    value={noteBody}
                    onChange={(e) => setNoteBody(e.target.value)}
                    rows={3}
                    required
                    placeholder="Write a short note for the next reader..."
                    className="w-full resize-none border-b border-[#241b13]/25 bg-transparent py-1.5 text-[0.92em] leading-relaxed text-[#241b13] outline-none placeholder:italic placeholder:text-[#8a7763] focus:border-[#722229]"
                  />

                  <div className="flex items-center justify-end gap-4 pt-1 text-[0.88em]">
                    <button
                      type="button"
                      onClick={() => {
                        setShowNoteForm(false);
                        setNoteBody("");
                      }}
                      className="text-[#6d5b49] hover:text-[#241b13]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="border-b border-[#722229] pb-0.5 font-medium text-[#722229] hover:opacity-75"
                    >
                      Fold &amp; leave note
                    </button>
                  </div>
                </form>
              )}
            </div>
            <p className="mt-auto pt-6 text-center text-[0.75em] text-[#7a6855]">5</p>
          </div>
        </section>

        {/* PAGE 6 (RIGHT): COMMUNITY — FOLDED SLIPS IN PAGE ORDER */}
        <section className="mb-page right" data-density="soft">
          <div
            onPointerDown={stopFlip}
            onPointerUp={stopFlip}
            onMouseDown={stopFlip}
            onMouseUp={stopFlip}
            onClick={stopFlip}
            onTouchStart={stopFlip}
            onWheel={stopFlip}
            className="mb-page-inner"
          >
            <div className="mx-auto flex w-full max-w-md flex-1 flex-col pt-4">
              {sortedNotes.length === 0 ? (
                <p className="my-auto text-center text-[0.94em] italic text-[#7a6855]">
                  Be the first to leave a note for the next reader.
                </p>
              ) : (
                <div className="space-y-4">
                  {sortedNotes.map((slip) => {
                    const unlocked = readerPage >= slip.pageNumber;
                    if (!unlocked) {
                      return (
                        <div
                          key={slip.id}
                          className="border-y border-[#241b13]/14 py-3.5 text-center text-[0.88em] italic text-[#6d5b49]"
                          style={{
                            backgroundColor: "rgba(36, 27, 19, 0.025)",
                          }}
                        >
                          A note waits on page {slip.pageNumber}
                        </div>
                      );
                    }

                    return (
                      <article
                        key={slip.id}
                        className="space-y-2 border-l-2 border-[#722229]/60 py-1 pl-4"
                      >
                        <p className="text-[0.76em] italic text-[#7a6855]">
                          Someone left you a note here · Page {slip.pageNumber}
                          {slip.isSample && " · (sample)"}
                        </p>
                        <p className="text-[0.82em] font-medium italic text-[#722229]">
                          {slip.feeling}
                        </p>
                        <p className="text-[0.94em] leading-[1.6] text-[#241b13]">
                          {slip.note}
                        </p>
                        <div className="flex items-center gap-5 pt-1 text-[0.8em] text-[#5e4c3a]">
                          <button
                            type="button"
                            onClick={() => handleMeToo(slip.id)}
                            aria-pressed={Boolean(slip.meTooByMe)}
                            className={`transition hover:text-[#722229] ${
                              slip.meTooByMe
                                ? "font-semibold text-[#722229]"
                                : ""
                            }`}
                          >
                            Me too
                            {slip.meTooCount > 0 ? ` (${slip.meTooCount})` : ""}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenReplyId((cur) =>
                                cur === slip.id ? null : slip.id
                              )
                            }
                            className="hover:text-[#241b13]"
                          >
                            Reply
                          </button>
                        </div>

                        {slip.replies.length > 0 && (
                          <div className="space-y-1.5 border-l border-[#241b13]/15 pl-3 pt-1 text-[0.84em] text-[#3a2d22]">
                            {slip.replies.map((r) => (
                              <p key={r.id}>
                                <span className="font-medium">{r.author}:</span>{" "}
                                {r.body}
                              </p>
                            ))}
                          </div>
                        )}

                        {openReplyId === slip.id && (
                          <div className="flex items-baseline gap-2 pt-1 text-[0.84em]">
                            <input
                              value={replyDrafts[slip.id] || ""}
                              onChange={(e) =>
                                setReplyDrafts((p) => ({
                                  ...p,
                                  [slip.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleAddReply(slip.id);
                                }
                              }}
                              placeholder="Write a reply..."
                              className="flex-1 border-b border-[#241b13]/30 bg-transparent py-0.5 text-[#241b13] outline-none placeholder:italic placeholder:text-[#8a7763] focus:border-[#722229]"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddReply(slip.id)}
                              className="text-[#722229] hover:opacity-75"
                            >
                              Send
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
            <p className="mt-auto pt-6 text-center text-[0.75em] text-[#7a6855]">6</p>
          </div>
        </section>
      </div>

      {/* Minimal Bottom Navigation */}
      <footer
        onPointerDown={stopFlip}
        onMouseDown={stopFlip}
        onTouchStart={stopFlip}
        className="z-[180] flex shrink-0 items-center justify-center gap-6 bg-[#2b2019] px-4 pb-[calc(10px+env(safe-area-inset-bottom,0px))] pt-2 text-[13px] text-[#e6dac6]"
      >
        <button
          type="button"
          onClick={flipPrev}
          className="px-2 py-1 transition hover:text-white focus-visible:outline-2 focus-visible:outline-[#f2e6cc]"
        >
          ← Previous
        </button>
        <span className="text-[12px] italic text-[#bfb096]">
          {spreadMode
            ? `${Math.floor(currentPage / 2) + 1} / 3`
            : `${currentPage + 1} / 6`}
        </span>
        <button
          type="button"
          onClick={flipNext}
          className="px-2 py-1 transition hover:text-white focus-visible:outline-2 focus-visible:outline-[#f2e6cc]"
        >
          Next →
        </button>
      </footer>
    </div>
  );
}
