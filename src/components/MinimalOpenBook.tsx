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
import { getEditorialOverview } from "@/data/editorial-overviews";

// Play the ~5s editorial entrance once per book per visit
const playedEditorialBooks = new Set<string>();

const stopFlip = (e: React.SyntheticEvent) => e.stopPropagation();

const FEELINGS: PageNoteFeeling[] = [
  "Changed me",
  "This is the title",
  "I cried",
  "I smiled",
  "I'm furious",
];

const TABS = [
  { page: 1, label: "Overview" },
  { page: 3, label: "Reviews" },
  { page: 5, label: "Community" },
] as const;

const SAMPLE_REVIEWS: BookReview[] = [
  {
    id: "sample-rev-1",
    author: "Clara M.",
    rating: 5,
    body: "Stayed up way past midnight with a cup of tea. It feels like sitting inside a warm, slightly secret world.",
    spoiler: false,
    isSample: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "sample-rev-2",
    author: "Julian R.",
    rating: 4,
    body: "Quietly funny and surprisingly tender. I kept pausing just to reread certain sentences twice.",
    spoiler: false,
    isSample: true,
    createdAt: "2026-01-02T00:00:00.000Z",
  },
];

const SAMPLE_SLIPS: PageNote[] = [
  {
    id: "sample-pn-1",
    pageNumber: 1,
    feeling: "I smiled",
    note: "Take a breath and enjoy the very first chapter — it sets the mood so beautifully.",
    author: "Maya",
    meTooCount: 3,
    meTooByMe: false,
    replies: [],
    isSample: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "sample-pn-2",
    pageNumber: 100,
    feeling: "I cried",
    note: "This is the moment I stopped reading and just stared at the ceiling for five minutes.",
    author: "Owen",
    meTooCount: 5,
    meTooByMe: false,
    replies: [],
    isSample: true,
    createdAt: "2026-01-02T00:00:00.000Z",
  },
  {
    id: "sample-pn-3",
    pageNumber: 184,
    feeling: "Changed me",
    note: "I'm still thinking about the quiet promise on this page days after finishing.",
    author: "Nora",
    meTooCount: 2,
    meTooByMe: false,
    replies: [],
    isSample: true,
    createdAt: "2026-01-03T00:00:00.000Z",
  },
];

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
  const [coverBroken, setCoverBroken] = useState(false);
  const [editorialStarted, setEditorialStarted] = useState<boolean>(() =>
    playedEditorialBooks.has(book.open_library_key)
  );
  const [workDescription, setWorkDescription] = useState<string | null>(null);
  const [editorialInstant, setEditorialInstant] = useState<boolean>(() =>
    playedEditorialBooks.has(book.open_library_key)
  );
  const rimRef = useRef<HTMLDivElement>(null);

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
  const [unfoldedSampleIds, setUnfoldedSampleIds] = useState<Record<string, boolean>>({});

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

  // Reset per-book state & preload Overview/cover artwork immediately
  useEffect(() => {
    setCoverBroken(false);
    setPageDraft(
      record.progress.currentPage > 0 ? String(record.progress.currentPage) : ""
    );
    setNotePageInput(
      record.progress.currentPage > 0 ? String(record.progress.currentPage) : ""
    );
    const alreadyPlayed = playedEditorialBooks.has(book.open_library_key);
    setEditorialInstant(alreadyPlayed);
    setEditorialStarted(alreadyPlayed);

    // Preload next spread images before user flips open
    if (book.cover_url) {
      const img = new Image();
      img.decoding = "async";
      img.src = book.cover_url;
    }
    const ed = getEditorialOverview(book, book.metadata?.description);
    if (ed.wideImage?.src) {
      const edImg = new Image();
      edImg.decoding = "async";
      edImg.src = ed.wideImage.src;
    }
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
      showCover: true,
      drawShadow: true,
      maxShadowOpacity: 0.35,
      flippingTime: reducedMotion ? 1 : 950,
      mobileScrollSupport: false,
      startPage: Math.min(currentRef.current, leaves.length - 1),
    });

    pf.loadFromHTML(leaves);

    // Clear flipping guard on rebuild so animations are never left stuck paused
    rimRef.current?.classList.remove("mb-flipping");

    // Toggle .mb-flipping directly on DOM (zero React re-render during curl!)
    pf.on("changeState", (e) => {
      const state = String(e.data);
      const flipping = state === "flipping" || state === "user_fold" || state === "fold_corner";
      rimRef.current?.classList.toggle("mb-flipping", flipping);
    });

    pf.on("flip", (e) => {
      const idx = Number(e.data);
      if (!Number.isNaN(idx)) {
        currentRef.current = idx;
        setCurrentPage(idx);
        // Start Overview animation only AFTER the cover finishes turning open
        if (idx >= 1 && !playedEditorialBooks.has(book.open_library_key)) {
          playedEditorialBooks.add(book.open_library_key);
          setEditorialStarted(true);
          // On single-page phone view, show both Overview pages right away so Page 2 is never blank
          if (!spread) setEditorialInstant(true);
        }
      }
      rimRef.current?.classList.remove("mb-flipping");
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
  const flipTo = (idx: number) => flipRef.current?.flip(idx, "bottom");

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

  const editorial = useMemo(
    () => getEditorialOverview(book, effectiveDescription),
    [book, effectiveDescription]
  );

  const skipEditorial = () => {
    if (!editorialInstant) setEditorialInstant(true);
  };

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

  const showingSampleReviews = record.reviews.length === 0;
  const displayedReviews = showingSampleReviews ? SAMPLE_REVIEWS : record.reviews;

  const showingSampleSlips = (record.pageNotes || []).length === 0;
  const sortedNotes = useMemo(() => {
    const list = showingSampleSlips ? SAMPLE_SLIPS : record.pageNotes || [];
    return [...list].sort((a, b) => a.pageNumber - b.pageNumber);
  }, [record.pageNotes, showingSampleSlips]);

  const handleSaveCurrentPage = (raw: string) => {
    setPageDraft(raw);
    const parsed = raw.trim() === "" ? 0 : Math.max(0, Math.floor(Number(raw) || 0));
    const prevPage = record.progress.currentPage || 0;
    const total = record.progress.totalPages || book.total_pages || 0;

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
    if (showingSampleSlips) return;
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
    if (!body || showingSampleSlips) return;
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
    currentPage >= 5 ? 5 : currentPage >= 3 ? 3 : currentPage >= 1 ? 1 : -1;

  // Failsafe: settle Overview entrance after ~5.4s so nothing can ever remain hidden
  useEffect(() => {
    if (!editorialStarted || editorialInstant) return;
    const t = setTimeout(() => setEditorialInstant(true), 5400);
    return () => clearTimeout(t);
  }, [editorialStarted, editorialInstant]);

  const edStateClass = !spreadMode || editorialInstant
    ? "ed-skip"
    : editorialStarted
    ? ""
    : "ed-waiting";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Open book: ${book.title}`}
      className="fixed inset-0 z-[150] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#24160e] px-1.5 pb-1.5 pt-1 sm:px-4 sm:pb-3 sm:pt-2"
      style={{
        fontFamily: 'var(--font-eb-garamond), "EB Garamond", Georgia, serif',
      }}
    >
      {/* Top Bar: 3 Brown Bookmark Tabs (Burgundy Active) + Close */}
      <header
        onPointerDown={stopFlip}
        onMouseDown={stopFlip}
        onTouchStart={stopFlip}
        className="z-[180] flex shrink-0 items-center justify-between gap-2 pb-1.5 pt-1 sm:px-1"
      >
        <nav aria-label="Book chapters" className="flex items-center gap-1.5 sm:gap-2">
          {TABS.map((t) => {
            const active = activeTabPage === t.page;
            return (
              <button
                key={t.label}
                type="button"
                onClick={() => flipTo(t.page)}
                aria-current={active ? "page" : undefined}
                className={`mb-btn !px-3 !py-1 !text-[14px] sm:!px-4 sm:!text-[15px] ${
                  active ? "mb-btn-active" : ""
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
          className="mb-btn !px-3 !py-1 !text-[14px] sm:!text-[15px]"
        >
          Close
        </button>
      </header>

      {/* Gentle unlocked-note whisper */}
      {unlockedToast && (
        <div
          role="status"
          className="fixed left-1/2 top-14 z-[200] -translate-x-1/2 rounded-full border border-[#a57c46] bg-[#3b2415] px-4 py-1.5 text-[15px] italic text-[#f6e8c8] shadow-lg"
        >
          {unlockedToast}
        </div>
      )}

      {/* Book Rim Frame around both pages */}
      <div ref={rimRef} className="mb-rim flex min-h-0 w-full flex-1 overflow-hidden">
        <div ref={stageRef} className="h-full w-full overflow-hidden">
          {/* PAGE 0: CLOSED FRONT COVER (shown alone on the right side when book opens) */}
          <section
            className="mb-page mb-cover-cloth right"
            data-density="hard"
          >
            <div
              className="flex h-full w-full flex-col items-center justify-center px-6 py-8 text-center"
            >
              <div
                onPointerDown={stopFlip}
                onPointerUp={stopFlip}
                onMouseDown={stopFlip}
                onMouseUp={stopFlip}
                onClick={(e) => {
                  stopFlip(e);
                  if (currentRef.current === 0) flipNext();
                }}
                role="button"
                tabIndex={0}
                aria-label={`Open ${book.title}`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    flipNext();
                  }
                }}
                className="flex max-h-[82%] cursor-pointer flex-col items-center justify-center gap-4"
              >
                {book.cover_url && !coverBroken ? (
                  <div className="overflow-hidden rounded-[2px] border-2 border-[#c8a566]/55 shadow-[0_22px_40px_-14px_rgba(0,0,0,0.75)]">
                    <img
                      src={book.cover_url}
                      alt={`${book.title} cover`}
                      decoding="async"
                      onError={() => setCoverBroken(true)}
                      className="max-h-[54vh] w-auto max-w-[260px] object-cover sm:max-w-[300px]"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-[2/3] w-[220px] flex-col items-center justify-center rounded-[2px] border-2 border-[#c8a566]/70 bg-[#4b231e] p-6 text-center shadow-[0_22px_40px_-14px_rgba(0,0,0,0.75)] sm:w-[260px]">
                    <div className="flex h-full w-full flex-col items-center justify-center border border-[#c8a566]/45 px-4 py-6">
                      <p className="text-[11px] uppercase tracking-[0.22em] text-[#e0c182]/85">
                        Shelf Mate Edition
                      </p>
                      <h1 className="mt-4 text-[26px] font-semibold leading-tight text-[#f5e6c5]">
                        {book.title}
                      </h1>
                      <p className="mt-3 text-[16px] italic text-[#dfcaa0]">
                        {book.author}
                      </p>
                    </div>
                  </div>
                )}
                <p className="mt-1 text-[14px] italic tracking-[0.04em] text-[#e2cba0]/85">
                  Click the cover or press Next to open
                </p>
              </div>
            </div>
          </section>

          {/* PAGE 1 (LEFT): EDITORIAL OVERVIEW — MASTHEAD, DOUBLE RULES, TITLE, 2-COL DROP CAP, WIDE ART */}
          <section
            className={`mb-page ${spreadMode ? "left" : "right"} ${edStateClass}`}
            data-density="soft"
            onClick={skipEditorial}
          >
            <div
              onPointerDown={stopFlip}
              onPointerUp={stopFlip}
              onMouseDown={stopFlip}
              onMouseUp={stopFlip}
              onClick={(e) => {
                stopFlip(e);
                skipEditorial();
              }}
              onTouchStart={stopFlip}
              onWheel={stopFlip}
              className="mb-page-inner !py-5 sm:!py-6"
            >
              <div className="mx-auto my-auto flex w-full max-w-[500px] flex-col gap-3">
                {/* 1. Masthead */}
                <div
                  className="ed-anim-fade flex flex-wrap items-baseline justify-between gap-2 text-[14px] uppercase tracking-[0.16em] text-[#4c3420]"
                  style={{ animationDelay: "0.05s" }}
                >
                  <span className="font-semibold text-[#6b2d38]">
                    The Shelf Mate Edition
                  </span>
                  <span className="text-[13px] tracking-[0.12em]">
                    {editorial.genreLabel}
                  </span>
                </div>

                {/* 2. Double rule drawing left to right */}
                <div
                  className="ed-double-rule ed-anim-draw"
                  style={{ animationDelay: "0.45s" }}
                />

                {/* 3a. Title & Author */}
                <div
                  className="ed-anim-rise text-center"
                  style={{ animationDelay: "0.95s" }}
                >
                  <h1 className="text-[clamp(28px,4vh,42px)] font-semibold leading-[1.08] tracking-[-0.01em] text-[#23170d]">
                    {book.title}
                  </h1>
                  <p className="mt-1 text-[17px] italic text-[#4c3420]">
                    by {book.author}
                  </p>
                </div>

                {/* 3b. Drop cap introduction in two columns (1 column on phones) */}
                <p
                  className="ed-dropcap ed-cols ed-anim-rise text-[16px] leading-[1.52] text-[#25180d]"
                  style={{ animationDelay: "1.45s" }}
                >
                  {editorial.intro}
                </p>

                {/* 3c. Wide picture below (or neatly closed gap with cover) */}
                {editorial.wideImage ? (
                  <figure
                    className="ed-anim-rise mt-1"
                    style={{ animationDelay: "2.05s" }}
                  >
                    <div className="relative h-[165px] w-full overflow-hidden rounded-[2px] border border-[#6e4724]/50 bg-[#2a1c12] shadow-[0_12px_24px_-14px_rgba(38,20,6,0.55)] sm:h-[185px]">
                      <img
                        src={editorial.wideImage.src}
                        alt={editorial.wideImage.alt}
                        decoding="async"
                        className="h-full w-full object-cover object-center"
                      />
                      {editorial.wideImage.hasCandleOrWindow && (
                        <>
                          {/* Subtle candle flame flicker */}
                          <span
                            aria-hidden="true"
                            className="ed-flame"
                            style={{ left: "26%", top: "24%" }}
                          />
                          <span
                            aria-hidden="true"
                            className="ed-flame"
                            style={{ left: "71%", top: "28%", animationDelay: "0.9s" }}
                          />
                          {/* Slow gentle snow */}
                          {[
                            { left: "12%", dur: "9s", delay: "0s" },
                            { left: "28%", dur: "11s", delay: "2.2s" },
                            { left: "44%", dur: "10s", delay: "4.1s" },
                            { left: "61%", dur: "12s", delay: "1.1s" },
                            { left: "77%", dur: "9.5s", delay: "3.4s" },
                            { left: "89%", dur: "11.5s", delay: "5.2s" },
                          ].map((f, i) => (
                            <span
                              key={i}
                              aria-hidden="true"
                              className="ed-snow"
                              style={{
                                left: f.left,
                                animationDuration: f.dur,
                                animationDelay: f.delay,
                              }}
                            />
                          ))}
                        </>
                      )}
                    </div>
                    <figcaption className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2 text-[12.5px] italic text-[#5e442c]">
                      <span>{editorial.wideImage.caption}</span>
                      <span>{editorial.wideImage.source}</span>
                    </figcaption>
                  </figure>
                ) : (
                  <div
                    className="ed-anim-rise mt-1 flex items-center gap-4 border-t border-[#6e4724]/25 pt-3"
                    style={{ animationDelay: "2.05s" }}
                  >
                    <BookCover
                      title={book.title}
                      author={book.author}
                      src={book.cover_url}
                      className="aspect-[2/3] h-auto w-[72px] shrink-0 rounded-none border border-[#6e4724]/40 shadow-md"
                    />
                    <p className="text-[16px] italic text-[#4c3420]">
                      Edition artwork from Open Library
                    </p>
                  </div>
                )}
              </div>
              <p className="pt-1 text-center text-[14px] text-[#5e442c]">1</p>
            </div>
          </section>

          {/* PAGE 2 (RIGHT): EDITORIAL OVERVIEW — YOU'LL LIKE THIS IF, DOUBLE RULE, SAMPLE QUOTE, SEALED NOTE, STATUS */}
          <section
            className={`mb-page right ${edStateClass}`}
            data-density="soft"
            onClick={skipEditorial}
          >
            <div
              onPointerDown={stopFlip}
              onPointerUp={stopFlip}
              onMouseDown={stopFlip}
              onMouseUp={stopFlip}
              onClick={(e) => {
                stopFlip(e);
                skipEditorial();
              }}
              onTouchStart={stopFlip}
              onWheel={stopFlip}
              className="mb-page-inner !py-5 sm:!py-6"
            >
              <div className="mx-auto my-auto flex w-full max-w-[460px] flex-col gap-4">
                {/* 4a. You'll like this if... */}
                <h2
                  className="ed-anim-rise text-[clamp(22px,3vh,28px)] font-semibold text-[#23170d]"
                  style={{ animationDelay: "2.55s" }}
                >
                  You&apos;ll like this if…
                </h2>
                <ul className="space-y-1.5 text-[16.5px] leading-[1.48] text-[#281b10]">
                  {editorial.likeIf.map((line, idx) => (
                    <li
                      key={idx}
                      className="ed-anim-rise flex items-start gap-2.5"
                      style={{ animationDelay: `${2.8 + idx * 0.25}s` }}
                    >
                      <span aria-hidden="true" className="mt-0.5 text-[#6b2d38]">
                        ✦
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>

                {/* 4b. Double rule */}
                <div
                  className="ed-double-rule ed-anim-draw"
                  style={{ animationDelay: "3.55s" }}
                />

                {/* 4c. Reader quote (labelled Sample) */}
                <blockquote
                  className="ed-anim-rise border-l-2 border-[#6b2d38]/65 pl-4"
                  style={{ animationDelay: "3.75s" }}
                >
                  <p className="font-handwritten text-[22px] leading-[1.3] text-[#281a0e]">
                    “{editorial.sampleQuote.text}”
                  </p>
                  <footer className="mt-1 text-[14px] italic text-[#5e442c]">
                    — {editorial.sampleQuote.author}{" "}
                    <span className="font-semibold text-[#6b2d38]">(Sample)</span>
                  </footer>
                </blockquote>

                {/* 4d. Tilted sealed note slip near the end */}
                <button
                  type="button"
                  onClick={() => flipTo(5)}
                  className="ed-anim-rise flex w-full -rotate-[1.1deg] items-center gap-3.5 rounded-[3px] border border-[#8b6336]/45 bg-[#f7ebd1] px-4 py-3 text-left shadow-[0_10px_20px_-14px_rgba(40,22,8,0.45)] transition hover:rotate-0 hover:bg-[#fbf2dc]"
                  style={{ animationDelay: "4.15s" }}
                >
                  <span className="mb-wax-seal" aria-hidden="true">
                    {editorial.sealedNotePage}
                  </span>
                  <div>
                    <p className="text-[16.5px] italic text-[#23170d]">
                      A note waits on page {editorial.sealedNotePage}
                    </p>
                    <p className="text-[13px] text-[#6b2d38]">
                      Sample · opens in Community
                    </p>
                  </div>
                </button>

                {/* 4e. Reading status + "I'm on page" */}
                <div
                  className="ed-anim-rise space-y-2.5 border-t border-[#6e4724]/30 pt-3.5"
                  style={{ animationDelay: "4.45s" }}
                >
                  <div className="flex flex-wrap gap-2">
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
                          className={`mb-btn !px-3.5 !py-1 !text-[15.5px] ${
                            active ? "mb-btn-active" : ""
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-baseline gap-2 text-[17px] text-[#23170d]">
                    <label htmlFor="mb-current-page" className="font-medium text-[#3b2615]">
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
                      className="w-20 border-b-2 border-[#6e4724]/55 bg-transparent px-1 pb-0.5 text-center text-[18px] font-semibold text-[#23170d] outline-none placeholder:text-[#7c5f42] focus:border-[#6b2d38]"
                    />
                    {record.progress.totalPages > 0 && (
                      <span className="text-[15.5px] italic text-[#5e442c]">
                        of {record.progress.totalPages}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <p className="pt-1 text-center text-[14px] text-[#5e442c]">2</p>
            </div>
          </section>

          {/* PAGE 3 (LEFT): REVIEWS — LARGE EMPTY STARS & "HOW DID IT MAKE YOU FEEL?" */}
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
              <div className="mx-auto my-auto flex w-full max-w-md flex-col items-center gap-5">
                <h2 className="text-[1.5em] font-semibold text-[#23170d]">
                  How did it make you feel?
                </h2>

                {/* Large interactive empty stars */}
                <div className="flex items-center justify-center gap-2.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-label={`Rate ${s} star${s === 1 ? "" : "s"}`}
                      aria-pressed={reviewRating >= s}
                      onClick={() => {
                        setReviewRating(reviewRating === s ? 0 : s);
                        setShowReviewForm(true);
                      }}
                      className={`text-[44px] leading-none transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-[#6b2d38] sm:text-[50px] ${
                        reviewRating >= s
                          ? "text-[#6b2d38]"
                          : "text-[#8e6d47]/55 hover:text-[#6b2d38]"
                      }`}
                    >
                      {reviewRating >= s ? "★" : "☆"}
                    </button>
                  ))}
                </div>

                {avgRating !== null ? (
                  <p className="text-[17px] text-[#3f2a18]">
                    <strong className="text-[#6b2d38]">
                      {avgRating.toFixed(1)}
                    </strong>{" "}
                    / 5 average from {ratingCount}{" "}
                    {ratingCount === 1 ? "rating" : "ratings"}
                  </p>
                ) : (
                  <p className="text-[17px] italic text-[#5e442c]">
                    No real ratings yet.
                  </p>
                )}

                {!showReviewForm ? (
                  <button
                    type="button"
                    onClick={() => setShowReviewForm(true)}
                    className="mb-btn mt-1"
                  >
                    Write a review
                  </button>
                ) : (
                  <form
                    onSubmit={handleAddReview}
                    className="w-full space-y-3 border-t border-[#6e4724]/30 pt-4 text-left"
                  >
                    <textarea
                      value={reviewBody}
                      onChange={(e) => setReviewBody(e.target.value)}
                      rows={3}
                      placeholder="Write a few honest lines..."
                      className="w-full resize-none border-b border-[#6e4724]/45 bg-transparent py-1.5 text-[17.5px] leading-relaxed text-[#23170d] outline-none placeholder:italic placeholder:text-[#7c5f42] focus:border-[#6b2d38]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="flex cursor-pointer items-center gap-2 text-[16px] text-[#3b2615]">
                        <input
                          type="checkbox"
                          checked={reviewSpoiler}
                          onChange={(e) => setReviewSpoiler(e.target.checked)}
                          className="h-4 w-4 accent-[#6b2d38]"
                        />
                        Contains spoilers
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setShowReviewForm(false);
                            setReviewRating(0);
                            setReviewBody("");
                            setReviewSpoiler(false);
                          }}
                          className="px-3 py-1 text-[16px] text-[#5e442c] hover:text-[#23170d]"
                        >
                          Cancel
                        </button>
                        <button type="submit" className="mb-btn mb-btn-active">
                          Save
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </div>
              <p className="pt-2 text-[14px] text-[#5e442c]">3</p>
            </div>
          </section>

          {/* PAGE 4 (RIGHT): REVIEWS — HANDWRITTEN CARDS (2 SAMPLES WHEN EMPTY) */}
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
              <div className="mx-auto my-auto flex w-full max-w-md flex-col gap-5">
                {showingSampleReviews && (
                  <p className="text-center text-[15px] italic text-[#5e442c]">
                    Sample reviews — yours will appear here.
                  </p>
                )}

                {displayedReviews.map((rev, idx) => {
                  const isFolded = rev.spoiler && !revealedReviews[rev.id];
                  const tilt = idx % 2 === 0 ? "-rotate-[1.2deg]" : "rotate-[1.2deg]";
                  return (
                    <article
                      key={rev.id}
                      className={`rounded-[3px] border border-[#8b6336]/35 bg-[#faf1da] p-5 shadow-[0_12px_24px_-14px_rgba(40,22,8,0.42)] transition ${tilt}`}
                    >
                      <div className="mb-2 flex items-center justify-between gap-2 border-b border-[#8b6336]/20 pb-1.5">
                        <p className="text-[17px] font-semibold text-[#23170d]">
                          {rev.author}
                          {rev.isSample && (
                            <span className="ml-2 text-[14px] font-normal italic text-[#6b2d38]">
                              (Sample)
                            </span>
                          )}
                        </p>
                        {rev.rating > 0 && (
                          <span
                            aria-label={`${rev.rating} out of 5 stars`}
                            className="text-[16px] tracking-wider text-[#6b2d38]"
                          >
                            {"★".repeat(rev.rating)}
                          </span>
                        )}
                      </div>
                      {isFolded ? (
                        <div className="flex items-center justify-between gap-3 py-1">
                          <p className="text-[17px] italic text-[#5e442c]">
                            Spoiler folded away.
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedReviews((p) => ({ ...p, [rev.id]: true }))
                            }
                            className="mb-btn !px-3 !py-1 !text-[14px]"
                          >
                            Read spoiler
                          </button>
                        </div>
                      ) : (
                        <>
                          <p className="font-handwritten text-[23px] leading-[1.32] text-[#281a0e]">
                            “{rev.body}”
                          </p>
                          {rev.spoiler && (
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedReviews((p) => ({ ...p, [rev.id]: false }))
                              }
                              className="mt-2 text-[15px] italic text-[#6b2d38] underline underline-offset-4"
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
              <p className="pt-2 text-center text-[14px] text-[#5e442c]">4</p>
            </div>
          </section>

          {/* PAGE 5 (LEFT): COMMUNITY — LARGE PAGE NUMBER, RIBBON BOOKMARK & "LEAVE A NOTE" */}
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
              {/* Hanging Burgundy Ribbon Bookmark */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-10 top-0 h-28 w-8 bg-[#6b2d38] shadow-[0_8px_16px_-6px_rgba(32,10,12,0.55)]"
                style={{
                  clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)",
                }}
              />

              <div className="mx-auto my-auto flex w-full max-w-md flex-col items-center gap-4">
                <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-[#6b2d38]">
                  Current Page
                </p>
                <p className="text-[76px] font-semibold leading-none text-[#23170d] sm:text-[92px]">
                  {readerPage > 0 ? readerPage : "—"}
                </p>
                <p className="max-w-xs text-[17.5px] leading-relaxed text-[#3f2a18]">
                  Folded notes left by other readers open gently as you reach
                  their page.
                </p>

                {!showNoteForm ? (
                  <button
                    type="button"
                    onClick={() => {
                      setNotePageInput(readerPage > 0 ? String(readerPage) : "");
                      setShowNoteForm(true);
                    }}
                    className="mb-btn mt-2"
                  >
                    Leave a note
                  </button>
                ) : (
                  <form
                    onSubmit={handleAddPageNote}
                    className="w-full space-y-3 border-t border-[#6e4724]/30 pt-4 text-left"
                  >
                    <div className="flex items-baseline gap-2.5 text-[17.5px]">
                      <label htmlFor="pn-page" className="text-[#3f2a18]">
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
                        className="w-20 border-b-2 border-[#6e4724]/50 bg-transparent px-1 pb-0.5 text-center font-semibold text-[#23170d] outline-none focus:border-[#6b2d38]"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {FEELINGS.map((f) => {
                        const active = noteFeeling === f;
                        return (
                          <button
                            key={f}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setNoteFeeling(f)}
                            className={`mb-btn !px-2.5 !py-1 !text-[14px] ${
                              active ? "mb-btn-active" : ""
                            }`}
                          >
                            {f}
                          </button>
                        );
                      })}
                    </div>
                    <textarea
                      value={noteBody}
                      onChange={(e) => setNoteBody(e.target.value)}
                      rows={3}
                      required
                      placeholder="Write a short note for the next reader..."
                      className="w-full resize-none border-b border-[#6e4724]/45 bg-transparent py-1.5 text-[17.5px] leading-relaxed text-[#23170d] outline-none placeholder:italic placeholder:text-[#7c5f42] focus:border-[#6b2d38]"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowNoteForm(false);
                          setNoteBody("");
                        }}
                        className="px-3 py-1 text-[16px] text-[#5e442c] hover:text-[#23170d]"
                      >
                        Cancel
                      </button>
                      <button type="submit" className="mb-btn mb-btn-active">
                        Seal &amp; leave note
                      </button>
                    </div>
                  </form>
                )}
              </div>
              <p className="pt-2 text-[14px] text-[#5e442c]">5</p>
            </div>
          </section>

          {/* PAGE 6 (RIGHT): COMMUNITY — 3 TILTED FOLDED SLIPS (1 OPEN, 2 WAX-SEALED) */}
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
              <div className="mx-auto my-auto flex w-full max-w-md flex-col gap-4">
                {showingSampleSlips && (
                  <p className="text-center text-[15px] italic text-[#5e442c]">
                    Sample slips — leave your own note on the left.
                  </p>
                )}

                {sortedNotes.map((slip, idx) => {
                  const tilt =
                    idx % 3 === 0
                      ? "-rotate-[1deg]"
                      : idx % 3 === 1
                      ? "rotate-[1.3deg]"
                      : "-rotate-[0.7deg]";
                  const isSampleOpen =
                    slip.isSample &&
                    (idx === 0 || Boolean(unfoldedSampleIds[slip.id]));
                  const unlocked = slip.isSample
                    ? isSampleOpen || readerPage >= slip.pageNumber
                    : readerPage >= slip.pageNumber;

                  if (!unlocked) {
                    return (
                      <div
                        key={slip.id}
                        className={`flex items-center justify-between gap-3 rounded-[3px] border border-[#8b6336]/40 bg-[#f6ebd0] px-5 py-4 shadow-[0_10px_20px_-14px_rgba(40,22,8,0.45)] ${tilt}`}
                      >
                        <div className="flex items-center gap-3.5">
                          <span className="mb-wax-seal" aria-hidden="true">
                            {slip.pageNumber}
                          </span>
                          <div>
                            <p className="text-[17.5px] italic text-[#2f1e10]">
                              A note waits on page {slip.pageNumber}
                            </p>
                            {slip.isSample && (
                              <p className="text-[13.5px] text-[#6b2d38]">
                                Sample · sealed until page {slip.pageNumber}
                              </p>
                            )}
                          </div>
                        </div>
                        {slip.isSample && (
                          <button
                            type="button"
                            onClick={() =>
                              setUnfoldedSampleIds((p) => ({
                                ...p,
                                [slip.id]: true,
                              }))
                            }
                            className="mb-btn !px-3 !py-1 !text-[13.5px]"
                          >
                            Unfold
                          </button>
                        )}
                      </div>
                    );
                  }

                  return (
                    <article
                      key={slip.id}
                      className={`mb-slip-unfold space-y-2 rounded-[3px] border border-[#8b6336]/40 bg-[#fbf3de] px-5 py-4 shadow-[0_12px_24px_-14px_rgba(40,22,8,0.45)] ${tilt}`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[14.5px] italic text-[#5e442c]">
                        <span>
                          Someone left you a note here · Page {slip.pageNumber}
                        </span>
                        {slip.isSample && (
                          <span className="font-semibold text-[#6b2d38]">
                            (Sample)
                          </span>
                        )}
                      </div>
                      <p className="text-[16px] font-semibold italic text-[#6b2d38]">
                        {slip.feeling}
                      </p>
                      <p className="text-[18px] leading-[1.52] text-[#23170d]">
                        {slip.note}
                      </p>
                      {!slip.isSample && (
                        <div className="flex items-center gap-5 pt-1 text-[15.5px] text-[#4a2c18]">
                          <button
                            type="button"
                            onClick={() => handleMeToo(slip.id)}
                            aria-pressed={Boolean(slip.meTooByMe)}
                            className={`transition hover:text-[#6b2d38] ${
                              slip.meTooByMe ? "font-semibold text-[#6b2d38]" : ""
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
                            className="hover:text-[#6b2d38]"
                          >
                            Reply
                          </button>
                        </div>
                      )}

                      {slip.replies.length > 0 && (
                        <div className="space-y-1 border-l-2 border-[#6e4724]/30 pl-3 pt-1 text-[16px] text-[#2e1e10]">
                          {slip.replies.map((r) => (
                            <p key={r.id}>
                              <strong>{r.author}:</strong> {r.body}
                            </p>
                          ))}
                        </div>
                      )}

                      {openReplyId === slip.id && (
                        <div className="flex items-baseline gap-2 pt-1 text-[16px]">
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
                            className="flex-1 border-b border-[#6e4724]/45 bg-transparent py-0.5 text-[#23170d] outline-none placeholder:italic placeholder:text-[#7c5f42] focus:border-[#6b2d38]"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddReply(slip.id)}
                            className="mb-btn !px-3 !py-0.5 !text-[14px]"
                          >
                            Send
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
              <p className="pt-2 text-center text-[14px] text-[#5e442c]">6</p>
            </div>
          </section>
          {/* PAGE 7: CLOSED BACK COVER (keeps showCover spread balanced) */}
          <section
            className="mb-page mb-cover-cloth left"
            data-density="hard"
          >
            <div className="flex h-full w-full flex-col items-center justify-center px-6 py-8 text-center">
              <div className="border border-[#c8a566]/35 px-8 py-6">
                <p className="text-[12px] uppercase tracking-[0.26em] text-[#e0c182]/80">
                  Shelf Mate
                </p>
                <p className="mt-2 text-[15px] italic text-[#dfcaa0]/85">
                  Finis
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Navigation: Brown Buttons */}
      <footer
        onPointerDown={stopFlip}
        onMouseDown={stopFlip}
        onTouchStart={stopFlip}
        className="z-[180] flex shrink-0 items-center justify-center gap-4 pt-2"
      >
        <button
          type="button"
          onClick={flipPrev}
          className="mb-btn !px-4 !py-1 !text-[15px]"
        >
          ← Previous
        </button>
        <span className="text-[14.5px] italic text-[#e5d2ab]">
          {currentPage === 0
            ? "Cover"
            : currentPage >= 7
            ? "Back"
            : spreadMode
            ? `${Math.ceil(currentPage / 2)} / 3`
            : `${currentPage} / 6`}
        </span>
        <button
          type="button"
          onClick={flipNext}
          className="mb-btn !px-4 !py-1 !text-[15px]"
        >
          Next →
        </button>
      </footer>
    </div>
  );
}
