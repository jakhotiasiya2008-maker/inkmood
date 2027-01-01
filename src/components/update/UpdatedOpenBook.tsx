"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { PageFlip } from "page-flip";
import type { Book } from "@/lib/types";
import type {
  BeforeYouReadData,
  BookRecord,
  ChapterComment,
  LibraryStoreData,
  SpoilerMode,
} from "@/lib/library-store";
import { BRAND_NAME } from "@/lib/brand";
import { ENABLE_BOOK_CAFE } from "@/lib/feature-flags";
import { getTrackUnit } from "@/lib/spoiler-shield";
import { getBookRecord } from "@/lib/library-store";
import {
  ReadingRoomLeftPage,
  ReadingRoomRightPage,
} from "./ReadingRoomOverview";
import {
  UpdatedReviewsLeftPage,
  UpdatedReviewsRightPage,
} from "./UpdatedReviewsSpread";
import {
  BookCafeLeftPage,
  BookCafeRightPage,
} from "./BookCafeSpread";
import {
  MyMementosLeftPage,
  MyMementosRightPage,
} from "./MyMementosSpread";

const stopFlip = (e: React.SyntheticEvent) => e.stopPropagation();

const CONTENTS_ITEMS = [
  { num: "I", title: "Overview", subtitle: "Reading room, details & similar books", page: 2 },
  { num: "II", title: "Reviews", subtitle: "Half stars, craft ratings & reactions", page: 4 },
  {
    num: "III",
    title: "My Mementos",
    subtitle: "Private quotes, notes & keepsakes",
    page: ENABLE_BOOK_CAFE ? 8 : 6,
  },
] as const;

