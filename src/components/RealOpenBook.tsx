"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { PageFlip } from "page-flip";
import {
  ArrowBigUp,
  BookOpen,
  Clock,
  ExternalLink,
  ImagePlus,
  MessageSquare,
  Plus,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Swords,
  Trash2,
  Users,
  X,
  ZoomIn,
} from "lucide-react";
import type { Book } from "@/lib/types";
import type {
  BookBlogPost,
  BookBoardItem,
  BookClub,
  BookRecord,
  BookReview,
  BookSoundtrackItem,
  DiscussionReply,
  DiscussionThread,
  LibraryStoreData,
  ReadingShelfStatus,
  SpoilerMode,
} from "@/lib/library-store";
import { BOOK_COLOR_THEMES, getBookRecord } from "@/lib/library-store";
import { getBuyBookUrl } from "@/lib/goodreads";
import { BookCover } from "./BookCover";
import {
  CastLeftPage,
  CastMoodBoardPage,
  CastOpinionsPage,
  CastRightPage,
} from "./CastSpread";
import { TimeCapsulePage } from "./TimeCapsulePage";
import { getBookJourneyOverview } from "@/data/overviews";
import {
  JourneyStoryPage,
} from "./JourneyMapOverview";
import {
  COLLAGE_CHARACTERS,
  CollageMoodRightPage,
  CollageSketchLeftPage,
} from "./CollageSpread";

const BOOK_SIZE_STEPS = [40, 50, 75, 100] as const;
const BOOK_SIZE_KEY = "inkmood_book_size";

const stopFlip = (e: React.SyntheticEvent) => e.stopPropagation();

const TABS = [
  { page: 2, label: "Overview" },
  { page: 8, label: "Reviews" },
  { page: 9, label: "Community" },
];

const COMMUNITY_TILES = [
  { id: "talk", page: 10, label: "Talk", icon: MessageSquare },
  { id: "aesthetics", page: 16, label: "Aesthetics", icon: Sparkles },
  { id: "characters", page: 12, label: "Characters", icon: Users },
  { id: "capsule", page: 17, label: "Time Capsule", icon: Clock },
];

const TALK_TABS = [
  { page: 10, label: "Discussion" },
  { page: 11, label: "Clubs" },
];

function catalogueNumber(key: string): string {
  let h = 0;
  for (let i = 0; i < key.length; i++) {
    h = (h * 31 + key.charCodeAt(i)) >>> 0;
  }
  return `IM-${String(1000 + (h % 9000))}`;
}

