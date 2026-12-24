"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { PageFlip } from "page-flip";
import { ArrowBigUp, ExternalLink, ImagePlus, Plus, ShieldCheck, ShoppingBag, Trash2 } from "lucide-react";
import type { Book } from "@/lib/types";
import {
  BOOK_COLOR_THEMES,
  getBookRecord,
  type BookBoardItem,
  type BookClub,
  type BookRecord,
  type BookReview,
  type DiscussionReply,
  type DiscussionThread,
  type LibraryStoreData,
  type ReadingShelfStatus,
  type SpoilerMode,
} from "@/lib/library-store";
import { getBuyBookUrl } from "@/lib/goodreads";
import { BookCover } from "./BookCover";
import {
  CastLeftPage,
  CastMoodBoardPage,
  CastOpinionsPage,
  CastRightPage,
} from "./CastSpread";
import { TimeCapsulePage } from "./TimeCapsulePage";

const stopFlip = (e: React.SyntheticEvent) => e.stopPropagation();

const TABS = [
  { page: 0, label: "Cover" },
  { page: 1, label: "Contents" },
  { page: 2, label: "Overview" },
  { page: 3, label: "Discussion" },
  { page: 4, label: "Reviews" },
  { page: 5, label: "Aesthetics" },
  { page: 6, label: "Tracker" },
  { page: 7, label: "Clubs" },
  { page: 8, label: "Characters" },
  { page: 12, label: "Capsule" },
];