export function UpdatedOpenBook({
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
  const rimRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<PageFlip | null>(null);
  const currentRef = useRef<number>(0);

  const [currentPage, setCurrentPage] = useState(0);
  const [spreadMode, setSpreadMode] = useState(true);
  const [coverBroken, setCoverBroken] = useState(false);
  const [selectedChapter, setSelectedChapter] = useState(1);
  const [cafeView, setCafeView] = useState<"chapter" | "debate" | "characters" | "playlists" | "moodboards">("chapter");
  const [showQuickPage, setShowQuickPage] = useState(false);
  const [quickUnit, setQuickUnit] = useState<"chapter" | "page">("chapter");
  const [quickPageDraft, setQuickPageDraft] = useState("");
  const [quickTotalDraft, setQuickTotalDraft] = useState("");
  const [showShieldMenu, setShowShieldMenu] = useState(false);
  const [confirmAllOpen, setConfirmAllOpen] = useState(false);
  const [showReflection, setShowReflection] = useState(false);
  const [refFeeling, setRefFeeling] = useState("");
  const [refHappy, setRefHappy] = useState<string>("");
  const [refRift, setRefRift] = useState<string>("");
  const [refCliff, setRefCliff] = useState<string>("");

  const record = getBookRecord(store, book);
  const spoilerMode: SpoilerMode = record.spoilerMode || "safe";
  const shieldOn = spoilerMode !== "all";
  const trackUnit = getTrackUnit(record);
  const currentPosLabel =
    trackUnit === "page"
      ? `p. ${record.progress.currentPage || 0}${record.progress.totalPages > 0 ? `/${record.progress.totalPages}` : ""}`
      : `Ch. ${record.currentChapter || 0}${record.chapterCount ? `/${record.chapterCount}` : ""}`;

  const patch = (next: Partial<BookRecord>) => {
    const turningFinished =
      next.status === "finished" && record.status !== "finished";
    onUpdateRecord(book.open_library_key, next);
    if (turningFinished && !record.reflection) {
      setShowReflection(true);
    }
  };

  const handleSaveQuickPage = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickUnit === "chapter") {
      const totalCh = Math.max(1, Number(quickTotalDraft) || record.chapterCount || 10);
      const currCh = Math.max(0, Math.min(totalCh, Number(quickPageDraft) || 0));
      patch({
        trackBy: "chapter",
        currentChapter: currCh,
        chapterCount: totalCh,
        hasSetProgress: true,
        progress: { ...record.progress, updatedAt: new Date().toISOString() },
        status: currCh >= totalCh ? "finished" : currCh > 0 && record.status === "want_to_read" ? "reading" : record.status,
      });
    } else {
      const total = Math.max(1, Number(quickTotalDraft) || record.progress.totalPages || book.total_pages || 300);
      const curr = Math.max(0, Math.min(total, Number(quickPageDraft) || 0));
      patch({
        trackBy: "page",
        progress: {
          currentPage: curr,
          totalPages: total,
          updatedAt: new Date().toISOString(),
        },
        hasSetProgress: true,
        status: curr >= total ? "finished" : curr > 0 && record.status === "want_to_read" ? "reading" : record.status,
      });
    }
    setShowQuickPage(false);
  };

  const handleSaveReflection = (skipped: boolean) => {
    if (skipped) {
      onUpdateRecord(book.open_library_key, {
        reflection: { skipped: true, savedAt: new Date().toISOString() },
      });
      setShowReflection(false);
      return;
    }
    const baseByr: BeforeYouReadData = record.beforeYouRead || {
      happyEnding: { counts: { Yes: 0, No: 0, Bittersweet: 0 }, myAnswer: null },
      thirdPartyRift: { counts: { Yes: 0, No: 0 }, myAnswer: null },
      cliffhanger: { counts: { Yes: 0, No: 0 }, myAnswer: null },
    };
    const nextByr: BeforeYouReadData = { ...baseByr };
    const bump = (k: keyof BeforeYouReadData, val: string) => {
      if (!val) return;
      const q = nextByr[k];
      const counts = { ...q.counts };
      if (q.myAnswer && counts[q.myAnswer] > 0) counts[q.myAnswer] -= 1;
      counts[val] = (counts[val] || 0) + 1;
      nextByr[k] = { ...q, counts, myAnswer: val };
    };
    bump("happyEnding", refHappy);
    bump("thirdPartyRift", refRift);
    bump("cliffhanger", refCliff);

    onUpdateRecord(book.open_library_key, {
      reflection: {
        feeling: refFeeling.trim() || undefined,
        happyEnding: refHappy || undefined,
        thirdPartyRift: refRift || undefined,
        cliffhanger: refCliff || undefined,
        savedAt: new Date().toISOString(),
      },
      beforeYouRead: nextByr,
    });
    setShowReflection(false);
  };

  // Reset cover fallback when book changes
  useEffect(() => {
    setCoverBroken(false);
  }, [book.open_library_key]);

  // Redirect any old café links/hashes cleanly to the book's Overview page when café is disabled
  useEffect(() => {
    if (ENABLE_BOOK_CAFE || typeof window === "undefined") return;
    const hash = window.location.hash.toLowerCase();
    const params = new URLSearchParams(window.location.search);
    const view = (params.get("view") || params.get("tab") || "").toLowerCase();
    const isOldCafeLink =
      hash.includes("cafe") ||
      hash.includes("small-cafe") ||
      hash.includes("big-cafe") ||
      view.includes("cafe");
    if (isOldCafeLink) {
      params.delete("view");
      params.delete("tab");
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}`;
      window.history.replaceState(null, "", nextUrl);
      currentRef.current = 2;
      try {
        flipRef.current?.flip(2, "bottom");
      } catch {
        // Flip instance may not be mounted yet; startPage handles it
      }
    }
  }, [book.open_library_key]);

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

  const build = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const leaves = Array.from(stage.querySelectorAll<HTMLElement>(".ub-page"));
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
      showPageCorners: false,
      drawShadow: true,
      maxShadowOpacity: 0.35,
      flippingTime: reducedMotion ? 1 : 950,
      mobileScrollSupport: false,
      disableFlipByClick: true,
      useMouseEvents: false,
      startPage: Math.min(currentRef.current, leaves.length - 1),
    });

    pf.loadFromHTML(leaves);
    rimRef.current?.classList.remove("mb-flipping");

    pf.on("changeState", (e) => {
      const state = String(e.data);
      const flipping =
        state === "flipping" || state === "user_fold" || state === "fold_corner";
      rimRef.current?.classList.toggle("mb-flipping", flipping);
    });

    pf.on("flip", (e) => {
      const idx = Number(e.data);
      if (!Number.isNaN(idx)) {
        currentRef.current = idx;
        setCurrentPage(idx);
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
      }, 150);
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

  const toggleSpoilerShield = () => {
    patch({ spoilerMode: shieldOn ? "all" : "safe" });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Open book: ${book.title}`}
      className="im-v2 im-v2-candle-glow fixed inset-0 z-[150] flex h-[100dvh] w-screen flex-col overflow-hidden px-1.5 pb-1.5 pt-1 sm:px-4 sm:pb-3 sm:pt-2"
    >
      {/* Top Bar: ONLY small Contents ribbon, Spoiler Shield & Close (NO section tabs) */}
      <header
        onPointerDown={stopFlip}
        onMouseDown={stopFlip}
        onTouchStart={stopFlip}
        className="z-[180] flex shrink-0 items-center justify-between gap-2 pb-1.5 pt-1 sm:px-1"
      >
        <button
          type="button"
          onClick={() => flipTo(spreadMode ? 0 : 1)}
          aria-label="Return to Contents"
          className="inline-flex items-center gap-1.5 rounded-b-[4px] border border-[#c88d73]/40 bg-[#8f3d24] px-3.5 py-1 text-[14px] font-semibold tracking-[0.04em] text-[#fdf6e8] shadow-md transition hover:bg-[#77321d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2cf83]"
        >
          <span aria-hidden="true" className="text-[12px]">🔖</span>
          Contents
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              setQuickUnit(trackUnit);
              if (trackUnit === "chapter") {
                setQuickPageDraft(String(record.currentChapter || 0));
                setQuickTotalDraft(String(record.chapterCount || 10));
              } else {
                setQuickPageDraft(String(record.progress.currentPage || 0));
                setQuickTotalDraft(String(record.progress.totalPages || book.total_pages || 300));
              }
              setShowShieldMenu(false);
              setShowQuickPage((v) => !v);
            }}
            aria-expanded={showQuickPage}
            className="rounded-[3px] border border-[#9c6639] bg-[#3e271a] px-2.5 py-1 text-[13px] font-semibold text-[#f5ebd6] transition hover:bg-[#523422]"
          >
            {currentPosLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowQuickPage(false);
              setShowShieldMenu((v) => !v);
            }}
            aria-expanded={showShieldMenu}
            className={`rounded-[3px] border px-2.5 py-1 text-[13px] font-semibold transition focus-visible:outline-2 focus-visible:outline-[#f2cf83] ${
              shieldOn
                ? "border-[#9c6639] bg-[#3e271a] text-[#f2cf83]"
                : "border-[#f5ebd6]/30 bg-transparent text-[#dfccb0] hover:bg-white/10"
            }`}
          >
            Shield: {spoilerMode.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[3px] border border-[#9c6639] bg-[#3e271a] px-2.5 py-1 text-[13px] font-semibold text-[#f5ebd6] transition hover:bg-[#523422] focus-visible:outline-2 focus-visible:outline-[#f2cf83]"
          >
            Close
          </button>
        </div>
      </header>

      {/* 3-Mode Spoiler Shield Picker (SAFE / PEEK / ALL with confirmation) */}
      {showShieldMenu && (
        <div
          role="menu"
          aria-label="Spoiler Shield mode"
          onPointerDown={stopFlip}
          onMouseDown={stopFlip}
          onClick={stopFlip}
          className="fixed right-3 top-12 z-[230] w-64 space-y-1.5 rounded-[4px] border border-[#c9a45c]/65 bg-[#22140c] p-3 text-xs text-[#f5ebd6] shadow-2xl"
        >
          {(
            [
              ["safe", "SAFE (default)", "Blur everything ahead & Ending"],
              ["peek", "PEEK", "Tap one hidden item to reveal"],
              ["all", "ALL", "Show everything (asks confirmation)"],
            ] as Array<[SpoilerMode, string, string]>
          ).map(([m, label, desc]) => (
            <button
              key={m}
              type="button"
              role="menuitemradio"
              aria-checked={spoilerMode === m}
              onClick={() => {
                if (m === "all" && spoilerMode !== "all") {
                  setShowShieldMenu(false);
                  setConfirmAllOpen(true);
                  return;
                }
                patch({ spoilerMode: m });
                setShowShieldMenu(false);
              }}
              className={`block w-full rounded-[3px] border px-2.5 py-1.5 text-left transition ${
                spoilerMode === m
                  ? "border-[#c28e97] bg-[#6b2d38] text-[#fdf5e6]"
                  : "border-[#a57c46]/35 bg-[#170e08] text-[#e6d5b2] hover:border-[#f2cf83]"
              }`}
            >
              <span className="block font-semibold">{label}</span>
              <span className="block text-[10.5px] opacity-80">{desc}</span>
            </button>
          ))}
        </div>
      )}

      {/* Confirmation dialog before switching Spoiler Shield to ALL */}
      {confirmAllOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm showing all spoilers"
          onPointerDown={stopFlip}
          onMouseDown={stopFlip}
          onClick={stopFlip}
          className="fixed inset-0 z-[260] flex items-center justify-center bg-black/65 p-4"
        >
          <div className="w-full max-w-xs space-y-3 rounded-[4px] border border-[#c9a45c]/65 bg-[#22140c] p-5 text-[#f5ebd6] shadow-2xl">
            <h3 className="text-base font-semibold">Show all spoilers?</h3>
            <p className="text-xs italic text-[#cbb691]">
              ALL mode uncovers every future chapter, page, and Ending post for this book. You can switch back to SAFE anytime.
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmAllOpen(false)}
                className="rounded-[2px] border border-[#a57c46]/45 px-3 py-1 text-xs text-[#e6d5b2]"
              >
                Keep SAFE
              </button>
              <button
                type="button"
                onClick={() => {
                  patch({ spoilerMode: "all" });
                  setConfirmAllOpen(false);
                }}
                className="rounded-[2px] border border-[#c28e97] bg-[#6b2d38] px-3 py-1 text-xs font-semibold text-[#fdf5e6]"
              >
                Yes, show all
              </button>
            </div>
          </div>
        </div>
      )}

      {/* One-tap quick position updater popover (Chapter default, Page optional) */}
      {showQuickPage && (
        <form
          onSubmit={handleSaveQuickPage}
          onPointerDown={stopFlip}
          onMouseDown={stopFlip}
          onClick={stopFlip}
          className="fixed right-3 top-12 z-[230] flex flex-col gap-2 rounded-[4px] border border-[#c9a45c]/65 bg-[#22140c] p-3 text-xs text-[#f5ebd6] shadow-2xl"
        >
          <div className="flex gap-1">
            {(["chapter", "page"] as const).map((u) => (
              <button
                key={u}
                type="button"
                aria-pressed={quickUnit === u}
                onClick={() => {
                  setQuickUnit(u);
                  if (u === "chapter") {
                    setQuickPageDraft(String(record.currentChapter || 0));
                    setQuickTotalDraft(String(record.chapterCount || 10));
                  } else {
                    setQuickPageDraft(String(record.progress.currentPage || 0));
                    setQuickTotalDraft(String(record.progress.totalPages || book.total_pages || 300));
                  }
                }}
                className={`flex-1 rounded-[2px] border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                  quickUnit === u
                    ? "border-[#c28e97] bg-[#6b2d38] text-[#fdf5e6]"
                    : "border-[#a57c46]/35 bg-[#170e08] text-[#d6c2a2]"
                }`}
              >
                {u}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label>
              <span className="block text-[10.5px] text-[#d6c2a2]">
                {quickUnit === "chapter" ? "Chapter" : "Page"}
              </span>
              <input
                type="number"
                min={0}
                inputMode="numeric"
                value={quickPageDraft}
                onChange={(e) => setQuickPageDraft(e.target.value)}
                className="mt-0.5 w-16 rounded-[2px] border border-[#a57c46]/50 bg-[#170e08] px-2 py-1 text-center text-sm outline-none"
              />
            </label>
            <label>
              <span className="block text-[10.5px] text-[#d6c2a2]">Total</span>
              <input
                type="number"
                min={1}
                inputMode="numeric"
                value={quickTotalDraft}
                onChange={(e) => setQuickTotalDraft(e.target.value)}
                className="mt-0.5 w-16 rounded-[2px] border border-[#a57c46]/50 bg-[#170e08] px-2 py-1 text-center text-sm outline-none"
              />
            </label>
            <button type="submit" className="mb-btn mb-btn-active !px-3 !py-1 !text-xs">
              Save
            </button>
            <button
              type="button"
              onClick={() => setShowQuickPage(false)}
              className="px-1.5 py-1 text-[#cbb691]"
            >
              ✕
            </button>
          </div>
        </form>
      )}

      {/* Finished Reflection Room prompt (all skippable) */}
      {showReflection && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reflection Room"
          onPointerDown={stopFlip}
          onMouseDown={stopFlip}
          onClick={stopFlip}
          className="fixed inset-0 z-[250] flex items-center justify-center bg-black/65 p-4"
        >
          <div className="w-full max-w-md space-y-4 rounded-[4px] border border-[#c9a45c]/60 bg-[#f5ebd6] p-5 text-[#22160f] shadow-2xl">
            <div className="flex items-start justify-between gap-2 border-b border-[#3e271a]/25 pb-2">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#8f3d24]">
                  Reflection Room Unlocked
                </p>
                <h2 className="mt-0.5 text-xl font-semibold">
                  You finished {book.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => handleSaveReflection(true)}
                className="text-xs font-semibold text-[#5e4736] underline"
              >
                Skip
              </button>
            </div>

            <div className="space-y-3 text-[14px]">
              <label className="block">
                <span className="font-semibold">How did it make you feel?</span>
                <input
                  value={refFeeling}
                  onChange={(e) => setRefFeeling(e.target.value)}
                  placeholder="Optional — a word or a sentence..."
                  className="mt-1 w-full border-b border-[#3e271a]/35 bg-transparent py-1 outline-none"
                />
              </label>

              <div>
                <p className="mb-1 font-semibold">Was the ending happy?</p>
                <div className="flex flex-wrap gap-1.5">
                  {["Yes", "No", "Bittersweet"].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={refHappy === opt}
                      onClick={() => setRefHappy(refHappy === opt ? "" : opt)}
                      className={`mb-btn !px-3 !py-0.5 !text-[13px] ${refHappy === opt ? "mb-btn-active" : ""}`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1 font-semibold">Was there a third-person rift?</p>
                <div className="flex flex-wrap gap-1.5">
                  {["Yes", "No"].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={refRift === opt}
                      onClick={() => setRefRift(refRift === opt ? "" : opt)}
                      className={`mb-btn !px-3 !py-0.5 !text-[13px] ${refRift === opt ? "mb-btn-active" : ""}`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1 font-semibold">Was there a cliffhanger?</p>
                <div className="flex flex-wrap gap-1.5">
                  {["Yes", "No"].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={refCliff === opt}
                      onClick={() => setRefCliff(refCliff === opt ? "" : opt)}
                      className={`mb-btn !px-3 !py-0.5 !text-[13px] ${refCliff === opt ? "mb-btn-active" : ""}`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleSaveReflection(true)}
                className="mb-btn !px-3.5 !py-1 !text-[13.5px]"
              >
                Skip
              </button>
              <button
                type="button"
                onClick={() => handleSaveReflection(false)}
                className="mb-btn mb-btn-active !px-4 !py-1 !text-[13.5px]"
              >
                Save reflection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Book Rim Frame */}
      <div
        ref={rimRef}
        className="mb-rim flex min-h-0 w-full flex-1 overflow-hidden"
        style={{ borderColor: "#2e1c12" }}
      >
        <div ref={stageRef} className="h-full w-full overflow-hidden">
          {/* PAGE 0 (LEFT ON DESKTOP, FIRST ON PHONE): BOOK COVER */}
          <section
            className={`ub-page mb-page ${spreadMode ? "left" : "right"}`}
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
              <div className="my-auto flex flex-col items-center gap-5">
                {book.cover_url && !coverBroken ? (
                  <div className="rounded-[2px] border-[5px] border-double border-[#6e4724] bg-[#f8edd0] p-2.5 shadow-[0_20px_40px_-14px_rgba(38,20,6,0.58)]">
                    <img
                      src={book.cover_url}
                      alt={`${book.title} cover`}
                      decoding="async"
                      onError={() => setCoverBroken(true)}
                      className="aspect-[2/3] h-auto w-[205px] object-cover sm:w-[250px]"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-[2/3] w-[210px] flex-col items-center justify-center rounded-[2px] border-2 border-[#9c6639]/75 bg-[#3e271a] p-6 text-center shadow-[0_20px_40px_-14px_rgba(38,20,6,0.58)] sm:w-[250px]">
                    <div className="flex h-full w-full flex-col items-center justify-center border border-[#f2cf83]/35 px-4 py-6">
                      <p className="text-[11px] uppercase tracking-[0.22em] text-[#f2cf83]/85">
                        {BRAND_NAME}
                      </p>
                      <h1 className="mt-3 text-[24px] font-semibold leading-tight text-[#f5ebd6]">
                        {book.title}
                      </h1>
                      <p className="mt-2 text-[15px] italic text-[#dfccb0]">
                        {book.author}
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <p className="text-[15px] uppercase tracking-[0.18em] text-[#8f3d24]">
                    {book.metadata?.genre || "Classic"}
                  </p>
                  <p className="mt-1 text-[17px] italic text-[#4c3420]">
                    {book.author}
                  </p>
                </div>
              </div>
              <p className="pt-2 text-[14px] text-[#5e442c]">1</p>
            </div>
          </section>

          {/* PAGE 1 (RIGHT ON DESKTOP, SECOND ON PHONE): CONTENTS LIST */}
          <section className="ub-page mb-page right" data-density="soft">
            <div
              onPointerDown={stopFlip}
              onPointerUp={stopFlip}
              onMouseDown={stopFlip}
              onMouseUp={stopFlip}
              onClick={stopFlip}
              onTouchStart={stopFlip}
              onWheel={stopFlip}
              className="mb-page-inner relative justify-center"
            >
              {/* Subtle pressed botanical leaf SVG */}
              <svg
                aria-hidden="true"
                viewBox="0 0 80 120"
                className="pointer-events-none absolute right-6 top-5 h-20 w-14 text-[#5d6949]/35"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
              >
                <path d="M40 112 C42 75 40 42 42 10" />
                <path d="M41 84 C20 76 14 58 18 46 C28 50 38 62 41 84 Z" fill="currentColor" fillOpacity="0.14" />
                <path d="M41 64 C62 58 68 40 62 28 C52 34 44 46 41 64 Z" fill="currentColor" fillOpacity="0.14" />
              </svg>

              <div className="mx-auto my-auto w-full max-w-md space-y-6">
                <div className="border-b-2 border-[#3e271a]/45 pb-3">
                  <p className="text-[12.5px] uppercase tracking-[0.22em] text-[#8f3d24]">
                    {book.title}
                  </p>
                  <h2 className="mt-1 text-[clamp(30px,4.2vh,40px)] font-semibold leading-tight text-[#22160f]">
                    Contents
                  </h2>
                </div>

                <ol className="divide-y divide-[#3e271a]/20">
                  {CONTENTS_ITEMS.map((item) => (
                    <li key={item.title}>
                      <button
                        type="button"
                        onClick={() => flipTo(item.page)}
                        className="group flex w-full items-baseline justify-between gap-4 py-4 text-left transition hover:pl-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8f3d24]"
                      >
                        <div className="flex items-baseline gap-3.5">
                          <span className="w-7 text-[15px] font-semibold italic text-[#8f3d24]">
                            {item.num}.
                          </span>
                          <div>
                            <p className="text-[22px] font-semibold text-[#22160f] group-hover:text-[#8f3d24]">
                              {item.title}
                            </p>
                            <p className="text-[15.5px] italic text-[#5e4736]">
                              {item.subtitle}
                            </p>
                          </div>
                        </div>
                        <span
                          aria-hidden="true"
                          className="text-[18px] text-[#9c6639] transition group-hover:translate-x-0.5 group-hover:text-[#8f3d24]"
                        >
                          →
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
              <p className="pt-2 text-center text-[14px] text-[#5e442c]">2</p>
            </div>
          </section>

          {/* STAGE 3: OVERVIEW — WARM READING ROOM & COFFEE TABLE (PAGES 2–3) */}
          <section
            className={`ub-page mb-page ${spreadMode ? "left" : "right"}`}
            data-density="soft"
          >
            <ReadingRoomLeftPage book={book} record={record} patch={patch} />
          </section>
          <section className="ub-page mb-page right" data-density="soft">
            <ReadingRoomRightPage
              book={book}
              record={record}
              store={store}
              shieldOn={shieldOn}
              patch={patch}
              onAddCharacter={
                ENABLE_BOOK_CAFE
                  ? () => {
                      setCafeView("characters");
                      flipTo(spreadMode ? 6 : 7);
                    }
                  : undefined
              }
            />
          </section>

          {/* STAGE 4: REVIEWS — HALF STARS, CRAFT RATINGS & ONE-TAP REACTIONS (PAGES 4–5) */}
          <section
            className={`ub-page mb-page ${spreadMode ? "left" : "right"}`}
            data-density="soft"
          >
            <UpdatedReviewsLeftPage record={record} patch={patch} />
          </section>
          <section className="ub-page mb-page right" data-density="soft">
            <UpdatedReviewsRightPage
              record={record}
              shieldOn={shieldOn}
              spoilerMode={spoilerMode}
              patch={patch}
            />
          </section>

          {/* STAGE 5 & 6: COMMUNITY — THE BOOK CAFE (behind ENABLE_BOOK_CAFE flag) */}
          {ENABLE_BOOK_CAFE && (
            <>
              <section
                className={`ub-page mb-page ${spreadMode ? "left" : "right"}`}
                data-density="soft"
              >
                <BookCafeLeftPage
                  record={record}
                  selectedChapter={selectedChapter}
                  activeView={cafeView}
                  shieldOn={shieldOn}
                  spoilerMode={spoilerMode}
                  onSelectChapter={setSelectedChapter}
                  onSelectView={setCafeView}
                  onOpenReflection={() => setShowReflection(true)}
                  patch={patch}
                />
              </section>
              <section className="ub-page mb-page right" data-density="soft">
                <BookCafeRightPage
                  bookKey={book.open_library_key}
                  bookTitle={book.title}
                  bookAuthor={book.author}
                  bookCoverUrl={book.cover_url}
                  record={record}
                  chapter={selectedChapter}
                  activeView={cafeView}
                  shieldOn={shieldOn}
                  spoilerMode={spoilerMode}
                  patch={patch}
                />
              </section>
            </>
          )}

          {/* STAGE 10: MY MEMENTOS + FINISHED PASSPORT STAMP (PAGES 8–9) */}
          <section
            className={`ub-page mb-page ${spreadMode ? "left" : "right"}`}
            data-density="soft"
          >
            <MyMementosLeftPage record={record} patch={patch} />
          </section>

          <section className="ub-page mb-page right" data-density="soft">
            <MyMementosRightPage
              bookKey={book.open_library_key}
              bookTitle={book.title}
              record={record}
              patch={patch}
            />
          </section>
        </div>
      </div>

      {/* Bottom Navigation */}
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
          {spreadMode
            ? `${Math.floor(currentPage / 2) + 1} / 5`
            : `${currentPage + 1} / 10`}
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
