"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowBigUp,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Flag,
  Globe,
  ImagePlus,
  Lock,
  MessageSquare,
  Palette,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { BookCover } from "@/components/BookCover";
import { ReportModal } from "@/components/ReportModal";
import { getBuyBookUrl } from "@/lib/goodreads";
import { getMoreByAuthor, getSimilarBooks } from "@/lib/recommendations";
import {
  BOOK_COLOR_THEMES,
  getBookRecord,
  loadLibraryStore,
  saveLibraryStore,
  type BookBoardItem,
  type BookClub,
  type BookRecord,
  type BookReview,
  type DiscussionReply,
  type DiscussionThread,
  type LibraryStoreData,
  type ReadingShelfStatus,
} from "@/lib/library-store";

type ChapterId =
  | "contents"
  | "overview"
  | "community"
  | "reviews"
  | "discussions"
  | "moodboards"
  | "quotes"
  | "aesthetic";

const CHAPTERS: Array<{
  id: ChapterId;
  roman: string;
  label: string;
  subtitle: string;
}> = [
  { id: "contents", roman: "·", label: "Contents", subtitle: "Chapter index" },
  { id: "overview", roman: "I", label: "Overview", subtitle: "Details, status, rating & author" },
  { id: "community", roman: "II", label: "Community", subtitle: "Members, reading groups & chat" },
  { id: "reviews", roman: "III", label: "Reviews", subtitle: "Star ratings, reviews & spoilers" },
  { id: "discussions", roman: "IV", label: "Discussions", subtitle: "Threads, nested replies & upvotes" },
  { id: "moodboards", roman: "V", label: "Mood Boards", subtitle: "Masonry grid, upload & save" },
  { id: "quotes", roman: "VI", label: "Quotes & Notes", subtitle: "Private cards unless shared" },
  { id: "aesthetic", roman: "VII", label: "Aesthetic", subtitle: "Customize this book’s world" },
];

const HEADING_FONT_CSS: Record<string, string> = {
  fraunces: "var(--font-fraunces), Georgia, serif",
  cormorant: "var(--font-cormorant), Georgia, serif",
  playfair: "var(--font-playfair), Georgia, serif",
  lora: "var(--font-lora), Georgia, serif",
};

const SAMPLE_MEMBERS = [
  { name: "Mira Solis", note: "Reading · p. 168" },
  { name: "Clara Moss", note: "Finished · Loved it" },
  { name: "Julian Vance", note: "Finished · 5 stars" },
  { name: "Elena Hart", note: "Want to read" },
];