export function RealOpenBook({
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
  const fileRef = useRef<HTMLInputElement>(null);

  const [currentPage, setCurrentPage] = useState(0);
  const [spreadMode, setSpreadMode] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [spoilerModalOpen, setSpoilerModalOpen] = useState(false);
  const [spoilerNotice, setSpoilerNotice] = useState<string | null>(null);
  const [selectedCharacterId, setSelectedCharacterId] = useState<string | null>(null);
  const [setupPage, setSetupPage] = useState("");
  const [setupTotal, setSetupTotal] = useState("");
  const [setupMode, setSetupMode] = useState<SpoilerMode>("safe");

  // Forms
  const [threadTitle, setThreadTitle] = useState("");
  const [threadBody, setThreadBody] = useState("");
  const [threadSpoiler, setThreadSpoiler] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewBody, setReviewBody] = useState("");
  const [reviewSpoiler, setReviewSpoiler] = useState(false);
  const [boardQuote, setBoardQuote] = useState("");
  const [rightsChecked, setRightsChecked] = useState(false);
  const [pageInput, setPageInput] = useState("");
  const [totalInput, setTotalInput] = useState("");
  const [clubName, setClubName] = useState("");
  const [clubDesc, setClubDesc] = useState("");
  const [clubSchedule, setClubSchedule] = useState("");

  // Lock background page scroll while book is open full-screen
  useEffect(() => {
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, []);

  // Build StPageFlip using exact settings from inkmood-page-flip.html
  const build = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const leaves = Array.from(stage.querySelectorAll<HTMLElement>(".im-page"));
    if (leaves.length === 0) return;

    if (flipRef.current) {
      try {
        currentRef.current = flipRef.current.getCurrentPageIndex();
      } catch {
        // Keep last known index
      }
    }

    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (w === 0 || h === 0) return;

    const spread = w > 700 && w > h;
    setSpreadMode(spread);
    const pageW = Math.floor(spread ? w / 2 : w);

    const bookWrapper = document.createElement("div");
    bookWrapper.style.width = `${spread ? pageW * 2 : pageW}px`;
    bookWrapper.style.height = `${h}px`;
    bookWrapper.style.margin = "0 auto";
    stage.appendChild(bookWrapper);

    leaves.forEach((el, i) => {
      el.classList.remove("left", "right");
      el.classList.add(spread && i % 2 === 0 ? "left" : "right");
      el.setAttribute("data-density", "soft");
    });

    const pf = new PageFlip(bookWrapper, {
      width: pageW,
      height: h,
      size: "fixed",
      usePortrait: true,
      showCover: false,
      drawShadow: true,
      maxShadowOpacity: 0.6,
      flippingTime: 1100,
      mobileScrollSupport: false,
      startPage: currentRef.current,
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
      // Restore React-managed leaf nodes before destroying StPageFlip
      leaves.forEach((leaf) => {
        leaf.removeAttribute("style");
        stage.appendChild(leaf);
      });
      try {
        pf.destroy();
      } catch {
        // Ignore teardown issues
      }
      bookWrapper.remove();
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
      if (e.key === "ArrowRight") flipNext();
      if (e.key === "ArrowLeft") flipPrev();
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      document.documentElement.requestFullscreen?.();
    }
  };

  const record = getBookRecord(store, book);
  const theme = record.theme;
  const spoilerMode: SpoilerMode = record.spoilerMode || "safe";
  const showSpoilerPrompt = !record.hasSetProgress || spoilerModalOpen;
  const buyUrl =
    book.metadata?.buy_url ||
    getBuyBookUrl({
      title: book.title,
      author: book.author,
      isbn: book.metadata?.isbn,
    });

  const patch = (next: Partial<BookRecord>) =>
    onUpdateRecord(book.open_library_key, next);

  const pct =
    record.progress.totalPages > 0
      ? Math.min(
          100,
          Math.round(
            (record.progress.currentPage / record.progress.totalPages) * 100
          )
        )
      : 0;

  // Handlers
  const handleAddThread = (e: React.FormEvent) => {
    e.preventDefault();
    if (!threadTitle.trim() || !threadBody.trim()) return;
    const t: DiscussionThread = {
      id: `th-${Date.now()}`,
      title: threadTitle.trim(),
      author: "You",
      body: threadBody.trim(),
      upvotes: 1,
      spoiler: threadSpoiler,
      createdAt: new Date().toISOString(),
      replies: [],
    };
    patch({ threads: [t, ...record.threads] });
    setThreadTitle("");
    setThreadBody("");
    setThreadSpoiler(false);
  };

  const handleAddReply = (threadId: string) => {
    const text = (replyDrafts[threadId] || "").trim();
    if (!text) return;
    const rep: DiscussionReply = {
      id: `rep-${Date.now()}`,
      author: "You",
      body: text,
      upvotes: 1,
      spoiler: false,
      createdAt: new Date().toISOString(),
      replies: [],
    };
    patch({
      threads: record.threads.map((t) =>
        t.id === threadId ? { ...t, replies: [...t.replies, rep] } : t
      ),
    });
    setReplyDrafts((p) => ({ ...p, [threadId]: "" }));
  };

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBody.trim()) return;
    const rev: BookReview = {
      id: `rev-${Date.now()}`,
      author: "You",
      rating: reviewRating,
      body: reviewBody.trim(),
      spoiler: reviewSpoiler,
      createdAt: new Date().toISOString(),
    };
    patch({ reviews: [rev, ...record.reviews] });
    setReviewBody("");
    setReviewSpoiler(false);
  };

  const handleAddQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardQuote.trim()) return;
    const item: BookBoardItem = {
      id: `bi-${Date.now()}`,
      type: "quote",
      content: boardQuote.trim(),
      label: "Quote",
    };
    patch({ boardItems: [item, ...record.boardItems] });
    setBoardQuote("");
  };

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!rightsChecked) {
      alert("Please confirm you have the right to upload this image.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const item: BookBoardItem = {
        id: `img-${Date.now()}`,
        type: "image",
        content: String(reader.result || ""),
        label: file.name,
      };
      patch({ boardItems: [item, ...record.boardItems] });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const showNotice = (msg: string) => {
    setSpoilerNotice(msg);
    setTimeout(() => setSpoilerNotice((prev) => (prev === msg ? null : prev)), 3200);
  };

  const isAheadSpoiler = (spoiler: boolean, itemPct?: number) => {
    if (!spoiler) return false;
    if (spoilerMode === "all") return false;
    const threshold = itemPct ?? 50;
    return pct < threshold;
  };

  const handleSaveSpoilerSetup = (e: React.FormEvent) => {
    e.preventDefault();
    const total = Math.max(
      1,
      Number(setupTotal) || record.progress.totalPages || book.total_pages || 300
    );
    const curr = Math.max(
      0,
      Math.min(total, setupPage !== "" ? Number(setupPage) : record.progress.currentPage)
    );
    const newPct = Math.round((curr / total) * 100);
    const newlyUnlocked = record.threads.filter((t) => {
      if (!t.spoiler) return false;
      const th = t.spoilerPct ?? 50;
      return pct < th && newPct >= th;
    }).length;

    patch({
      progress: {
        currentPage: curr,
        totalPages: total,
        updatedAt: new Date().toISOString(),
      },
      spoilerMode: setupMode,
      hasSetProgress: true,
      status: curr >= total ? "finished" : curr > 0 ? "reading" : record.status,
    });
    setSpoilerModalOpen(false);
    setSetupPage("");
    setSetupTotal("");
    if (newlyUnlocked > 0) {
      showNotice(
        `${newlyUnlocked} new ${newlyUnlocked === 1 ? "discussion" : "discussions"} unlocked!`
      );
    } else {
      showNotice(`Spoiler shield set to ${setupMode.toUpperCase()} (${newPct}%).`);
    }
  };

  const handleReportSpoiler = (id: string) => {
    const existing = record.reportedSpoilers || [];
    if (existing.includes(id)) {
      showNotice("Already reported as spoiler.");
      return;
    }
    patch({ reportedSpoilers: [...existing, id] });
    showNotice("Spoiler reported (saved locally).");
  };

  const handleSaveTracker = (e: React.FormEvent) => {
    e.preventDefault();
    const total = Math.max(
      1,
      Number(totalInput) || record.progress.totalPages || book.total_pages || 300
    );
    const curr = Math.max(
      0,
      Math.min(
        total,
        pageInput !== "" ? Number(pageInput) : record.progress.currentPage
      )
    );
    const newPct = Math.round((curr / total) * 100);
    const newlyUnlocked = record.threads.filter((t) => {
      if (!t.spoiler) return false;
      const th = t.spoilerPct ?? 50;
      return pct < th && newPct >= th;
    }).length;

    patch({
      progress: {
        currentPage: curr,
        totalPages: total,
        updatedAt: new Date().toISOString(),
      },
      hasSetProgress: true,
      status: curr >= total ? "finished" : curr > 0 ? "reading" : record.status,
    });
    setPageInput("");
    setTotalInput("");
    if (newlyUnlocked > 0) {
      showNotice(
        `${newlyUnlocked} new ${newlyUnlocked === 1 ? "discussion" : "discussions"} unlocked!`
      );
    }
  };

  const handleAddClub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clubName.trim()) return;
    const club: BookClub = {
      id: `club-${Date.now()}`,
      name: clubName.trim(),
      description: clubDesc.trim() || "A relaxed reading group for this book.",
      schedule: clubSchedule.trim() || "Flexible pace",
      createdAt: new Date().toISOString(),
    };
    patch({ clubs: [club, ...record.clubs] });
    setClubName("");
    setClubDesc("");
    setClubSchedule("");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Open book: ${book.title}`}
      className="im-stage"
    >
      {/* Top Bookmark Tabs + Close */}
      <div
        onPointerDown={stopFlip}
        onMouseDown={stopFlip}
        onTouchStart={stopFlip}
        className="pointer-events-none fixed inset-x-0 top-0 z-[180] flex items-center justify-between gap-2 px-3 pt-2.5"
      >
        <div className="pointer-events-auto flex min-w-0 flex-1 gap-1 overflow-x-auto pb-1">
          {TABS.map((t) => (
            <button
              key={t.page}
              type="button"
              onClick={() => flipTo(t.page)}
              className="im-book-btn shrink-0 !px-2.5 !py-1 !text-[12px]"
              style={{
                background: currentPage === t.page ? "#6b2d38" : "#4a2c18",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 pb-1">
          <button
            type="button"
            onClick={() => {
              setSetupMode(spoilerMode);
              setSpoilerModalOpen(true);
            }}
            className="im-book-btn !px-2.5 !py-1 !text-[12px]"
            title="Change reading page or spoiler mode"
          >
            {spoilerMode === "safe"
              ? `Safe · ${pct}%`
              : spoilerMode === "peek"
              ? `Peek · ${pct}%`
              : "All"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="im-book-btn !px-3 !py-1 !text-[12px]"
          >
            Close
          </button>
        </div>
      </div>

      {/* Exact StPageFlip Stage from inkmood-page-flip.html */}
      <div ref={stageRef} className="h-full w-full">
        {/* PAGE 1: COVER */}
        <div
          className={`im-page ${spreadMode ? "left" : "right"}`}
          data-density="soft"
        >
          <div className="im-page-inner items-center justify-center text-center">
            <div className="mb-5 overflow-hidden rounded shadow-[0_18px_36px_-12px_rgba(40,20,5,0.55)] ring-1 ring-black/20">
              <BookCover
                title={book.title}
                author={book.author}
                src={book.cover_url}
                className="aspect-[2/3] h-auto w-[190px] sm:w-[240px]"
              />
            </div>
            <h1 className="m-0 text-[2em] font-semibold leading-tight">
              {book.title}
            </h1>
            <p className="mt-2 italic">{book.author}</p>
            <p className="mt-1 text-[0.78em] italic opacity-75">
              Drag a corner of the page to turn it.
            </p>
            <div className="mt-auto text-[0.8em]">1</div>
          </div>
        </div>

        {/* PAGE 2: CONTENTS */}
        <div className="im-page right" data-density="soft">
          <div className="im-page-inner items-center justify-center text-center">
            <h2 className="mb-5 text-[1.9em] font-semibold">Contents</h2>
            <div
              onPointerDown={stopFlip}
              onMouseDown={stopFlip}
              onTouchStart={stopFlip}
              className="flex flex-col gap-2.5 text-[1.05em]"
            >
              {[
                { page: 2, label: "Overview" },
                { page: 3, label: "Discussion" },
                { page: 4, label: "Reviews" },
                { page: 5, label: "Aesthetics" },
                { page: 6, label: "Page Tracker" },
                { page: 7, label: "Clubs" },
                { page: 8, label: "Characters" },
                { page: 12, label: "Time Capsule" },
              ].map((item) => (
                <button
                  key={item.page}
                  type="button"
                  onClick={() => flipTo(item.page)}
                  className="underline-offset-4 hover:text-[#6b2d38] hover:underline"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="mt-auto text-[0.8em]">2</div>
          </div>
        </div>

        {/* PAGE 3: OVERVIEW */}
        <div
          className={`im-page ${spreadMode ? "left" : "right"}`}
          data-density="soft"
        >
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            className="im-page-inner gap-4"
          >
            <h2 className="text-center text-[1.7em] font-semibold">Overview</h2>
            <p className="text-center italic opacity-80">
              {book.title} — {book.author}
              {book.first_publish_year ? ` (${book.first_publish_year})` : ""}
            </p>
            {book.metadata?.description && (
              <p className="text-[0.88em] leading-relaxed">
                {book.metadata.description}
              </p>
            )}
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              {(
                [
                  ["want_to_read", "Want to read"],
                  ["reading", "Reading"],
                  ["finished", "Finished"],
                ] as Array<[ReadingShelfStatus, string]>
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => patch({ status: val })}
                  className="im-book-btn !px-3 !py-1 !text-[13px]"
                  style={{
                    background: record.status === val ? "#6b2d38" : "#4a2c18",
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex justify-center">
              <a
                href={buyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[0.85em] font-semibold text-[#4a2c18] underline"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Buy a copy
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="mt-auto text-center text-[0.8em]">3</div>
          </div>
        </div>

        {/* PAGE 4: DISCUSSION */}
        <div className="im-page right" data-density="soft">
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            className="im-page-inner gap-3"
          >
            <h2 className="text-center text-[1.7em] font-semibold">Discussion</h2>
            <form onSubmit={handleAddThread} className="space-y-1.5 text-[13px]">
              <input
                value={threadTitle}
                onChange={(e) => setThreadTitle(e.target.value)}
                placeholder="Thread title..."
                className="w-full rounded border border-[#8b5a2b]/40 bg-[#f6ebd0]/80 px-2.5 py-1 outline-none"
              />
              <textarea
                value={threadBody}
                onChange={(e) => setThreadBody(e.target.value)}
                rows={2}
                placeholder="Write a thread..."
                className="w-full rounded border border-[#8b5a2b]/40 bg-[#f6ebd0]/80 px-2.5 py-1 outline-none"
              />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1 text-[12px]">
                  <input
                    type="checkbox"
                    checked={threadSpoiler}
                    onChange={(e) => setThreadSpoiler(e.target.checked)}
                  />
                  Spoiler
                </label>
                <button type="submit" className="im-book-btn !px-3 !py-1 !text-[12px]">
                  Post
                </button>
              </div>
            </form>

            <div className="space-y-2.5 text-[14px]">
              {record.threads.map((t) => {
                const ahead = isAheadSpoiler(t.spoiler, t.spoilerPct);
                const blurred = ahead && !revealedIds[t.id];
                const reported = (record.reportedSpoilers || []).includes(t.id);
                return (
                  <div
                    key={t.id}
                    className="rounded border border-[#8b5a2b]/30 bg-[#f6ebd0]/50 p-2.5"
                  >
                    <div className="flex items-start gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          patch({
                            threads: record.threads.map((x) =>
                              x.id === t.id ? { ...x, upvotes: x.upvotes + 1 } : x
                            ),
                          })
                        }
                        className="flex flex-col items-center text-[11px] font-semibold text-[#6b2d38]"
                      >
                        <ArrowBigUp className="h-3.5 w-3.5" />
                        {t.upvotes}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <p className="font-semibold">
                            {t.title}{" "}
                            {t.isSample && (
                              <span className="text-[11px] font-normal italic opacity-70">
                                (Sample)
                              </span>
                            )}
                          </p>
                          <div className="flex items-center gap-1.5 text-[11px]">
                            {t.spoiler && (
                              <span className="rounded bg-[#6b2d38]/15 px-1.5 py-0.5 text-[#6b2d38]">
                                {t.spoilerPct ?? 50}%+
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleReportSpoiler(t.id)}
                              className="underline opacity-65 hover:opacity-100"
                            >
                              {reported ? "Reported" : "Report spoiler"}
                            </button>
                          </div>
                        </div>
                        <div className="relative">
                          <p className={blurred ? "blur-sm select-none" : ""}>
                            {t.body}
                          </p>
                          {blurred && (
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedIds((p) => ({ ...p, [t.id]: true }))
                              }
                              className="im-book-btn mt-1 !px-2 !py-0.5 !text-[11px]"
                            >
                              {spoilerMode === "peek"
                                ? "Peek spoiler"
                                : "Reveal spoiler"}
                            </button>
                          )}
                        </div>
                        <div className="mt-1.5 space-y-1 border-l border-[#8b5a2b]/35 pl-2.5 text-[12px]">
                          {t.replies.map((r) => (
                            <p key={r.id}>
                              <strong>{r.author}:</strong> {r.body}
                            </p>
                          ))}
                          <div className="flex gap-1 pt-0.5">
                            <input
                              value={replyDrafts[t.id] || ""}
                              onChange={(e) =>
                                setReplyDrafts((p) => ({
                                  ...p,
                                  [t.id]: e.target.value,
                                }))
                              }
                              placeholder="Reply..."
                              className="flex-1 rounded border border-[#8b5a2b]/35 bg-[#f6ebd0]/80 px-2 py-0.5 text-[12px] outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddReply(t.id)}
                              className="im-book-btn !px-2 !py-0.5 !text-[11px]"
                            >
                              Reply
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-auto text-center text-[0.8em]">4</div>
          </div>
        </div>

        {/* PAGE 5: REVIEWS */}
        <div
          className={`im-page ${spreadMode ? "left" : "right"}`}
          data-density="soft"
        >
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            className="im-page-inner gap-3"
          >
            <h2 className="text-center text-[1.7em] font-semibold">Reviews</h2>
            <form onSubmit={handleAddReview} className="space-y-1.5 text-[13px]">
              <div className="flex items-center gap-1 text-base">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setReviewRating(s)}
                    className={
                      reviewRating >= s ? "text-[#8b5a2b]" : "text-[#b89f72]"
                    }
                  >
                    ★
                  </button>
                ))}
              </div>
              <textarea
                value={reviewBody}
                onChange={(e) => setReviewBody(e.target.value)}
                rows={2}
                placeholder="Write a review..."
                className="w-full rounded border border-[#8b5a2b]/40 bg-[#f6ebd0]/80 px-2.5 py-1 outline-none"
              />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1 text-[12px]">
                  <input
                    type="checkbox"
                    checked={reviewSpoiler}
                    onChange={(e) => setReviewSpoiler(e.target.checked)}
                  />
                  Spoiler
                </label>
                <button type="submit" className="im-book-btn !px-3 !py-1 !text-[12px]">
                  Save
                </button>
              </div>
            </form>
            <div className="space-y-2.5 text-[14px]">
              {record.reviews.map((rev) => {
                const blurred = rev.spoiler && !revealedIds[rev.id];
                return (
                  <div
                    key={rev.id}
                    className="rounded border border-[#8b5a2b]/30 bg-[#f6ebd0]/50 p-2.5"
                  >
                    <p className="font-semibold">
                      {rev.author}{" "}
                      <span className="text-[#8b5a2b]">
                        {"★".repeat(rev.rating)}
                      </span>
                    </p>
                    <p className={blurred ? "blur-sm select-none" : ""}>
                      {rev.body}
                    </p>
                    {blurred && (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedIds((p) => ({ ...p, [rev.id]: true }))
                        }
                        className="im-book-btn mt-1 !px-2 !py-0.5 !text-[11px]"
                      >
                        Reveal spoiler
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-auto text-center text-[0.8em]">5</div>
          </div>
        </div>

        {/* PAGE 6: AESTHETICS */}
        <div className="im-page right" data-density="soft">
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            className="im-page-inner gap-3"
          >
            <h2 className="text-center text-[1.7em] font-semibold">Aesthetics</h2>
            <div className="grid grid-cols-2 gap-1.5 text-[12px]">
              {BOOK_COLOR_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => patch({ theme: t })}
                  className={`rounded border px-2 py-1.5 text-left font-semibold ${
                    record.theme.id === t.id ? "ring-2 ring-[#3b2a18]" : ""
                  }`}
                  style={{ backgroundColor: t.bg, color: t.text }}
                >
                  {t.name}
                </button>
              ))}
            </div>
            <form onSubmit={handleAddQuote} className="flex gap-1.5 text-[13px]">
              <input
                value={boardQuote}
                onChange={(e) => setBoardQuote(e.target.value)}
                placeholder="Add quote..."
                className="flex-1 rounded border border-[#8b5a2b]/40 bg-[#f6ebd0]/80 px-2.5 py-1 outline-none"
              />
              <button type="submit" className="im-book-btn inline-flex items-center gap-1 !px-2.5 !py-1 !text-[12px]">
                <Plus className="h-3 w-3" /> Add
              </button>
            </form>
            <div className="flex items-center justify-between text-[12px]">
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={rightsChecked}
                  onChange={(e) => setRightsChecked(e.target.checked)}
                />
                <ShieldCheck className="h-3 w-3" /> Rights confirmed
              </label>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleUploadImage}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="im-book-btn inline-flex items-center gap-1 !px-2.5 !py-1 !text-[11px]"
              >
                <ImagePlus className="h-3 w-3" /> Upload
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[13px]">
              {record.boardItems.map((it) => (
                <div
                  key={it.id}
                  className="rounded border border-[#8b5a2b]/30 bg-[#f6ebd0]/50 p-2"
                >
                  {it.type === "image" ? (
                    <img
                      src={it.content}
                      alt={it.label || "Board"}
                      className="h-20 w-full rounded object-cover"
                    />
                  ) : (
                    <p className="italic">“{it.content}”</p>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        boardItems: record.boardItems.filter(
                          (x) => x.id !== it.id
                        ),
                      })
                    }
                    className="mt-1 inline-flex items-center gap-1 text-[11px] opacity-70 hover:opacity-100"
                  >
                    <Trash2 className="h-3 w-3" /> Remove
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-auto text-center text-[0.8em]">6</div>
          </div>
        </div>

        {/* PAGE 7: PAGE TRACKER */}
        <div
          className={`im-page ${spreadMode ? "left" : "right"}`}
          data-density="soft"
        >
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            className="im-page-inner items-center justify-center gap-5 text-center"
          >
            <h2 className="text-[1.7em] font-semibold">Page Tracker</h2>
            <div
              className="relative h-40 w-12 overflow-hidden rounded-t-sm border border-[#5b4125]/35 bg-[#d9c499]"
              style={{
                clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 88%, 0 100%)",
              }}
            >
              <div
                className="absolute bottom-0 left-0 right-0 transition-all duration-500"
                style={{ height: `${pct}%`, backgroundColor: theme.accent }}
              />
            </div>
            <p className="text-[1.6em] font-semibold">{pct}%</p>
            <p className="text-[0.85em] italic">
              Page {record.progress.currentPage} of {record.progress.totalPages}
            </p>
            <form
              onSubmit={handleSaveTracker}
              className="flex w-full max-w-xs gap-2 text-[13px]"
            >
              <input
                type="number"
                min={0}
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                placeholder="Page"
                className="w-1/2 rounded border border-[#8b5a2b]/40 bg-[#f6ebd0]/80 px-2.5 py-1 outline-none"
              />
              <input
                type="number"
                min={1}
                value={totalInput}
                onChange={(e) => setTotalInput(e.target.value)}
                placeholder="Total"
                className="w-1/2 rounded border border-[#8b5a2b]/40 bg-[#f6ebd0]/80 px-2.5 py-1 outline-none"
              />
              <button type="submit" className="im-book-btn !px-3 !py-1 !text-[12px]">
                Save
              </button>
            </form>
            <div className="mt-auto text-center text-[0.8em]">7</div>
          </div>
        </div>

        {/* PAGE 8: CLUBS */}
        <div className="im-page right" data-density="soft">
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            className="im-page-inner gap-3"
          >
            <h2 className="text-center text-[1.7em] font-semibold">Clubs</h2>
            <div className="space-y-2 text-[14px]">
              {record.clubs.map((c) => (
                <div
                  key={c.id}
                  className="rounded border border-[#8b5a2b]/30 bg-[#f6ebd0]/50 p-2.5"
                >
                  <p className="font-semibold">{c.name}</p>
                  <p>{c.description}</p>
                  <p className="mt-1 text-[12px] italic opacity-75">
                    {c.schedule}
                  </p>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddClub} className="space-y-1.5 text-[13px]">
              <input
                value={clubName}
                onChange={(e) => setClubName(e.target.value)}
                placeholder="Club name"
                className="w-full rounded border border-[#8b5a2b]/40 bg-[#f6ebd0]/80 px-2.5 py-1 outline-none"
              />
              <input
                value={clubDesc}
                onChange={(e) => setClubDesc(e.target.value)}
                placeholder="Description"
                className="w-full rounded border border-[#8b5a2b]/40 bg-[#f6ebd0]/80 px-2.5 py-1 outline-none"
              />
              <input
                value={clubSchedule}
                onChange={(e) => setClubSchedule(e.target.value)}
                placeholder="Reading schedule"
                className="w-full rounded border border-[#8b5a2b]/40 bg-[#f6ebd0]/80 px-2.5 py-1 outline-none"
              />
              <button type="submit" className="im-book-btn !px-3 !py-1 !text-[12px]">
                Create club
              </button>
            </form>
            <div className="mt-auto text-center text-[0.8em]">8</div>
          </div>
        </div>

        {/* PAGE 9 (LEFT): CAST OF CHARACTERS / SELECTED CHARACTER PROFILE */}
        <div
          className={`im-page ${spreadMode ? "left" : "right"}`}
          data-density="soft"
        >
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            className="im-page-inner gap-3"
          >
            <CastLeftPage
              characters={record.characters || []}
              selectedId={selectedCharacterId}
              progressPct={pct}
              spoilerMode={spoilerMode}
              onSelect={setSelectedCharacterId}
              onUpdateCharacters={(next) => patch({ characters: next })}
            />
            <div className="mt-auto text-center text-[0.8em]">9</div>
          </div>
        </div>

        {/* PAGE 10 (RIGHT): VERDICT & CASE FILE (OR GALLERY RIGHT HALF) */}
        <div className="im-page right" data-density="soft">
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            className="im-page-inner gap-3"
          >
            <CastRightPage
              characters={record.characters || []}
              selectedId={selectedCharacterId}
              progressPct={pct}
              spoilerMode={spoilerMode}
              isFinished={record.status === "finished" || pct >= 100}
              onSelect={setSelectedCharacterId}
              onUpdateCharacters={(next) => patch({ characters: next })}
            />
            <div className="mt-auto text-center text-[0.8em]">10</div>
          </div>
        </div>

        {/* PAGE 11 (LEFT): CHARACTER MOOD BOARD */}
        <div
          className={`im-page ${spreadMode ? "left" : "right"}`}
          data-density="soft"
        >
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            className="im-page-inner gap-3"
          >
            <CastMoodBoardPage
              characters={record.characters || []}
              selectedId={selectedCharacterId}
              onBack={() => {
                setSelectedCharacterId(null);
                flipTo(8);
              }}
              onUpdateCharacters={(next) => patch({ characters: next })}
            />
            <div className="mt-auto text-center text-[0.8em]">11</div>
          </div>
        </div>

        {/* PAGE 12 (RIGHT): CHARACTER OPINIONS, THEORIES & LETTERS */}
        <div className="im-page right" data-density="soft">
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            className="im-page-inner gap-3"
          >
            <CastOpinionsPage
              characters={record.characters || []}
              selectedId={selectedCharacterId}
              onBack={() => {
                setSelectedCharacterId(null);
                flipTo(8);
              }}
              onUpdateCharacters={(next) => patch({ characters: next })}
            />
            <div className="mt-auto text-center text-[0.8em]">12</div>
          </div>
        </div>

        {/* PAGE 13 (LEFT): TIME CAPSULE */}
        <div
          className={`im-page ${spreadMode ? "left" : "right"}`}
          data-density="soft"
        >
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            className="im-page-inner gap-3"
          >
            <h2 className="text-center text-[1.7em] font-semibold">
              Time Capsule
            </h2>
            <TimeCapsulePage
              capsules={record.timeCapsules || []}
              currentPage={record.progress.currentPage}
              totalPages={record.progress.totalPages}
              onUpdateCapsules={(next) => patch({ timeCapsules: next })}
            />
            <div className="mt-auto text-center text-[0.8em]">13</div>
          </div>
        </div>

        {/* PAGE 14 (RIGHT): BALANCED CLOSING LEAF */}
        <div className="im-page right" data-density="soft">
          <div className="im-page-inner items-center justify-center text-center">
            <h2 className="text-[1.7em] font-semibold">Ex Libris</h2>
            <p className="mt-2 italic">{book.title}</p>
            <div className="mt-auto text-center text-[0.8em]">14</div>
          </div>
        </div>
      </div>

      {/* First-open Spoiler Shield Prompt (change anytime via top pill) */}
      {showSpoilerPrompt && (
        <div
          onPointerDown={stopFlip}
          onMouseDown={stopFlip}
          onTouchStart={stopFlip}
          className="fixed inset-0 z-[220] flex items-center justify-center bg-[#23150b]/75 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleSaveSpoilerSetup}
            className="im-page w-full max-w-md space-y-4 rounded-xl border border-[#8b5a2b]/45 p-6 shadow-2xl"
          >
            <div>
              <p className="font-mono-note text-[11px] uppercase tracking-[0.2em] text-[#7a522c]">
                Spoiler Protection
              </p>
              <h2 className="mt-1 text-2xl font-semibold text-[#2b1d10]">
                Where are you in {book.title}?
              </h2>
              <p className="mt-1 text-sm text-[#5c462f]">
                We’ll keep ahead-of-you discussions blurred. Change this anytime.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <label>
                Current page
                <input
                  type="number"
                  min={0}
                  value={setupPage}
                  onChange={(e) => setSetupPage(e.target.value)}
                  placeholder={String(record.progress.currentPage)}
                  className="mt-1 w-full rounded border border-[#8b5a2b]/45 bg-[#f7edd2] px-3 py-1.5 outline-none"
                />
              </label>
              <label>
                Total pages
                <input
                  type="number"
                  min={1}
                  value={setupTotal}
                  onChange={(e) => setSetupTotal(e.target.value)}
                  placeholder={String(record.progress.totalPages)}
                  className="mt-1 w-full rounded border border-[#8b5a2b]/45 bg-[#f7edd2] px-3 py-1.5 outline-none"
                />
              </label>
            </div>

            <div className="space-y-2 text-sm">
              {(
                [
                  ["safe", "Safe (default)", "Blur everything ahead of your page"],
                  ["peek", "Peek", "Tap to reveal spoilers one at a time"],
                  ["all", "All", "Show all posts with no blur"],
                ] as Array<[SpoilerMode, string, string]>
              ).map(([mode, title, desc]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setSetupMode(mode)}
                  className={`flex w-full items-center justify-between rounded border px-3.5 py-2 text-left transition ${
                    setupMode === mode
                      ? "border-[#6b2d38] bg-[#6b2d38]/12 font-semibold"
                      : "border-[#8b5a2b]/30 bg-[#f6ebd0]/45"
                  }`}
                >
                  <span>{title}</span>
                  <span className="text-xs font-normal opacity-80">{desc}</span>
                </button>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              {record.hasSetProgress && (
                <button
                  type="button"
                  onClick={() => setSpoilerModalOpen(false)}
                  className="im-book-btn !bg-transparent !text-[#3b2a18]"
                >
                  Cancel
                </button>
              )}
              <button type="submit" className="im-book-btn">
                Save &amp; open book
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Subtle unlock / report notice */}
      {spoilerNotice && (
        <div
          role="status"
          className="fixed left-1/2 top-14 z-[210] -translate-x-1/2 rounded-full border border-[#a57c46] bg-[#3b2415] px-4 py-1.5 text-xs font-semibold text-[#f3e4bd] shadow-lg"
        >
          {spoilerNotice}
        </div>
      )}

      {/* Exact Bottom Nav from inkmood-page-flip.html */}
      <nav
        onPointerDown={stopFlip}
        onMouseDown={stopFlip}
        onTouchStart={stopFlip}
        className="fixed inset-x-0 bottom-[calc(12px+env(safe-area-inset-bottom,0px))] z-[180] flex justify-center gap-2.5"
      >
        <button type="button" onClick={flipPrev} className="im-book-btn">
          Previous
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          className="im-book-btn"
        >
          {isFullscreen ? "Exit full" : "Full screen"}
        </button>
        <button type="button" onClick={flipNext} className="im-book-btn">
          Next
        </button>
      </nav>
    </div>
  );
}