function CommunitySubNav({
  activePage,
  tabs,
  onJump,
}: {
  activePage: number;
  tabs?: Array<{ page: number; label: string }>;
  onJump: (page: number) => void;
}) {
  return (
    <div
      onPointerDown={stopFlip}
      onMouseDown={stopFlip}
      onTouchStart={stopFlip}
      onWheel={stopFlip}
      className="flex flex-col gap-2 border-b border-[#8b5a2b]/25 pb-2"
    >
      <div>
        <button
          type="button"
          onClick={() => onJump(9)}
          className="text-[12px] font-semibold text-[#4a2c18] underline-offset-4 hover:text-[#6b2d38] hover:underline"
        >
          ← Back to Community
        </button>
      </div>
      {tabs && (
        <div className="flex flex-wrap gap-1.5" role="tablist">
          {tabs.map((tab) => {
            const active = activePage === tab.page;
            return (
              <button
                key={tab.label}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onJump(tab.page)}
                className={`rounded px-2.5 py-1 text-[12px] font-semibold transition ${
                  active
                    ? "bg-[#6b2d38] text-[#f8ecd2]"
                    : "border border-[#8b5a2b]/35 bg-[#f6ebd0]/60 text-[#4a2c18] hover:bg-[#f6ebd0]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const DEFAULT_SAMPLE_THREADS: DiscussionThread[] = [
  {
    id: "sample-open-1",
    title: "What drew you into the opening chapters?",
    author: "Clara",
    body: "The atmosphere feels so quiet and deliberate right from page one. I kept stopping just to notice the details.",
    upvotes: 6,
    spoiler: false,
    spoilerPct: 0,
    isSample: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    replies: [],
  },
  {
    id: "sample-open-2",
    title: "A turning point I didn’t see coming",
    author: "Julian",
    body: "Looking back after the midpoint, every small clue earlier in the book reads completely differently.",
    upvotes: 4,
    spoiler: true,
    spoilerPct: 50,
    isSample: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    replies: [],
  },
];

function getSpotifyEmbedUrl(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    if (!u.hostname.includes("spotify.com")) return null;
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null;
    const type = parts[parts.length - 2];
    const id = parts[parts.length - 1];
    if (!["track", "album", "playlist", "episode"].includes(type)) return null;
    return `https://open.spotify.com/embed/${type}/${id}`;
  } catch {
    return null;
  }
}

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
  const [songTitle, setSongTitle] = useState("");
  const [songUrl, setSongUrl] = useState("");
  const [blogTitle, setBlogTitle] = useState("");
  const [blogBody, setBlogBody] = useState("");
  const [discussionLimit, setDiscussionLimit] = useState(6);
  const [blogLimit, setBlogLimit] = useState(6);
  const [openBoardItem, setOpenBoardItem] = useState<BookBoardItem | null>(null);
  const [showDiscussionForm, setShowDiscussionForm] = useState(false);
  const [showClubForm, setShowClubForm] = useState(false);
  const [showBlogForm, setShowBlogForm] = useState(false);
  const [showBoardForm, setShowBoardForm] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [overviewSection, setOverviewSection] = useState<
    "notes" | "similar" | "buy" | null
  >("notes");
  const [magnifierOpen, setMagnifierOpen] = useState(false);
  const [zoomPct, setZoomPct] = useState<number>(() => {
    if (typeof window === "undefined") return 100;
    if (window.innerWidth < 700) return 100;
    const saved = Number(window.localStorage.getItem(BOOK_SIZE_KEY));
    return BOOK_SIZE_STEPS.includes(saved as (typeof BOOK_SIZE_STEPS)[number])
      ? saved
      : 100;
  });
  const setPersistedSize = (val: number) => {
    setZoomPct(val);
    if (val <= 100) setPan({ x: 0, y: 0 });
    try {
      window.localStorage.setItem(BOOK_SIZE_KEY, String(val));
    } catch {
      // Ignore storage errors
    }
  };
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const [lensActive, setLensActive] = useState(false);
  const [lensPos, setLensPos] = useState({ x: 0, y: 0 });
  const mapImgRef = useRef<HTMLImageElement>(null);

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
      if (e.key === "Escape") {
        if (lensActive) {
          e.preventDefault();
          setLensActive(false);
          return;
        }
        onClose();
        return;
      }
      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        setZoomPct((z) => Math.min(160, z + 10));
        return;
      }
      if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        setZoomPct((z) => {
          const next = Math.max(60, z - 10);
          if (next <= 100) setPan({ x: 0, y: 0 });
          return next;
        });
        return;
      }
      if (e.key === "0") {
        e.preventDefault();
        setZoomPct(100);
        setPan({ x: 0, y: 0 });
        return;
      }
      if (e.key === "ArrowRight") flipNext();
      if (e.key === "ArrowLeft") flipPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, lensActive]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      document.documentElement.requestFullscreen?.();
    }
  };

  const record = getBookRecord(store, book);
  const theme = record.theme;
  const journeyOverview = getBookJourneyOverview(book);
  const hpOffset = journeyOverview ? 4 : 0;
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

  const handleAddSong = (e: React.FormEvent) => {
    e.preventDefault();
    if (!songTitle.trim() || !songUrl.trim()) return;
    const item: BookSoundtrackItem = {
      id: `song-${Date.now()}`,
      title: songTitle.trim(),
      spotifyUrl: songUrl.trim(),
      upvotes: 1,
      createdAt: new Date().toISOString(),
    };
    patch({ soundtrack: [item, ...(record.soundtrack || [])] });
    setSongTitle("");
    setSongUrl("");
  };

  const handleAddBlog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blogTitle.trim() || !blogBody.trim()) return;
    const post: BookBlogPost = {
      id: `blog-${Date.now()}`,
      title: blogTitle.trim(),
      author: "You",
      body: blogBody.trim(),
      likes: 1,
      createdAt: new Date().toISOString(),
    };
    patch({ blogs: [post, ...(record.blogs || [])] });
    setBlogTitle("");
    setBlogBody("");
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
        <div className="pointer-events-auto flex min-w-0 flex-1 gap-1 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {TABS.map((t) => {
            const targetPage = t.page === 2 ? 2 : t.page + hpOffset;
            const active =
              t.page === 9
                ? currentPage >= 9 + hpOffset
                : t.page === 2
                ? currentPage >= 2 && currentPage <= 7 + hpOffset
                : currentPage === targetPage;
            return (
              <button
                key={t.page}
                type="button"
                onClick={() => flipTo(targetPage)}
                className="im-book-btn shrink-0 !px-3 !py-1 !text-[12px]"
                style={{
                  background: active ? "#6b2d38" : "#4a2c18",
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>
        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 pb-1">
          <button
            type="button"
            onClick={() => setMagnifierOpen((v) => !v)}
            className="im-book-btn inline-flex items-center gap-1 !px-2.5 !py-1 !text-[12px]"
            aria-expanded={magnifierOpen}
            aria-label="Magnifier zoom controls"
          >
            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Magnifier</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSetupMode(spoilerMode);
              setSpoilerModalOpen(true);
            }}
            className="im-book-btn !px-2.5 !py-1 !text-[12px]"
            title="Change reading page or spoiler mode"
          >
            {spoilerMode === "all"
              ? "Spoiler Shield: off"
              : "Spoiler Shield: on"}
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

      {/* Magnifier Controls: -, +, Reset, Magnifying glass */}
      {magnifierOpen && (
        <div
          onPointerDown={stopFlip}
          onMouseDown={stopFlip}
          onTouchStart={stopFlip}
          className="fixed right-3 top-12 z-[210] flex flex-wrap items-center gap-1.5 rounded border border-[#a57c46] bg-[#3b2415] px-2.5 py-1.5 text-xs text-[#f3e4bd] shadow-xl"
          role="toolbar"
          aria-label="Magnifier controls"
        >
          <button
            type="button"
            onClick={() =>
              setZoomPct((z) => {
                const next = Math.max(60, z - 10);
                if (next <= 100) setPan({ x: 0, y: 0 });
                return next;
              })
            }
            aria-label="Zoom out"
            className="im-book-btn !px-2.5 !py-0.5 !text-xs"
          >
            −
          </button>
          <span className="min-w-[40px] text-center font-mono-note text-[11px]">
            {zoomPct}%
          </span>
          <button
            type="button"
            onClick={() => setZoomPct((z) => Math.min(160, z + 10))}
            aria-label="Zoom in"
            className="im-book-btn !px-2.5 !py-0.5 !text-xs"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => {
              setZoomPct(100);
              setPan({ x: 0, y: 0 });
              setLensActive(false);
            }}
            className="im-book-btn !px-2.5 !py-0.5 !text-[11px]"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={() => setLensActive((v) => !v)}
            aria-pressed={lensActive}
            className="im-book-btn !px-2.5 !py-0.5 !text-[11px]"
            style={{
              background: lensActive ? "#6b2d38" : "#4a2c18",
            }}
          >
            Magnifying glass
          </button>
        </div>
      )}

      {/* Zoomable & Pannable Book Wrapper (real transform scale so book, text & map resize sharply!) */}
      <div
        className="relative h-full w-full overflow-hidden"
        style={{
          cursor: lensActive
            ? "none"
            : zoomPct > 100
            ? isPanning
              ? "grabbing"
              : "grab"
            : "default",
        }}
        onPointerMove={(e) => {
          if (lensActive) {
            setLensPos({ x: e.clientX, y: e.clientY });
          }
          if (isPanning && panStartRef.current) {
            e.stopPropagation();
            const dx = e.clientX - panStartRef.current.x;
            const dy = e.clientY - panStartRef.current.y;
            setPan({
              x: panStartRef.current.ox + dx,
              y: panStartRef.current.oy + dy,
            });
          }
        }}
        onPointerDownCapture={(e) => {
          if (lensActive) {
            e.stopPropagation();
            setLensPos({ x: e.clientX, y: e.clientY });
            return;
          }
          if (zoomPct > 100 && !(e.target as HTMLElement).closest("button,a,input,textarea")) {
            e.stopPropagation();
            setIsPanning(true);
            panStartRef.current = {
              x: e.clientX,
              y: e.clientY,
              ox: pan.x,
              oy: pan.y,
            };
          }
        }}
        onPointerUp={() => {
          setIsPanning(false);
          panStartRef.current = null;
        }}
        onPointerCancel={() => {
          setIsPanning(false);
          panStartRef.current = null;
        }}
      >
        {/* Full-spread uncropped Harry Potter Overview Map (Spread 1, p. 3-4) */}
        {journeyOverview && (currentPage === 2 || currentPage === 3) && (
          <div
            onPointerDown={(e) => {
              if (!lensActive && zoomPct <= 100) e.stopPropagation();
            }}
            onTouchStart={(e) => {
              if (!lensActive && zoomPct <= 100) e.stopPropagation();
            }}
            onWheel={stopFlip}
            className="pointer-events-auto fixed inset-x-0 bottom-[58px] top-[52px] z-[170] flex items-center justify-center overflow-auto bg-[#f6ecd2] px-2 py-2"
            style={{
              touchAction: "pan-x pan-y pinch-zoom",
            }}
          >
            <div
              className="flex h-full w-full items-center justify-center"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoomPct / 100})`,
                transformOrigin: "center center",
              }}
            >
              <img
                ref={mapImgRef}
                src="/maps/hp-overview-map.png"
                alt="Illustrated map of Hogwarts Castle, The Great Library, Stone Bridge, Boathouse, Hagrid's Hut, The Owlery, and the side panel describing Harry Potter, Hermione Granger, and Ron Weasley"
                draggable={false}
                className="max-h-full max-w-full object-contain select-none"
              />
            </div>

            {/* Screen-reader text version of the right-hand side panel */}
            <div className="sr-only">
              <h2>Harry Potter and the Philosopher&apos;s Stone</h2>
              <h3>The story</h3>
              <p>
                An overlooked boy learns he is a wizard and leaves for a school of magic, where he finds friends, lessons, and a mystery hidden inside the castle.
              </p>
              <h3>Platform 9 3/4</h3>
              <p>
                At King&apos;s Cross station in London, a hidden platform is where the school train waits.
              </p>
              <h3>Hogwarts</h3>
              <p>
                A castle school with four houses: Gryffindor, Hufflepuff, Ravenclaw and Slytherin.
              </p>
              <h3>The three friends</h3>
              <ul>
                <li>Harry Potter: Raised by his aunt and uncle. Brave, curious, loyal.</li>
                <li>Hermione Granger: Born to non-magical parents. Clever, hard-working, loves books.</li>
                <li>Ron Weasley: From a big wizarding family. Funny, loyal, good at chess.</li>
              </ul>
            </div>
          </div>
        )}

        {/* Exact StPageFlip Stage from inkmood-page-flip.html */}
        <div
          ref={stageRef}
          className="h-full w-full origin-center transition-transform duration-150"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoomPct / 100})`,
          }}
        >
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
                { page: 8, label: "Reviews" },
                { page: 9, label: "Community" },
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

        {/* OVERVIEW SPREAD 1 (LEFT): COVER, TITLE, AUTHOR, STATUS */}
        <div
          className={`im-page im-map-bg ${spreadMode ? "left" : "right"}`}
          data-density="soft"
        >
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            onWheel={stopFlip}
            className="im-page-inner items-center justify-center gap-3.5 text-center"
          >
            <div className="flex items-center gap-2 text-[#6b2d38]">
              <Swords className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="cat-condensed text-[11px] font-bold uppercase tracking-[0.22em]">
                {journeyOverview ? "Reader's Journey" : "Mail-Order Catalogue"}
              </span>
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            </div>

            <div className="border-4 border-double border-[#4a2c18] bg-[#f4e6c2]/75 p-2.5 shadow-[inset_0_0_0_1px_rgba(139,90,43,0.45),0_16px_30px_-14px_rgba(40,20,5,0.5)]">
              <BookCover
                title={book.title}
                author={book.author}
                src={book.cover_url}
                className="aspect-[2/3] h-auto w-[170px] rounded-none border border-[#8b5a2b]/50 sm:w-[210px]"
              />
            </div>

            <div className="max-w-xs border-y border-[#4a2c18]/45 py-2">
              <p className="font-mono-note text-[10px] uppercase tracking-[0.2em] text-[#7a1f1f]">
                Cat. No. {catalogueNumber(book.open_library_key)}
              </p>
              <h2 className="cat-condensed mt-0.5 text-[1.4em] font-bold uppercase leading-tight tracking-[0.04em] text-[#2b1d10]">
                {book.title}
              </h2>
              <p className="mt-0.5 text-[14px] italic text-[#5c462f]">
                {book.author}
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-1.5">
              {(
                [
                  ["want_to_read", "Want to Read"],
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
                    className={`border-2 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.1em] transition ${
                      active
                        ? "border-[#7a1f1f] bg-[#7a1f1f]/12 text-[#7a1f1f]"
                        : "border-[#4a2c18]/45 bg-transparent text-[#4a2c18] hover:border-[#4a2c18]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <div className="mt-auto text-center text-[0.8em]">3</div>
          </div>
        </div>

        {/* OVERVIEW SPREAD 1 (RIGHT): STORY OVERVIEW (OPEN LIBRARY, NO SPOILERS) */}
        <div className="im-page im-map-bg right" data-density="soft">
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            onWheel={stopFlip}
            className="im-page-inner gap-3.5"
          >
            <div className="flex items-center justify-between border-b-2 border-[#4a2c18] pb-1.5">
              <h2 className="cat-condensed text-[1.25em] font-bold uppercase tracking-[0.08em] text-[#2b1d10]">
                Story Overview
              </h2>
              <span className="font-mono-note text-[9px] uppercase tracking-[0.14em] text-[#7a1f1f]">
                Spoiler-Free
              </span>
            </div>

            <table className="w-full border-collapse text-[13px]">
              <tbody>
                <tr className="border-b border-[#4a2c18]/30">
                  <th className="py-1.5 text-left font-normal uppercase tracking-[0.12em] text-[#6e5232]">
                    First published
                  </th>
                  <td className="py-1.5 text-right font-semibold text-[#2b1d10]">
                    {book.first_publish_year || "Classic edition"}
                  </td>
                </tr>
                <tr className="border-b border-[#4a2c18]/30">
                  <th className="py-1.5 text-left font-normal uppercase tracking-[0.12em] text-[#6e5232]">
                    Pages
                  </th>
                  <td className="py-1.5 text-right font-semibold text-[#2b1d10]">
                    {record.progress.totalPages || book.total_pages || "—"}
                  </td>
                </tr>
                <tr className="border-b border-[#4a2c18]/30">
                  <th className="py-1.5 text-left font-normal uppercase tracking-[0.12em] text-[#6e5232]">
                    Genre
                  </th>
                  <td className="py-1.5 text-right font-semibold text-[#2b1d10]">
                    {book.metadata?.genre || "Fiction"}
                  </td>
                </tr>
              </tbody>
            </table>

            {journeyOverview ? (
              <JourneyStoryPage
                stops={journeyOverview.storyStops}
                moodItems={journeyOverview.moodItems}
              />
            ) : (
              <>
                <div className="rounded border border-[#4a2c18]/35 bg-[#f7ecd0]/75 p-3 text-[13.5px] leading-relaxed text-[#3b2a18]">
                  <p className={descExpanded ? "" : "line-clamp-6"}>
                    {book.metadata?.description ||
                      "No synopsis is listed for this edition yet."}
                  </p>
                  {book.metadata?.description && book.metadata.description.length > 220 && (
                    <button
                      type="button"
                      onClick={() => setDescExpanded((v) => !v)}
                      className="mt-1 text-[11px] font-semibold text-[#7a1f1f] underline underline-offset-2"
                    >
                      {descExpanded ? "Read less" : "Read more"}
                    </button>
                  )}
                  <p className="mt-2 border-t border-[#8b5a2b]/25 pt-1.5 font-mono-note text-[9.5px] uppercase tracking-[0.12em] text-[#6e5232]">
                    Source: Open Library · Overview coming soon
                  </p>
                </div>

                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  {(
                    [
                      ["loved", "Loved"],
                      ["liked", "Liked"],
                      ["not_for_me", "Not for me"],
                    ] as const
                  ).map(([val, label]) => {
                    const active = record.sentiment === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => patch({ sentiment: active ? null : val })}
                        className={`rounded-sm border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                          active
                            ? "border-[#4a2c18] bg-[#4a2c18] text-[#f5e7c8]"
                            : "border-[#8b5a2b]/40 bg-[#f6ebd0]/50 text-[#4a2c18] hover:bg-[#f6ebd0]"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            <div className="mt-auto text-center text-[0.8em]">4</div>
          </div>
        </div>

        {/* OVERVIEW CHARACTER SPREADS: Harry, Hermione & Ron scrapbook collages for HP; generic otherwise */}
        {journeyOverview ? (
          COLLAGE_CHARACTERS.flatMap((cfg, idx) => [
            <div
              key={`${cfg.id}-left`}
              className={`im-page im-map-bg ${spreadMode ? "left" : "right"}`}
              data-density="soft"
            >
              <div
                onPointerDown={stopFlip}
                onMouseDown={stopFlip}
                onTouchStart={stopFlip}
                onWheel={stopFlip}
                className="im-page-inner gap-2"
              >
                <CollageSketchLeftPage
                  config={cfg}
                  uploadedSrc={(record.journeyImages || {})[cfg.id]}
                  onUpload={(dataUrl) =>
                    patch({
                      journeyImages: {
                        ...(record.journeyImages || {}),
                        [cfg.id]: dataUrl,
                      },
                    })
                  }
                  onOpenCharactersTab={() => flipTo(16)}
                  musicUrl={record.journeyMusicUrl || ""}
                  onSaveMusicUrl={(url) => patch({ journeyMusicUrl: url })}
                  spoilerHidden={false}
                  pageNum={5 + idx * 2}
                />
              </div>
            </div>,
            <div
              key={`${cfg.id}-right`}
              className="im-page im-map-bg right"
              data-density="soft"
            >
              <div
                onPointerDown={stopFlip}
                onMouseDown={stopFlip}
                onTouchStart={stopFlip}
                onWheel={stopFlip}
                className="im-page-inner gap-2"
              >
                <CollageMoodRightPage
                  config={cfg}
                  spoilerHidden={false}
                  pageNum={6 + idx * 2}
                />
              </div>
            </div>,
          ])
        ) : (
          [0, 1].map((slotIdx) => {
            const ch = (record.characters || [])[slotIdx];
            const hidden = ch && isAheadSpoiler(ch.spoilerPct > 0, ch.spoilerPct);
            return (
              <div
                key={`meet-char-${slotIdx}`}
                className={`im-page im-map-bg ${slotIdx === 0 ? (spreadMode ? "left" : "right") : "right"}`}
                data-density="soft"
              >
                <div
                  onPointerDown={stopFlip}
                  onMouseDown={stopFlip}
                  onTouchStart={stopFlip}
                  onWheel={stopFlip}
                  className="im-page-inner gap-3"
                >
                  <div className="flex items-center justify-between border-b-2 border-[#4a2c18] pb-1">
                    <h2 className="cat-condensed text-[1.15em] font-bold uppercase tracking-[0.08em] text-[#2b1d10]">
                      Meet the Characters
                    </h2>
                    <button
                      type="button"
                      onClick={() => flipTo(12)}
                      className="text-[11px] font-semibold text-[#7a1f1f] underline"
                    >
                      Add character
                    </button>
                  </div>

                  {!ch ? (
                    <div className="my-auto flex flex-col items-center justify-center rounded border border-dashed border-[#4a2c18]/40 bg-[#f7ecd0]/60 p-6 text-center">
                      <Users className="h-7 w-7 text-[#6b2d38]/75" aria-hidden="true" />
                      <p className="mt-2 font-serif-display text-base font-semibold text-[#2b1d10]">
                        No character entry here yet
                      </p>
                      <p className="mt-1 text-[12px] italic text-[#5c462f]">
                        Characters you add in Community appear here automatically.
                      </p>
                      <button
                        type="button"
                        onClick={() => flipTo(12)}
                        className="im-book-btn mt-3 !px-3 !py-1 !text-[12px]"
                      >
                        Add character
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-1 flex-col items-center gap-2.5 text-center">
                      <div className="flex h-28 w-24 items-center justify-center overflow-hidden rounded-t-full border-4 border-double border-[#4a2c18] bg-[#e5d2a7] shadow-inner">
                        {ch.images?.[0]?.src && !hidden ? (
                          <img
                            src={ch.images[0].src}
                            alt={ch.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="font-serif-display text-2xl font-semibold text-[#4a2c18]/80">
                            {hidden
                              ? "?"
                              : ch.name
                                  .split(/\s+/)
                                  .map((w) => w[0])
                                  .slice(0, 2)
                                  .join("")}
                          </span>
                        )}
                      </div>

                      <div>
                        <p className="cat-condensed text-[1.25em] font-bold uppercase tracking-[0.04em] text-[#2b1d10]">
                          {hidden ? "Spoiler Character" : ch.name}{" "}
                          {ch.isSample && (
                            <span className="font-serif-display text-[11px] font-normal italic lowercase text-[#6e5232]">
                              (sample)
                            </span>
                          )}
                        </p>
                        <p className={`mt-0.5 text-[12.5px] italic text-[#5c462f] ${hidden ? "blur-xs select-none" : ""}`}>
                          {ch.roleNote}
                        </p>
                      </div>

                      <div className="flex flex-wrap justify-center gap-1.5">
                        {(ch.traits || []).slice(0, 3).map((tr) => (
                          <span
                            key={tr}
                            className="rounded-sm border border-[#4a2c18]/40 bg-[#f7ecd0]/80 px-2 py-0.5 text-[11px] font-medium text-[#3b2a18]"
                          >
                            {tr}
                          </span>
                        ))}
                      </div>

                      <div className="w-full rounded border border-[#4a2c18]/30 bg-[#f7ecd0]/70 p-2.5">
                        <div className="mb-1.5 flex justify-center gap-1.5">
                          {["#5d1f22", "#1e3d2d", "#7b5a1e", "#2b1d10"].map((sw) => (
                            <span
                              key={sw}
                              aria-hidden="true"
                              className="h-4 w-6 rounded-[1px] border border-[#4a2c18]/30"
                              style={{ backgroundColor: sw }}
                            />
                          ))}
                        </div>
                        {ch.quotes?.[0] && (
                          <p className={`text-[12px] italic text-[#3b2a18] ${hidden ? "blur-xs select-none" : ""}`}>
                            “{ch.quotes[0]}”
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="mt-auto text-center text-[0.8em]">
                    {slotIdx === 0 ? 5 : 6}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {/* OVERVIEW SPREAD 3 (LEFT): MY NOTES & QUOTES */}
        <div
          className={`im-page im-map-bg ${spreadMode ? "left" : "right"}`}
          data-density="soft"
        >
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            onWheel={stopFlip}
            className="im-page-inner gap-3"
          >
            <div className="flex items-center justify-between border-b-2 border-[#4a2c18] pb-1.5">
              <h2 className="cat-condensed text-[1.2em] font-bold uppercase tracking-[0.08em] text-[#2b1d10]">
                My Notes &amp; Quotes
              </h2>
              <Shield className="h-3.5 w-3.5 text-[#6b2d38]" aria-hidden="true" />
            </div>
            <p className="text-[12px] italic text-[#5c462f]">
              Private margins saved only in your browser.
            </p>
            <textarea
              value={record.notes}
              onChange={(e) => patch({ notes: e.target.value })}
              rows={9}
              placeholder="Write down favorite passages, quiet impressions, or questions as you read..."
              className="w-full flex-1 rounded border border-[#8b5a2b]/45 bg-[#f8edd1]/85 p-3 text-[13.5px] leading-relaxed outline-none"
            />
            <div className="mt-auto text-center text-[0.8em]">7</div>
          </div>
        </div>

        {/* OVERVIEW SPREAD 3 (RIGHT): SIMILAR BOOKS & WHERE TO BUY */}
        <div className="im-page im-map-bg right" data-density="soft">
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            onWheel={stopFlip}
            className="im-page-inner gap-4"
          >
            <div className="border-b-2 border-[#4a2c18] pb-1.5">
              <h2 className="cat-condensed text-[1.2em] font-bold uppercase tracking-[0.08em] text-[#2b1d10]">
                Similar Books
              </h2>
            </div>
            <div className="rounded border border-[#4a2c18]/35 bg-[#f7ecd0]/75 p-3 text-[13px]">
              {store.books
                .filter((b) => b.open_library_key !== book.open_library_key)
                .slice(0, 4)
                .map((sim) => (
                  <p
                    key={sim.open_library_key}
                    className="border-b border-[#8b5a2b]/20 py-1.5 last:border-b-0"
                  >
                    <strong className="text-[#2b1d10]">{sim.title}</strong>{" "}
                    <span className="italic text-[#5c462f]">by {sim.author}</span>
                    {sim.author === book.author ? " · More by this author" : ""}
                  </p>
                ))}
            </div>

            <div className="border-b-2 border-[#4a2c18] pb-1.5">
              <h2 className="cat-condensed text-[1.2em] font-bold uppercase tracking-[0.08em] text-[#2b1d10]">
                Where to Buy
              </h2>
            </div>
            <div className="rounded border border-[#4a2c18]/35 bg-[#f7ecd0]/75 p-3 text-[13px]">
              <a
                href={buyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-[#7a1f1f] underline"
              >
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                Buy a copy online
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
              <p className="mt-1.5 text-[11.5px] italic opacity-75">
                Affiliate disclosure: Inkmood may earn a small commission from qualifying book purchases at no extra cost to you.
              </p>
            </div>
            <div className="mt-auto text-center text-[0.8em]">8</div>
          </div>
        </div>

        {/* PAGE 9 (LEFT): REVIEWS */}
        <div
          className={`im-page ${spreadMode ? "left" : "right"}`}
          data-density="soft"
        >
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            onWheel={stopFlip}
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

        {/* PAGE 6 (RIGHT): COMMUNITY INDEX — 2x2 LARGE TILES (NO BLOGS/SOUNDTRACK) */}
        <div className="im-page right" data-density="soft">
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            onWheel={stopFlip}
            className="im-page-inner gap-5"
          >
            <div className="pt-2 text-center">
              <h2 className="text-[1.85em] font-semibold">Community</h2>
              <p className="mt-1 text-[14px] italic opacity-80">
                Talk about {book.title} at your own pace.
              </p>
            </div>
            <div className="my-auto grid grid-cols-2 gap-3.5">
              {COMMUNITY_TILES.map((tile) => {
                const Icon = tile.icon;
                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => flipTo(tile.page)}
                    className="flex min-h-[128px] flex-col items-center justify-center gap-2.5 rounded-md border border-[#8b5a2b]/45 bg-[#f6ebd0]/65 p-4 text-center text-[#3b2a18] shadow-xs transition hover:border-[#6b2d38] hover:bg-[#f8edd1]"
                  >
                    <Icon className="h-7 w-7 text-[#6b2d38]" aria-hidden="true" />
                    <span className="text-[1.05em] font-semibold">
                      {tile.label}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-auto text-center text-[0.8em]">6</div>
          </div>
        </div>

        {/* PAGE 7 (LEFT): DISCUSSION (ONE-COLUMN FEED, COLLAPSIBLE FORM, SAMPLE FALLBACK) */}
        <div
          className={`im-page ${spreadMode ? "left" : "right"}`}
          data-density="soft"
        >
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            onWheel={stopFlip}
            className="im-page-inner gap-3"
          >
            <CommunitySubNav activePage={6} tabs={TALK_TABS} onJump={flipTo} />
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[1.45em] font-semibold">Discussion</h2>
              <button
                type="button"
                onClick={() => setShowDiscussionForm((v) => !v)}
                className="im-book-btn !px-3 !py-1 !text-[12px]"
              >
                {showDiscussionForm ? "Cancel" : "Start a discussion"}
              </button>
            </div>
            {showDiscussionForm && (
              <form
                onSubmit={(e) => {
                  handleAddThread(e);
                  setShowDiscussionForm(false);
                }}
                className="space-y-1.5 rounded border border-[#8b5a2b]/35 bg-[#f6ebd0]/65 p-2.5 text-[13px]"
              >
                <input
                  value={threadTitle}
                  onChange={(e) => setThreadTitle(e.target.value)}
                  placeholder="Thread title..."
                  className="w-full rounded border border-[#8b5a2b]/40 bg-[#f8edd1] px-2.5 py-1 outline-none"
                />
                <textarea
                  value={threadBody}
                  onChange={(e) => setThreadBody(e.target.value)}
                  rows={2}
                  placeholder="Write a thread..."
                  className="w-full rounded border border-[#8b5a2b]/40 bg-[#f8edd1] px-2.5 py-1 outline-none"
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
            )}

            <div className="space-y-3 text-[14px]">
              {(record.threads.length > 0
                ? record.threads
                : DEFAULT_SAMPLE_THREADS
              )
                .slice(0, discussionLimit)
                .map((t) => {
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
            {record.threads.length > discussionLimit && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setDiscussionLimit((n) => n + 6)}
                  className="im-book-btn !px-4 !py-1 !text-[12px]"
                >
                  Show more ({record.threads.length - discussionLimit} left)
                </button>
              </div>
            )}
            <div className="mt-auto text-center text-[0.8em]">6</div>
          </div>
        </div>

        {/* PAGE 8 (RIGHT): CLUBS */}
        <div className="im-page right" data-density="soft">
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            onWheel={stopFlip}
            className="im-page-inner gap-3"
          >
            <CommunitySubNav activePage={7} tabs={TALK_TABS} onJump={flipTo} />
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[1.45em] font-semibold">Clubs</h2>
              <button
                type="button"
                onClick={() => setShowClubForm((v) => !v)}
                className="im-book-btn !px-3 !py-1 !text-[12px]"
              >
                {showClubForm ? "Cancel" : "Create a club"}
              </button>
            </div>
            {showClubForm && (
              <form
                onSubmit={(e) => {
                  handleAddClub(e);
                  setShowClubForm(false);
                }}
                className="space-y-1.5 rounded border border-[#8b5a2b]/35 bg-[#f6ebd0]/65 p-2.5 text-[13px]"
              >
                <input
                  value={clubName}
                  onChange={(e) => setClubName(e.target.value)}
                  placeholder="Club name"
                  className="w-full rounded border border-[#8b5a2b]/40 bg-[#f8edd1] px-2.5 py-1 outline-none"
                />
                <input
                  value={clubDesc}
                  onChange={(e) => setClubDesc(e.target.value)}
                  placeholder="Description"
                  className="w-full rounded border border-[#8b5a2b]/40 bg-[#f8edd1] px-2.5 py-1 outline-none"
                />
                <input
                  value={clubSchedule}
                  onChange={(e) => setClubSchedule(e.target.value)}
                  placeholder="Reading schedule"
                  className="w-full rounded border border-[#8b5a2b]/40 bg-[#f8edd1] px-2.5 py-1 outline-none"
                />
                <button type="submit" className="im-book-btn !px-3 !py-1 !text-[12px]">
                  Create club
                </button>
              </form>
            )}
            <div className="space-y-2 text-[14px]">
              {record.clubs.length === 0 ? (
                <p className="py-4 text-center text-[13px] italic opacity-75">
                  Be the first to share a thought.
                </p>
              ) : (
                record.clubs.map((c) => (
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
                ))
              )}
            </div>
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
                flipTo(12);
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
                flipTo(12);
              }}
              onUpdateCharacters={(next) => patch({ characters: next })}
            />
            <div className="mt-auto text-center text-[0.8em]">12</div>
          </div>
        </div>

        {/* PAGE 13 (LEFT): AESTHETICS (MOOD BOARDS GRID, TAP TO OPEN) */}
        <div
          className={`im-page ${spreadMode ? "left" : "right"}`}
          data-density="soft"
        >
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            onWheel={stopFlip}
            className="im-page-inner gap-3"
          >
            <CommunitySubNav activePage={12} onJump={flipTo} />
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[1.45em] font-semibold">Aesthetics</h2>
              <button
                type="button"
                onClick={() => setShowBoardForm((v) => !v)}
                className="im-book-btn !px-3 !py-1 !text-[12px]"
              >
                {showBoardForm ? "Cancel" : "Add to board"}
              </button>
            </div>
            {showBoardForm && (
              <div className="space-y-2 rounded border border-[#8b5a2b]/35 bg-[#f6ebd0]/65 p-2.5">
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
                <form
                  onSubmit={(e) => {
                    handleAddQuote(e);
                    setShowBoardForm(false);
                  }}
                  className="flex gap-1.5 text-[13px]"
                >
                  <input
                    value={boardQuote}
                    onChange={(e) => setBoardQuote(e.target.value)}
                    placeholder="Add quote..."
                    className="flex-1 rounded border border-[#8b5a2b]/40 bg-[#f8edd1] px-2.5 py-1 outline-none"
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
              </div>
            )}
            {record.boardItems.length === 0 && (
              <p className="py-4 text-center text-[13px] italic opacity-75">
                Be the first to share a thought.
              </p>
            )}
            <div className="grid grid-cols-2 gap-2.5 text-[13px]">
              {record.boardItems.map((it) => (
                <div
                  key={it.id}
                  className="overflow-hidden rounded-md border border-[#8b5a2b]/35 bg-[#f6ebd0]/70 shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => setOpenBoardItem(it)}
                    className="block w-full p-2 text-left transition hover:bg-[#f6ebd0]"
                    aria-label={`Open mood board: ${it.label || "Quote"}`}
                  >
                    {it.type === "image" ? (
                      <img
                        src={it.content}
                        alt={it.label || "Board"}
                        className="h-24 w-full rounded object-cover"
                      />
                    ) : (
                      <div className="flex h-24 items-center justify-center rounded border border-[#8b5a2b]/20 bg-[#efe0b9]/65 p-2 text-center">
                        <p className="line-clamp-3 italic">“{it.content}”</p>
                      </div>
                    )}
                    <p className="mt-1 truncate text-[10px] uppercase tracking-wider text-[#6e5232]">
                      {it.label || "Tap to open"}
                    </p>
                  </button>
                  <div className="border-t border-[#8b5a2b]/20 px-2 py-1">
                    <button
                      type="button"
                      onClick={() =>
                        patch({
                          boardItems: record.boardItems.filter(
                            (x) => x.id !== it.id
                          ),
                        })
                      }
                      className="inline-flex items-center gap-1 text-[11px] opacity-70 hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" /> Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {openBoardItem && (
              <div className="rounded-md border border-[#6b2d38]/45 bg-[#f8edd1] p-3 shadow-md">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6b2d38]">
                    {openBoardItem.label || "Mood Board"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpenBoardItem(null)}
                    aria-label="Close mood board view"
                    className="rounded p-0.5 text-[#4a2c18] hover:bg-[#8b5a2b]/15"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                {openBoardItem.type === "image" ? (
                  <img
                    src={openBoardItem.content}
                    alt={openBoardItem.label || "Expanded mood board"}
                    className="max-h-56 w-full rounded object-contain"
                  />
                ) : (
                  <p className="py-2 text-center text-[15px] italic leading-relaxed text-[#2b1d10]">
                    “{openBoardItem.content}”
                  </p>
                )}
              </div>
            )}
            <div className="mt-auto text-center text-[0.8em]">13</div>
          </div>
        </div>

        {/* PAGE 14 (RIGHT): TIME CAPSULE */}
        <div className="im-page right" data-density="soft">
          <div
            onPointerDown={stopFlip}
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            onWheel={stopFlip}
            className="im-page-inner gap-3"
          >
            <CommunitySubNav activePage={13} onJump={flipTo} />
            <h2 className="text-[1.45em] font-semibold">Time Capsule</h2>
            <TimeCapsulePage
              capsules={record.timeCapsules || []}
              currentPage={record.progress.currentPage}
              totalPages={record.progress.totalPages}
              onUpdateCapsules={(next) => patch({ timeCapsules: next })}
            />
            <div className="mt-auto text-center text-[0.8em]">14</div>
          </div>
        </div>
      </div>
      </div>

      {/* Round Magnifying Glass Lens (follows mouse/finger, >= 2.2x zoom, Escape closes) */}
      {lensActive && (() => {
        const lensSize = 200;
        const mag = 2.4;
        const imgEl = mapImgRef.current;
        const imgRect = imgEl?.getBoundingClientRect();
        const overMap = Boolean(
          journeyOverview &&
            (currentPage === 2 || currentPage === 3) &&
            imgRect &&
            imgRect.width > 0
        );
        const bgStyle: React.CSSProperties =
          overMap && imgRect
            ? {
                backgroundImage: "url(/maps/hp-overview-map.png)",
                backgroundRepeat: "no-repeat",
                backgroundSize: `${imgRect.width * mag}px ${imgRect.height * mag}px`,
                backgroundPosition: `${-(lensPos.x - imgRect.left) * mag + lensSize / 2}px ${-(lensPos.y - imgRect.top) * mag + lensSize / 2}px`,
                backgroundColor: "#f6ecd2",
              }
            : {
                background: "rgba(246, 236, 210, 0.28)",
                backdropFilter: "contrast(1.06) brightness(1.04)",
              };
        return (
          <div
            aria-label="Magnifying glass lens (press Escape to close)"
            style={{
              position: "fixed",
              left: `${lensPos.x - lensSize / 2}px`,
              top: `${lensPos.y - lensSize / 2}px`,
              width: `${lensSize}px`,
              height: `${lensSize}px`,
              borderRadius: "9999px",
              pointerEvents: "none",
              zIndex: 220,
              border: "4px solid #8e6930",
              boxShadow:
                "0 14px 36px rgba(0,0,0,0.55), inset 0 0 18px rgba(42,22,8,0.28)",
              ...bgStyle,
            }}
          >
            {!overMap && (
              <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded bg-[#3b2415]/90 px-2 py-0.5 font-mono-note text-[10px] text-[#f3e4bd]">
                {Math.round(zoomPct * mag)}%
              </span>
            )}
          </div>
        );
      })()}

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

      {/* Bottom Nav + Book Size Slider (40%, 50%, 75%, Full screen) */}
      <nav
        onPointerDown={stopFlip}
        onMouseDown={stopFlip}
        onTouchStart={stopFlip}
        className="fixed inset-x-0 bottom-[calc(10px+env(safe-area-inset-bottom,0px))] z-[180] flex flex-wrap items-center justify-center gap-2 px-2"
      >
        <button type="button" onClick={flipPrev} className="im-book-btn !px-3 !py-1.5 !text-[13px]">
          Previous
        </button>
        <button type="button" onClick={flipNext} className="im-book-btn !px-3 !py-1.5 !text-[13px]">
          Next
        </button>
        <div
          role="group"
          aria-label="Book size"
          className="inline-flex items-center gap-1 rounded border border-[#a57c46] bg-[#3b2415] px-2 py-1 text-[11px] text-[#f3e4bd]"
        >
          {BOOK_SIZE_STEPS.map((step) => {
            const active = zoomPct === step;
            return (
              <button
                key={step}
                type="button"
                onClick={() => setPersistedSize(step)}
                aria-pressed={active}
                className={`rounded px-1.5 py-0.5 font-mono-note text-[10.5px] transition ${
                  active
                    ? "bg-[#6b2d38] font-bold text-[#f8ecd2]"
                    : "hover:bg-[#5b3820]"
                }`}
              >
                {step === 100 ? "Full" : `${step}%`}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