export default function BookWorldPage() {
  const params = useParams<{ key: string }>();
  const key = params.key;
  const fileRef = useRef<HTMLInputElement>(null);

  const [store, setStore] = useState<LibraryStoreData | null>(null);
  const [chapter, setChapter] = useState<ChapterId>("contents");
  const [savedNotice, setSavedNotice] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [reportTarget, setReportTarget] = useState<{
    type: "board" | "comment" | "user";
    id: string;
    label: string;
  } | null>(null);

  // Forms
  const [chatText, setChatText] = useState("");
  const [clubName, setClubName] = useState("");
  const [clubDesc, setClubDesc] = useState("");
  const [clubSchedule, setClubSchedule] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewBody, setReviewBody] = useState("");
  const [reviewSpoiler, setReviewSpoiler] = useState(false);
  const [threadTitle, setThreadTitle] = useState("");
  const [threadBody, setThreadBody] = useState("");
  const [threadSpoiler, setThreadSpoiler] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [boardQuote, setBoardQuote] = useState("");
  const [boardRightsConfirmed, setBoardRightsConfirmed] = useState(false);
  const [noteInput, setNoteInput] = useState("");
  const [noteType, setNoteType] = useState<"quote" | "note">("quote");

  useEffect(() => {
    setStore(loadLibraryStore());
  }, []);

  if (!store) {
    return (
      <div className="py-20 text-center text-sm text-[var(--ink-muted)]">
        Opening book…
      </div>
    );
  }

  const book = store.books.find((b) => b.open_library_key === key) ?? null;

  if (!book) {
    return (
      <div className="mx-auto max-w-xl py-20 text-center">
        <p className="font-serif-display text-2xl font-semibold">
          Book not found
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex rounded-full bg-[var(--burgundy)] px-5 py-2.5 text-xs font-semibold text-[#FAF7F1]"
        >
          Back to Library
        </Link>
      </div>
    );
  }

  const record: BookRecord = getBookRecord(store, book);
  const theme = record.theme;
  const headingFont =
    HEADING_FONT_CSS[record.headingFont || "fraunces"] ||
    HEADING_FONT_CSS.fraunces;

  const updateRecord = (patch: Partial<BookRecord>) => {
    const next: LibraryStoreData = {
      ...store,
      records: {
        ...store.records,
        [book.open_library_key]: {
          ...record,
          ...patch,
        },
      },
    };
    setStore(next);
    saveLibraryStore(next);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1600);
  };

  const buyUrl =
    book.metadata?.buy_url ||
    getBuyBookUrl({
      title: book.title,
      author: book.author,
      isbn: book.metadata?.isbn,
    });

  const readTitles = new Set(
    store.books
      .filter((b) => getBookRecord(store, b).status === "finished")
      .map((b) => b.title.toLowerCase())
  );
  readTitles.add(book.title.toLowerCase());
  const moreByAuthor = getMoreByAuthor(book, readTitles);
  const similarBooks = getSimilarBooks(book);

  const currentIdx = CHAPTERS.findIndex((c) => c.id === chapter);
  const prevChapter = currentIdx > 0 ? CHAPTERS[currentIdx - 1] : null;
  const nextChapter =
    currentIdx < CHAPTERS.length - 1 ? CHAPTERS[currentIdx + 1] : null;

  const paperClass =
    record.paper === "dots"
      ? "canvas-pattern-dots"
      : record.paper === "grid"
      ? "canvas-pattern-grid"
      : record.paper === "grain"
      ? "canvas-pattern-paper"
      : "";

  const decorationGlyph =
    record.decoration === "botanical"
      ? "🌿"
      : record.decoration === "stars"
      ? "✦"
      : record.decoration === "flourish"
      ? "❦"
      : "";

  // Handlers
  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    updateRecord({
      chat: [
        ...(record.chat || []),
        {
          id: `ch-${Date.now()}`,
          author: "You",
          body: chatText.trim(),
          createdAt: new Date().toISOString(),
        },
      ],
    });
    setChatText("");
  };

  const handleCreateClub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clubName.trim()) return;
    const club: BookClub = {
      id: `club-${Date.now()}`,
      name: clubName.trim(),
      description: clubDesc.trim() || "A calm reading group for this book.",
      schedule: clubSchedule.trim() || "Flexible pace",
      createdAt: new Date().toISOString(),
    };
    updateRecord({ clubs: [club, ...(record.clubs || [])] });
    setClubName("");
    setClubDesc("");
    setClubSchedule("");
  };

  const handlePostReview = (e: React.FormEvent) => {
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
    updateRecord({ reviews: [rev, ...(record.reviews || [])] });
    setReviewBody("");
    setReviewSpoiler(false);
  };

  const handleCreateThread = (e: React.FormEvent) => {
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
    updateRecord({ threads: [t, ...(record.threads || [])] });
    setThreadTitle("");
    setThreadBody("");
    setThreadSpoiler(false);
  };

  const handleUpvoteThread = (threadId: string) => {
    updateRecord({
      threads: record.threads.map((t) =>
        t.id === threadId ? { ...t, upvotes: t.upvotes + 1 } : t
      ),
    });
  };

  const handleAddReply = (threadId: string) => {
    const text = (replyDrafts[threadId] || "").trim();
    if (!text) return;
    const reply: DiscussionReply = {
      id: `rep-${Date.now()}`,
      author: "You",
      body: text,
      upvotes: 1,
      spoiler: false,
      createdAt: new Date().toISOString(),
      replies: [],
    };
    updateRecord({
      threads: record.threads.map((t) =>
        t.id === threadId ? { ...t, replies: [...t.replies, reply] } : t
      ),
    });
    setReplyDrafts((prev) => ({ ...prev, [threadId]: "" }));
  };

  const handleAddBoardQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardQuote.trim()) return;
    const item: BookBoardItem = {
      id: `bi-${Date.now()}`,
      type: "quote",
      content: boardQuote.trim(),
      label: book.title,
    };
    updateRecord({ boardItems: [item, ...(record.boardItems || [])] });
    setBoardQuote("");
  };

  const handleUploadBoardImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!boardRightsConfirmed) {
      alert("Please confirm you have the right to upload this image first.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const item: BookBoardItem = {
        id: `bi-${Date.now()}`,
        type: "image",
        content: String(reader.result || ""),
        label: file.name,
      };
      updateRecord({ boardItems: [item, ...(record.boardItems || [])] });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSaveQuoteOrNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    const item: BookBoardItem = {
      id: `qn-${Date.now()}`,
      type: noteType,
      content: noteInput.trim(),
      label: "Private",
    };
    updateRecord({ boardItems: [item, ...(record.boardItems || [])] });
    setNoteInput("");
  };

  const toggleItemPrivacy = (itemId: string) => {
    updateRecord({
      boardItems: record.boardItems.map((it) =>
        it.id === itemId
          ? { ...it, label: it.label === "Shared" ? "Private" : "Shared" }
          : it
      ),
    });
  };

  const deleteBoardItem = (itemId: string) => {
    updateRecord({
      boardItems: record.boardItems.filter((it) => it.id !== itemId),
    });
  };

  return (
    <div
      className={`relative mx-auto max-w-4xl overflow-hidden rounded-3xl border shadow-[var(--shadow-card)] transition-colors duration-300 ${paperClass}`}
      style={{
        backgroundColor: theme.bg,
        color: theme.text,
        borderColor: "rgba(128,128,128,0.22)",
      }}
    >
      {/* Bookmark Ribbon Tab */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-7 top-0 h-14 w-7 shadow-sm"
        style={{
          backgroundColor: theme.accent,
          clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)",
        }}
      />

      <div className="space-y-6 p-5 sm:p-9">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pr-10">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold opacity-75 hover:opacity-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Library
          </Link>
          <span className="font-mono-note text-[11px] uppercase tracking-[0.18em] opacity-65">
            {savedNotice ? (
              <span className="inline-flex items-center gap-1">
                <Check className="h-3 w-3" /> Saved
              </span>
            ) : (
              `${decorationGlyph ? decorationGlyph + " " : ""}${theme.name}`
            )}
          </span>
        </div>

        {/* Bookmark Chapter Tabs */}
        <nav
          aria-label="Book chapters"
          className="flex gap-1.5 overflow-x-auto border-b pb-3"
          style={{ borderColor: "rgba(128,128,128,0.2)" }}
        >
          {CHAPTERS.map((c) => {
            const active = chapter === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setChapter(c.id)}
                className="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition"
                style={{
                  backgroundColor: active ? theme.accent : theme.surface,
                  color: active ? "#FAF7F1" : theme.text,
                }}
              >
                {c.roman !== "·" ? `${c.roman}. ` : ""}
                {c.label}
              </button>
            );
          })}
        </nav>

        {/* CONTENTS */}
        {chapter === "contents" && (
          <section className="space-y-5">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <BookCover
                title={book.title}
                author={book.author}
                src={book.cover_url}
                className="aspect-[2/3] h-auto w-32 rounded-xl shadow-md"
              />
              <div>
                <p
                  className="text-xs uppercase tracking-[0.2em]"
                  style={{ color: theme.accent }}
                >
                  {book.author}
                </p>
                <h1
                  className="mt-1 text-4xl font-semibold leading-tight"
                  style={{ fontFamily: headingFont }}
                >
                  {book.title}
                </h1>
                <p className="mt-1.5 text-sm opacity-75">
                  Every chapter below belongs to this book’s world.
                </p>
              </div>
            </div>

            <div
              className="divide-y rounded-2xl border px-5"
              style={{
                backgroundColor: theme.surface,
                borderColor: "rgba(128,128,128,0.18)",
              }}
            >
              {CHAPTERS.filter((c) => c.id !== "contents").map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setChapter(c.id)}
                  className="flex w-full items-center justify-between py-4 text-left transition hover:opacity-80"
                  style={{ borderColor: "rgba(128,128,128,0.15)" }}
                >
                  <div>
                    <p
                      className="text-lg font-semibold"
                      style={{ fontFamily: headingFont }}
                    >
                      {c.roman}. {c.label}
                    </p>
                    <p className="text-xs opacity-70">{c.subtitle}</p>
                  </div>
                  <span
                    className="text-xs font-semibold"
                    style={{ color: theme.accent }}
                  >
                    Open →
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* I. OVERVIEW */}
        {chapter === "overview" && (
          <section className="space-y-6">
            <div className="grid grid-cols-1 gap-7 sm:grid-cols-[190px_1fr]">
              <BookCover
                title={book.title}
                author={book.author}
                src={book.cover_url}
                className="aspect-[2/3] h-auto w-44 justify-self-center rounded-xl shadow-lg sm:w-full"
              />
              <div className="space-y-4">
                <div>
                  <h2
                    className="text-3xl font-semibold leading-tight sm:text-4xl"
                    style={{ fontFamily: headingFont }}
                  >
                    {book.title}
                  </h2>
                  <p className="mt-1 text-sm opacity-75">
                    by {book.author}
                    {book.first_publish_year ? ` · ${book.first_publish_year}` : ""}
                    {book.total_pages ? ` · ${book.total_pages} pages` : ""}
                  </p>
                </div>

                {book.metadata?.description && (
                  <p className="text-sm leading-relaxed opacity-90">
                    {book.metadata.description}
                  </p>
                )}

                <a
                  href={buyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-[#FAF7F1]"
                  style={{ backgroundColor: theme.accent }}
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  Buy book
                  <ExternalLink className="h-3 w-3 opacity-80" />
                </a>

                {/* Status, Rating & Loved/Liked/Not for me */}
                <div
                  className="space-y-3 rounded-2xl border p-4"
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: "rgba(128,128,128,0.18)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold opacity-75">
                      My status &amp; rating
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => updateRecord({ rating: star })}
                          className="text-lg leading-none"
                          style={{
                            color:
                              (record.rating ?? 0) >= star
                                ? "#C99A57"
                                : "rgba(128,128,128,0.35)",
                          }}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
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
                        onClick={() => updateRecord({ status: val })}
                        className="rounded-full border px-3 py-1 text-xs font-semibold"
                        style={{
                          backgroundColor:
                            record.status === val ? theme.accent : theme.bg,
                          color: record.status === val ? "#FAF7F1" : theme.text,
                          borderColor: "rgba(128,128,128,0.2)",
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {(
                      [
                        ["loved", "Loved it"],
                        ["liked", "Liked it"],
                        ["not_for_me", "Not for me"],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => updateRecord({ sentiment: val })}
                        className="rounded-full border px-3 py-1 text-xs font-medium"
                        style={{
                          backgroundColor:
                            record.sentiment === val ? theme.text : "transparent",
                          color: record.sentiment === val ? theme.bg : theme.text,
                          borderColor: "rgba(128,128,128,0.25)",
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* More by this author & Similar books */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {moreByAuthor.length > 0 && (
                <div
                  className="space-y-2.5 rounded-2xl border p-4"
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: "rgba(128,128,128,0.18)",
                  }}
                >
                  <h3
                    className="text-base font-semibold"
                    style={{ fontFamily: headingFont }}
                  >
                    More by {book.author}
                  </h3>
                  {moreByAuthor.map((rec) => (
                    <div
                      key={rec.title}
                      className="flex items-start justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-semibold">{rec.title}</p>
                        <p className="opacity-70">{rec.note}</p>
                      </div>
                      <a
                        href={rec.buyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 font-semibold underline"
                        style={{ color: theme.accent }}
                      >
                        Buy
                      </a>
                    </div>
                  ))}
                </div>
              )}

              <div
                className="space-y-2.5 rounded-2xl border p-4"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: "rgba(128,128,128,0.18)",
                }}
              >
                <h3
                  className="flex items-center gap-1.5 text-base font-semibold"
                  style={{ fontFamily: headingFont }}
                >
                  <Sparkles className="h-4 w-4" style={{ color: theme.accent }} />
                  Similar books
                </h3>
                {similarBooks.map((rec) => (
                  <div
                    key={rec.title}
                    className="flex items-start justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold">{rec.title}</p>
                      <p className="opacity-70">{rec.reason}</p>
                    </div>
                    <a
                      href={rec.buyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 font-semibold underline"
                      style={{ color: theme.accent }}
                    >
                      Buy
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* II. COMMUNITY */}
        {chapter === "community" && (
          <section className="space-y-6">
            <div>
              <h2
                className="flex items-center gap-2 text-2xl font-semibold"
                style={{ fontFamily: headingFont }}
              >
                <Users className="h-5 w-5" style={{ color: theme.accent }} />
                Community
              </h2>
              <p className="text-xs opacity-70">
                Members, reading groups &amp; calm book chat (sample data saved locally).
              </p>
            </div>

            {/* Members */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {SAMPLE_MEMBERS.map((m) => (
                <div
                  key={m.name}
                  className="rounded-xl border p-3 text-xs"
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: "rgba(128,128,128,0.18)",
                  }}
                >
                  <p className="font-semibold">{m.name}</p>
                  <p className="mt-0.5 text-[11px] opacity-70">{m.note}</p>
                </div>
              ))}
            </div>

            {/* Reading Groups / Clubs */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="space-y-3">
                <h3
                  className="text-lg font-semibold"
                  style={{ fontFamily: headingFont }}
                >
                  Reading Groups
                </h3>
                {(record.clubs || []).map((club) => (
                  <div
                    key={club.id}
                    className="rounded-2xl border p-4 text-xs"
                    style={{
                      backgroundColor: theme.surface,
                      borderColor: "rgba(128,128,128,0.18)",
                    }}
                  >
                    <p className="font-serif-display text-sm font-semibold">
                      {club.name}
                    </p>
                    <p className="mt-1 opacity-80">{club.description}</p>
                    <p
                      className="font-mono-note mt-2 text-[10px] uppercase tracking-wider"
                      style={{ color: theme.accent }}
                    >
                      {club.schedule}
                    </p>
                  </div>
                ))}
                <form
                  onSubmit={handleCreateClub}
                  className="space-y-2 rounded-2xl border border-dashed p-4"
                  style={{ borderColor: "rgba(128,128,128,0.28)" }}
                >
                  <p className="text-xs font-semibold">Create a reading group</p>
                  <input
                    value={clubName}
                    onChange={(e) => setClubName(e.target.value)}
                    placeholder="Group name"
                    className="w-full rounded-xl border px-3 py-2 text-xs outline-none"
                    style={{
                      backgroundColor: theme.bg,
                      color: theme.text,
                      borderColor: "rgba(128,128,128,0.22)",
                    }}
                  />
                  <input
                    value={clubDesc}
                    onChange={(e) => setClubDesc(e.target.value)}
                    placeholder="Short description"
                    className="w-full rounded-xl border px-3 py-2 text-xs outline-none"
                    style={{
                      backgroundColor: theme.bg,
                      color: theme.text,
                      borderColor: "rgba(128,128,128,0.22)",
                    }}
                  />
                  <input
                    value={clubSchedule}
                    onChange={(e) => setClubSchedule(e.target.value)}
                    placeholder="Reading schedule (e.g. Sundays, 20 pp.)"
                    className="w-full rounded-xl border px-3 py-2 text-xs outline-none"
                    style={{
                      backgroundColor: theme.bg,
                      color: theme.text,
                      borderColor: "rgba(128,128,128,0.22)",
                    }}
                  />
                  <button
                    type="submit"
                    className="rounded-full px-4 py-1.5 text-xs font-semibold text-[#FAF7F1]"
                    style={{ backgroundColor: theme.accent }}
                  >
                    Create group
                  </button>
                </form>
              </div>

              {/* Book Chat */}
              <div className="flex flex-col space-y-3">
                <h3
                  className="text-lg font-semibold"
                  style={{ fontFamily: headingFont }}
                >
                  Live Chat Room
                </h3>
                <div
                  className="flex-1 space-y-2.5 rounded-2xl border p-4"
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: "rgba(128,128,128,0.18)",
                  }}
                >
                  {(record.chat || []).length === 0 ? (
                    <p className="py-6 text-center text-xs opacity-65">
                      Say hello to fellow readers of {book.title}.
                    </p>
                  ) : (
                    (record.chat || []).map((msg) => (
                      <div key={msg.id} className="text-xs leading-relaxed">
                        <span className="font-semibold">{msg.author}: </span>
                        <span className="opacity-85">{msg.body}</span>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={handleSendChat} className="flex gap-2">
                  <input
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder="Send a gentle note to the room..."
                    className="flex-1 rounded-full border px-4 py-2 text-xs outline-none"
                    style={{
                      backgroundColor: theme.surface,
                      color: theme.text,
                      borderColor: "rgba(128,128,128,0.22)",
                    }}
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center rounded-full px-4 py-2 text-xs font-semibold text-[#FAF7F1]"
                    style={{ backgroundColor: theme.accent }}
                    aria-label="Send message"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>
            </div>
          </section>
        )}

        {/* III. REVIEWS */}
        {chapter === "reviews" && (
          <section className="space-y-5">
            <h2
              className="text-2xl font-semibold"
              style={{ fontFamily: headingFont }}
            >
              Reviews
            </h2>

            <form
              onSubmit={handlePostReview}
              className="space-y-3 rounded-2xl border p-4"
              style={{
                backgroundColor: theme.surface,
                borderColor: "rgba(128,128,128,0.18)",
              }}
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold opacity-75">Rating:</span>
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setReviewRating(s)}
                    className="text-lg leading-none"
                    style={{
                      color: reviewRating >= s ? "#C99A57" : "rgba(128,128,128,0.35)",
                    }}
                  >
                    ★
                  </button>
                ))}
              </div>
              <textarea
                value={reviewBody}
                onChange={(e) => setReviewBody(e.target.value)}
                rows={3}
                placeholder={`Write your thoughts on ${book.title}...`}
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                style={{
                  backgroundColor: theme.bg,
                  color: theme.text,
                  borderColor: "rgba(128,128,128,0.22)",
                }}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={reviewSpoiler}
                    onChange={(e) => setReviewSpoiler(e.target.checked)}
                  />
                  Contains spoilers (blur by default)
                </label>
                <button
                  type="submit"
                  className="rounded-full px-4 py-1.5 text-xs font-semibold text-[#FAF7F1]"
                  style={{ backgroundColor: theme.accent }}
                >
                  Post review
                </button>
              </div>
            </form>

            <div className="space-y-3">
              {(record.reviews || []).length === 0 ? (
                <p className="py-6 text-center text-xs opacity-65">
                  No reviews yet — share the first one above.
                </p>
              ) : (
                (record.reviews || []).map((rev) => {
                  const blurred = rev.spoiler && !revealedIds[rev.id];
                  return (
                    <article
                      key={rev.id}
                      className="rounded-2xl border p-4"
                      style={{
                        backgroundColor: theme.surface,
                        borderColor: "rgba(128,128,128,0.18)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold">
                            {rev.author}
                          </span>
                          <span className="text-xs text-[#C99A57]">
                            {"★".repeat(rev.rating)}
                          </span>
                          {rev.isSample && (
                            <span className="rounded-full border px-2 py-0.5 text-[10px] opacity-65">
                              Sample
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setReportTarget({
                              type: "comment",
                              id: rev.id,
                              label: rev.body.slice(0, 50),
                            })
                          }
                          aria-label="Report review"
                        >
                          <Flag className="h-3.5 w-3.5 opacity-60" />
                        </button>
                      </div>
                      <div className="relative mt-2.5">
                        <p
                          className={`text-sm leading-relaxed ${
                            blurred ? "select-none blur-md" : ""
                          }`}
                        >
                          {rev.body}
                        </p>
                        {blurred && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedIds((p) => ({ ...p, [rev.id]: true }))
                              }
                              className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold shadow-sm"
                              style={{
                                backgroundColor: theme.bg,
                                color: theme.text,
                                borderColor: "rgba(128,128,128,0.25)",
                              }}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Reveal spoiler
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        )}

        {/* IV. DISCUSSIONS (REDDIT-STYLE THREADS, NESTED REPLIES, UPVOTES) */}
        {chapter === "discussions" && (
          <section className="space-y-5">
            <h2
              className="flex items-center gap-2 text-2xl font-semibold"
              style={{ fontFamily: headingFont }}
            >
              <MessageSquare className="h-5 w-5" style={{ color: theme.accent }} />
              Discussions
            </h2>

            <form
              onSubmit={handleCreateThread}
              className="space-y-2.5 rounded-2xl border p-4"
              style={{
                backgroundColor: theme.surface,
                borderColor: "rgba(128,128,128,0.18)",
              }}
            >
              <input
                value={threadTitle}
                onChange={(e) => setThreadTitle(e.target.value)}
                placeholder="Start a thread topic..."
                className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none"
                style={{
                  backgroundColor: theme.bg,
                  color: theme.text,
                  borderColor: "rgba(128,128,128,0.22)",
                }}
              />
              <textarea
                value={threadBody}
                onChange={(e) => setThreadBody(e.target.value)}
                rows={2}
                placeholder="Share your question or theory..."
                className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none"
                style={{
                  backgroundColor: theme.bg,
                  color: theme.text,
                  borderColor: "rgba(128,128,128,0.22)",
                }}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={threadSpoiler}
                    onChange={(e) => setThreadSpoiler(e.target.checked)}
                  />
                  Mark as spoiler
                </label>
                <button
                  type="submit"
                  className="rounded-full px-4 py-1.5 text-xs font-semibold text-[#FAF7F1]"
                  style={{ backgroundColor: theme.accent }}
                >
                  Post thread
                </button>
              </div>
            </form>

            <div className="space-y-4">
              {(record.threads || []).length === 0 ? (
                <p className="py-6 text-center text-xs opacity-65">
                  No discussion threads yet. Start the first conversation above.
                </p>
              ) : (
                (record.threads || []).map((thread) => {
                  const blurred = thread.spoiler && !revealedIds[thread.id];
                  return (
                    <article
                      key={thread.id}
                      className="space-y-3 rounded-2xl border p-4"
                      style={{
                        backgroundColor: theme.surface,
                        borderColor: "rgba(128,128,128,0.18)",
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => handleUpvoteThread(thread.id)}
                          className="flex flex-col items-center rounded-xl border px-2 py-1 text-xs font-semibold"
                          style={{
                            borderColor: "rgba(128,128,128,0.22)",
                            color: theme.accent,
                          }}
                        >
                          <ArrowBigUp className="h-4 w-4" />
                          {thread.upvotes}
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-serif-display text-base font-semibold">
                              {thread.title}
                            </h3>
                            {thread.isSample && (
                              <span className="rounded-full border px-2 py-0.5 text-[10px] opacity-65">
                                Sample
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] opacity-65">
                            by {thread.author}
                          </p>
                          <div className="relative mt-2">
                            <p
                              className={`text-sm leading-relaxed ${
                                blurred ? "select-none blur-md" : ""
                              }`}
                            >
                              {thread.body}
                            </p>
                            {blurred && (
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedIds((p) => ({
                                    ...p,
                                    [thread.id]: true,
                                  }))
                                }
                                className="absolute inset-0 m-auto h-fit w-fit rounded-full border px-3 py-1 text-xs font-semibold shadow-sm"
                                style={{
                                  backgroundColor: theme.bg,
                                  color: theme.text,
                                  borderColor: "rgba(128,128,128,0.25)",
                                }}
                              >
                                Reveal spoiler
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Nested Replies */}
                      <div
                        className="ml-8 space-y-2 border-l pl-4"
                        style={{ borderColor: "rgba(128,128,128,0.22)" }}
                      >
                        {thread.replies.map((rep) => (
                          <div key={rep.id} className="text-xs leading-relaxed">
                            <span className="font-semibold">{rep.author}: </span>
                            <span className="opacity-85">{rep.body}</span>
                          </div>
                        ))}
                        <div className="flex gap-2 pt-1">
                          <input
                            value={replyDrafts[thread.id] || ""}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [thread.id]: e.target.value,
                              }))
                            }
                            placeholder="Write a reply..."
                            className="flex-1 rounded-full border px-3 py-1 text-xs outline-none"
                            style={{
                              backgroundColor: theme.bg,
                              color: theme.text,
                              borderColor: "rgba(128,128,128,0.22)",
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => handleAddReply(thread.id)}
                            className="rounded-full px-3 py-1 text-xs font-semibold text-[#FAF7F1]"
                            style={{ backgroundColor: theme.accent }}
                          >
                            Reply
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        )}

        {/* V. MOOD BOARDS (PINTEREST-STYLE MASONRY) */}
        {chapter === "moodboards" && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                className="text-2xl font-semibold"
                style={{ fontFamily: headingFont }}
              >
                Mood Boards
              </h2>
              <div className="flex items-center gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleUploadBoardImage}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-semibold"
                  style={{ borderColor: "rgba(128,128,128,0.25)" }}
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  Upload image
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs opacity-80">
              <input
                type="checkbox"
                checked={boardRightsConfirmed}
                onChange={(e) => setBoardRightsConfirmed(e.target.checked)}
              />
              <ShieldCheck className="h-3.5 w-3.5" style={{ color: theme.accent }} />
              I confirm I have the right to upload any images I add here.
            </label>

            <form onSubmit={handleAddBoardQuote} className="flex gap-2">
              <input
                value={boardQuote}
                onChange={(e) => setBoardQuote(e.target.value)}
                placeholder="Pin a quote or aesthetic line to this board..."
                className="flex-1 rounded-xl border px-3.5 py-2 text-sm outline-none"
                style={{
                  backgroundColor: theme.surface,
                  color: theme.text,
                  borderColor: "rgba(128,128,128,0.22)",
                }}
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-semibold text-[#FAF7F1]"
                style={{ backgroundColor: theme.accent }}
              >
                <Plus className="h-3.5 w-3.5" /> Pin
              </button>
            </form>

            <div className="columns-2 gap-3 space-y-3 sm:columns-3">
              {(record.boardItems || []).map((item) => (
                <div
                  key={item.id}
                  className="break-inside-avoid rounded-2xl border p-3.5 shadow-sm"
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: "rgba(128,128,128,0.18)",
                  }}
                >
                  {item.type === "image" ? (
                    <img
                      src={item.content}
                      alt={item.label || "Mood board image"}
                      className="w-full rounded-xl object-cover"
                    />
                  ) : (
                    <p
                      className="text-sm italic leading-relaxed"
                      style={{ fontFamily: headingFont }}
                    >
                      “{item.content}”
                    </p>
                  )}
                  <div className="mt-2.5 flex items-center justify-between text-[10px] opacity-65">
                    <span className="truncate">{item.label || item.type}</span>
                    <button
                      type="button"
                      onClick={() => deleteBoardItem(item.id)}
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* VI. QUOTES & NOTES (PRIVATE UNLESS SHARED) */}
        {chapter === "quotes" && (
          <section className="space-y-4">
            <div>
              <h2
                className="text-2xl font-semibold"
                style={{ fontFamily: headingFont }}
              >
                Quotes &amp; Notes
              </h2>
              <p className="text-xs opacity-70">
                Private by default — toggle any card to share.
              </p>
            </div>

            <form onSubmit={handleSaveQuoteOrNote} className="space-y-2">
              <div className="flex gap-2">
                {(["quote", "note"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setNoteType(t)}
                    className="rounded-full px-3 py-1 text-xs font-semibold capitalize"
                    style={{
                      backgroundColor:
                        noteType === t ? theme.accent : theme.surface,
                      color: noteType === t ? "#FAF7F1" : theme.text,
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder={`Add a ${noteType} for ${book.title}...`}
                  className="flex-1 rounded-xl border px-3.5 py-2 text-sm outline-none"
                  style={{
                    backgroundColor: theme.surface,
                    color: theme.text,
                    borderColor: "rgba(128,128,128,0.22)",
                  }}
                />
                <button
                  type="submit"
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-[#FAF7F1]"
                  style={{ backgroundColor: theme.accent }}
                >
                  Save
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(record.boardItems || [])
                .filter((it) => it.type === "quote" || it.type === "note")
                .map((it) => {
                  const isShared = it.label === "Shared";
                  return (
                    <div
                      key={it.id}
                      className="rounded-2xl border p-4"
                      style={{
                        backgroundColor: theme.surface,
                        borderColor: "rgba(128,128,128,0.18)",
                      }}
                    >
                      <p
                        className={`text-sm leading-relaxed ${
                          it.type === "quote" ? "italic" : ""
                        }`}
                        style={
                          it.type === "quote"
                            ? { fontFamily: headingFont }
                            : undefined
                        }
                      >
                        {it.type === "quote" ? `“${it.content}”` : it.content}
                      </p>
                      <div className="mt-3 flex items-center justify-between text-[11px] opacity-75">
                        <button
                          type="button"
                          onClick={() => toggleItemPrivacy(it.id)}
                          className="inline-flex items-center gap-1 font-semibold"
                        >
                          {isShared ? (
                            <>
                              <Globe className="h-3 w-3" /> Shared
                            </>
                          ) : (
                            <>
                              <Lock className="h-3 w-3" /> Private
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBoardItem(it.id)}
                          aria-label="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </section>
        )}

        {/* VII. AESTHETIC (6 THEMES, LIVE PREVIEW & RESET) */}
        {chapter === "aesthetic" && (
          <section className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2
                  className="flex items-center gap-2 text-2xl font-semibold"
                  style={{ fontFamily: headingFont }}
                >
                  <Palette className="h-5 w-5" style={{ color: theme.accent }} />
                  Book Aesthetic
                </h2>
                <p className="text-xs opacity-70">
                  Changes only your view of {book.title}.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateRecord({
                    theme: BOOK_COLOR_THEMES[0],
                    paper: "ivory",
                    headingFont: "fraunces",
                    decoration: "flourish",
                    ambient: "off",
                  })
                }
                className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: "rgba(128,128,128,0.25)" }}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {BOOK_COLOR_THEMES.map((t) => {
                const active = theme.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => updateRecord({ theme: t })}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      active ? "ring-2 ring-offset-1" : ""
                    }`}
                    style={{
                      backgroundColor: t.bg,
                      color: t.text,
                      borderColor: active ? t.accent : "rgba(128,128,128,0.22)",
                    }}
                  >
                    <p
                      className="text-sm font-semibold"
                      style={{ fontFamily: headingFont }}
                    >
                      {t.name}
                    </p>
                    <div className="mt-2 flex gap-1">
                      <span
                        className="h-3 w-3 rounded-full border border-black/15"
                        style={{ backgroundColor: t.surface }}
                      />
                      <span
                        className="h-3 w-3 rounded-full border border-black/15"
                        style={{ backgroundColor: t.accent }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label
                className="rounded-xl border p-3 text-xs"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: "rgba(128,128,128,0.18)",
                }}
              >
                Paper texture
                <select
                  value={record.paper || "ivory"}
                  onChange={(e) =>
                    updateRecord({
                      paper: e.target.value as BookRecord["paper"],
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border px-2 py-1.5 text-xs"
                  style={{
                    backgroundColor: theme.bg,
                    color: theme.text,
                    borderColor: "rgba(128,128,128,0.22)",
                  }}
                >
                  <option value="ivory">Smooth Ivory</option>
                  <option value="grain">Paper Grain</option>
                  <option value="dots">Dot Grid</option>
                  <option value="grid">Fine Grid</option>
                </select>
              </label>

              <label
                className="rounded-xl border p-3 text-xs"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: "rgba(128,128,128,0.18)",
                }}
              >
                Heading font
                <select
                  value={record.headingFont || "fraunces"}
                  onChange={(e) =>
                    updateRecord({
                      headingFont: e.target.value as BookRecord["headingFont"],
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border px-2 py-1.5 text-xs"
                  style={{
                    backgroundColor: theme.bg,
                    color: theme.text,
                    borderColor: "rgba(128,128,128,0.22)",
                  }}
                >
                  <option value="fraunces">Fraunces</option>
                  <option value="cormorant">Cormorant Garamond</option>
                  <option value="playfair">Playfair Display</option>
                  <option value="lora">Lora</option>
                </select>
              </label>

              <label
                className="rounded-xl border p-3 text-xs"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: "rgba(128,128,128,0.18)",
                }}
              >
                Page ornament
                <select
                  value={record.decoration || "flourish"}
                  onChange={(e) =>
                    updateRecord({
                      decoration: e.target.value as BookRecord["decoration"],
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border px-2 py-1.5 text-xs"
                  style={{
                    backgroundColor: theme.bg,
                    color: theme.text,
                    borderColor: "rgba(128,128,128,0.22)",
                  }}
                >
                  <option value="none">None</option>
                  <option value="flourish">Flourish ❦</option>
                  <option value="botanical">Botanical 🌿</option>
                  <option value="stars">Stars ✦</option>
                </select>
              </label>

              <label
                className="rounded-xl border p-3 text-xs"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: "rgba(128,128,128,0.18)",
                }}
              >
                Ambient sound
                <select
                  value={record.ambient || "off"}
                  onChange={(e) =>
                    updateRecord({
                      ambient: e.target.value as BookRecord["ambient"],
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border px-2 py-1.5 text-xs"
                  style={{
                    backgroundColor: theme.bg,
                    color: theme.text,
                    borderColor: "rgba(128,128,128,0.22)",
                  }}
                >
                  <option value="off">Off (default)</option>
                  <option value="rain">Soft rain</option>
                  <option value="fireplace">Fireplace</option>
                </select>
              </label>
            </div>
          </section>
        )}

        {/* Page Turn Footer */}
        <footer
          className="flex items-center justify-between border-t pt-4 text-xs font-semibold"
          style={{ borderColor: "rgba(128,128,128,0.2)" }}
        >
          {prevChapter ? (
            <button
              type="button"
              onClick={() => setChapter(prevChapter.id)}
              className="inline-flex items-center gap-1 opacity-80 hover:opacity-100"
            >
              <ChevronLeft className="h-4 w-4" />
              {prevChapter.label}
            </button>
          ) : (
            <span />
          )}

          {nextChapter ? (
            <button
              type="button"
              onClick={() => setChapter(nextChapter.id)}
              className="inline-flex items-center gap-1"
              style={{ color: theme.accent }}
            >
              {nextChapter.label}
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <span />
          )}
        </footer>
      </div>

      <ReportModal
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetType={reportTarget?.type || "comment"}
        targetId={reportTarget?.id || ""}
        targetLabel={reportTarget?.label || ""}
      />
    </div>
  );
}
