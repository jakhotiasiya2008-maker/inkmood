"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Eye,
  EyeOff,
  Flag,
  Flame,
  MessageSquare,
  Plus,
} from "lucide-react";
import {
  THREAD_FLAIRS,
  THREAD_REACTIONS,
  formatRelativeTime,
  getSampleThreadsForGenre,
  loadGenreCommunityStore,
  normalizeGenreKey,
  saveGenreCommunityStore,
  type GenreCommunityStoreData,
  type GenreReply,
  type GenreThread,
  type PosterRole,
  type ReactionKey,
  type ThreadFlair,
} from "@/lib/genre-community-store";
import {
  getAvatarInitials,
  getGenreMood,
} from "@/lib/genre-community-moods";
import { GenrePollsCard } from "./GenrePollsCard";
import {
  GenreHiddenGemsCard,
  GenreMostLovedCard,
  GenreMostTalkedCard,
  GenreTryThisCard,
} from "./GenreRankingsCards";

export interface CommunityBookRef {
  title: string;
  coverUrl: string | null;
}

export function GenreCommunityPanel({
  genreLabel,
  availableBookTitles = [],
  availableBooks = [],
  storageKeyOverride,
  subtitle = "Posts are currently saved only in this browser — only you can see them here.",
  emptyMessage,
  enableRolePicker = false,
  enableReportButton = false,
  hideBookTag = false,
}: {
  genreLabel: string;
  availableBookTitles?: string[];
  availableBooks?: CommunityBookRef[];
  storageKeyOverride?: string;
  subtitle?: string;
  emptyMessage?: string;
  enableRolePicker?: boolean;
  enableReportButton?: boolean;
  hideBookTag?: boolean;
}) {
  const genreKey = storageKeyOverride || normalizeGenreKey(genreLabel);
  const isGenreNoticeboard = !enableRolePicker;
  const mood = getGenreMood(normalizeGenreKey(genreLabel));
  const findBookCover = (tag?: string): string | null => {
    if (!tag) return null;
    const norm = tag.trim().toLowerCase();
    const match = availableBooks.find(
      (b) => b.title.trim().toLowerCase() === norm
    );
    return match?.coverUrl || null;
  };
  const [store, setStore] = useState<GenreCommunityStoreData>({});
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [revealedSpoilers, setRevealedSpoilers] = useState<
    Record<string, boolean>
  >({});

  // Start thread form
  const [showNewForm, setShowNewForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newAuthor, setNewAuthor] = useState("");
  const [newRole, setNewRole] = useState<PosterRole>("Author");
  const [newBookTag, setNewBookTag] = useState("");
  const [newFlair, setNewFlair] = useState<ThreadFlair>("Theory");
  const [newBody, setNewBody] = useState("");
  const [newSpoiler, setNewSpoiler] = useState(false);
  const [newSpoilerChapter, setNewSpoilerChapter] = useState("");
  const [sortBy, setSortBy] = useState<"hot" | "new" | "discussed">("hot");

  // Reply form
  const [replyAuthor, setReplyAuthor] = useState("");
  const [replyRole, setReplyRole] = useState<PosterRole>("Author");
  const [replyBody, setReplyBody] = useState("");
  const [replySpoiler, setReplySpoiler] = useState(false);

  useEffect(() => {
    setStore(loadGenreCommunityStore());
    setActiveThreadId(null);
    setShowNewForm(false);
  }, [genreKey]);

  const rawStored = store[genreKey] || [];
  const baseThreads =
    isGenreNoticeboard && rawStored.length === 0
      ? getSampleThreadsForGenre(genreKey, genreLabel)
      : rawStored;

  const threads = baseThreads.slice().sort((a, b) => {
    if (sortBy === "new") {
      return b.createdAt.localeCompare(a.createdAt);
    }
    if (sortBy === "discussed") {
      return b.replies.length - a.replies.length;
    }
    // Hot: candles + replies weight
    const scoreA = (a.candles || 0) + a.replies.length * 2;
    const scoreB = (b.candles || 0) + b.replies.length * 2;
    if (scoreB !== scoreA) return scoreB - scoreA;
    return (b.latestActivityAt || b.createdAt).localeCompare(
      a.latestActivityAt || a.createdAt
    );
  });

  const activeThread = threads.find((t) => t.id === activeThreadId) || null;

  const updateGenreThreads = (nextThreads: GenreThread[]) => {
    const nextStore: GenreCommunityStoreData = {
      ...store,
      [genreKey]: nextThreads,
    };
    setStore(nextStore);
    saveGenreCommunityStore(nextStore);
  };

  const ensurePersistedList = (): GenreThread[] => {
    const current = store[genreKey] || [];
    if (isGenreNoticeboard && current.length === 0) {
      return getSampleThreadsForGenre(genreKey, genreLabel);
    }
    return current;
  };

  const toggleCandle = (threadId: string) => {
    const list = ensurePersistedList();
    updateGenreThreads(
      list.map((t) => {
        if (t.id !== threadId) return t;
        const lit = Boolean(t.myCandle);
        const count = Math.max(0, (t.candles || 0) + (lit ? -1 : 1));
        return { ...t, myCandle: !lit, candles: count };
      })
    );
  };

  const toggleReaction = (threadId: string, key: ReactionKey) => {
    const list = ensurePersistedList();
    updateGenreThreads(
      list.map((t) => {
        if (t.id !== threadId) return t;
        const mine = new Set<ReactionKey>(t.myReactions || []);
        const counts = { ...(t.reactions || {}) };
        if (mine.has(key)) {
          mine.delete(key);
          counts[key] = Math.max(0, (counts[key] || 0) - 1);
        } else {
          mine.add(key);
          counts[key] = (counts[key] || 0) + 1;
        }
        return {
          ...t,
          myReactions: Array.from(mine),
          reactions: counts,
        };
      })
    );
  };

  const handleCreateThread = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) return;
    const now = new Date().toISOString();
    const isSpoilerFinal = newSpoiler || (isGenreNoticeboard && newFlair === "Spoiler");
    const created: GenreThread = {
      id: `gt-${Date.now()}`,
      genreKey,
      title: newTitle.trim(),
      author: newAuthor.trim() || (enableRolePicker ? newRole : "Reader"),
      role: enableRolePicker ? newRole : undefined,
      body: newBody.trim(),
      bookTag: hideBookTag ? undefined : newBookTag.trim() || undefined,
      flair: isGenreNoticeboard ? newFlair : undefined,
      spoiler: isSpoilerFinal,
      spoilerUpToChapter:
        isSpoilerFinal && newSpoilerChapter.trim()
          ? newSpoilerChapter.trim()
          : undefined,
      candles: 1,
      myCandle: true,
      reactions: { cried: 0, screamed: 0, threw: 0 },
      myReactions: [],
      createdAt: now,
      latestActivityAt: now,
      replies: [],
    };
    updateGenreThreads([created, ...ensurePersistedList()]);
    setNewTitle("");
    setNewAuthor("");
    setNewBookTag("");
    setNewBody("");
    setNewSpoiler(false);
    setNewSpoilerChapter("");
    setShowNewForm(false);
    setActiveThreadId(created.id);
  };

  const handleAddReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyBody.trim()) return;
    const now = new Date().toISOString();
    const reply: GenreReply = {
      id: `gr-${Date.now()}`,
      author: replyAuthor.trim() || (enableRolePicker ? replyRole : "Reader"),
      role: enableRolePicker ? replyRole : undefined,
      body: replyBody.trim(),
      spoiler: replySpoiler,
      createdAt: now,
    };
    const nextThreads = ensurePersistedList().map((t) =>
      t.id === activeThread.id
        ? {
            ...t,
            latestActivityAt: now,
            replies: [...t.replies, reply],
          }
        : t
    );
    updateGenreThreads(nextThreads);
    setReplyAuthor("");
    setReplyBody("");
    setReplySpoiler(false);
  };

  const toggleReveal = (id: string) =>
    setRevealedSpoilers((prev) => ({ ...prev, [id]: !prev[id] }));

  const toggleReportThread = (threadId: string) => {
    const nextThreads = (store[genreKey] || []).map((t) =>
      t.id === threadId ? { ...t, reported: true } : t
    );
    updateGenreThreads(nextThreads);
  };

  const toggleReportReply = (threadId: string, replyId: string) => {
    const nextThreads = (store[genreKey] || []).map((t) =>
      t.id === threadId
        ? {
            ...t,
            replies: t.replies.map((r) =>
              r.id === replyId ? { ...r, reported: true } : r
            ),
          }
        : t
    );
    updateGenreThreads(nextThreads);
  };

  // OPEN THREAD DETAIL VIEW
  if (activeThread) {
    const threadHidden =
      activeThread.spoiler && !revealedSpoilers[activeThread.id];
    return (
      <div className="mx-auto max-w-4xl space-y-5 px-3 pb-16 sm:px-6">
        <button
          type="button"
          onClick={() => setActiveThreadId(null)}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[2px] border border-[#b58b42]/45 bg-[#22130b] px-3 py-1.5 text-xs font-semibold text-[#e9d8b6] hover:bg-[#311d11]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All {genreLabel} threads
        </button>

        {/* Thread post */}
        <article className="space-y-3 rounded-sm border border-[#b58b42]/45 bg-[#1f1209]/95 p-5 shadow-lg sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              {activeThread.bookTag && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#c9a45c]/50 bg-[#321e11] px-2.5 py-0.5 text-[11px] font-medium text-[#e7ca88]">
                  <BookOpen className="h-3 w-3" aria-hidden="true" />
                  {activeThread.bookTag}
                </span>
              )}
              <h2 className="font-serif-display text-2xl font-semibold text-[#f7ecd2]">
                {activeThread.title}
              </h2>
              <p className="flex flex-wrap items-center gap-2 text-xs text-[#cbb691]">
                <span className="font-semibold text-[#f2dfb6]">
                  {activeThread.author}
                </span>
                {activeThread.role && (
                  <span className="rounded-full border border-[#c9a45c]/50 bg-[#321e11] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#e7ca88]">
                    {activeThread.role}
                  </span>
                )}
                <span>· {formatRelativeTime(activeThread.createdAt)}</span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {activeThread.spoiler && (
                <button
                  type="button"
                  onClick={() => toggleReveal(activeThread.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#c9a45c]/55 bg-[#2f1a0f] px-3 py-1 text-xs font-semibold text-[#ebd093] hover:bg-[#3f2515]"
                >
                  {threadHidden ? (
                    <>
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Reveal spoiler
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      Hide spoiler
                    </>
                  )}
                </button>
              )}
              {enableReportButton && (
                <button
                  type="button"
                  disabled={Boolean(activeThread.reported)}
                  onClick={() => toggleReportThread(activeThread.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#b58b42]/45 bg-[#26160d] px-3 py-1 text-[11px] font-semibold text-[#d9c5a0] hover:border-[#e08b7d] hover:text-[#f2bfb5] disabled:opacity-70"
                >
                  <Flag className="h-3 w-3" aria-hidden="true" />
                  {activeThread.reported ? "Reported (demo)" : "Report"}
                </button>
              )}
            </div>
          </div>

          <p
            className={`text-[15px] leading-relaxed text-[#f0e2c6] ${
              threadHidden ? "select-none blur-sm" : ""
            }`}
          >
            {activeThread.body}
          </p>

          {/* Candle upvote + Reactions on detail view */}
          {isGenreNoticeboard && (
            <div className="flex flex-wrap items-center gap-2 border-t border-[#b58b42]/25 pt-3">
              <button
                type="button"
                aria-pressed={Boolean(activeThread.myCandle)}
                onClick={() => toggleCandle(activeThread.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  activeThread.myCandle
                    ? "border-[#f0c766] bg-[#523214] text-[#fce7ad] shadow-[0_0_12px_rgba(244,188,76,0.45)]"
                    : "border-[#b58b42]/45 bg-[#2a180d] text-[#d9c5a0] hover:border-[#e4c580]"
                }`}
              >
                <Flame
                  className={`h-3.5 w-3.5 ${
                    activeThread.myCandle
                      ? "fill-[#f5be4f] text-[#fce29a]"
                      : "text-[#c9a45c]"
                  }`}
                  aria-hidden="true"
                />
                <span>{activeThread.candles || 0}</span>
              </button>

              {THREAD_REACTIONS.map((rx) => {
                const active = (activeThread.myReactions || []).includes(rx.key);
                const count = activeThread.reactions?.[rx.key] || 0;
                return (
                  <button
                    key={rx.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleReaction(activeThread.id, rx.key)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? "border-[#d8988a] bg-[#5c232a] text-[#fdf2e6]"
                        : "border-[#b58b42]/35 bg-[#24140b] text-[#d9c5a0] hover:border-[#c9a45c]"
                    }`}
                  >
                    {rx.label}
                    {count > 0 ? ` · ${count}` : ""}
                  </button>
                );
              })}
            </div>
          )}
        </article>

        {/* Replies */}
        <section className="space-y-3">
          <h3 className="font-serif-display text-xl font-semibold text-[#f5e7c8]">
            Replies ({activeThread.replies.length})
          </h3>

          {activeThread.replies.length === 0 ? (
            <p className="rounded-sm border border-[#b58b42]/25 bg-[#1b1008]/80 px-4 py-6 text-center text-sm italic text-[#cbb691]">
              No replies yet — share the first thought below.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {activeThread.replies.map((r) => {
                const rHidden = r.spoiler && !revealedSpoilers[r.id];
                return (
                  <li
                    key={r.id}
                    className="rounded-sm border border-[#b58b42]/30 bg-[#1c1009]/92 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="flex flex-wrap items-center gap-2 text-xs text-[#cbb691]">
                        <strong className="font-semibold text-[#f2dfb6]">
                          {r.author}
                        </strong>
                        {r.role && (
                          <span className="rounded-full border border-[#c9a45c]/45 bg-[#321e11] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#e7ca88]">
                            {r.role}
                          </span>
                        )}
                        <span>· {formatRelativeTime(r.createdAt)}</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        {r.spoiler && (
                          <button
                            type="button"
                            onClick={() => toggleReveal(r.id)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#c9a45c]/50 px-2.5 py-0.5 text-[11px] font-semibold text-[#ebd093]"
                          >
                            {rHidden ? "Reveal spoiler" : "Hide spoiler"}
                          </button>
                        )}
                        {enableReportButton && (
                          <button
                            type="button"
                            disabled={Boolean(r.reported)}
                            onClick={() =>
                              toggleReportReply(activeThread.id, r.id)
                            }
                            className="inline-flex items-center gap-1 rounded-full border border-[#b58b42]/40 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#d9c5a0] hover:border-[#e08b7d] hover:text-[#f2bfb5] disabled:opacity-70"
                          >
                            <Flag className="h-2.5 w-2.5" aria-hidden="true" />
                            {r.reported ? "Reported (demo)" : "Report"}
                          </button>
                        )}
                      </div>
                    </div>
                    <p
                      className={`mt-2 text-sm leading-relaxed text-[#f0e2c6] ${
                        rHidden ? "select-none blur-sm" : ""
                      }`}
                    >
                      {r.body}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Add reply form */}
          <form
            onSubmit={handleAddReply}
            className="space-y-3 rounded-sm border border-[#b58b42]/40 bg-[#22130b]/95 p-4 sm:p-5"
          >
            <p className="font-serif-display text-base font-semibold text-[#f5e7c8]">
              Write a reply
            </p>
            <div className="flex flex-wrap gap-3">
              <input
                type="text"
                value={replyAuthor}
                onChange={(e) => setReplyAuthor(e.target.value)}
                placeholder="Your name (optional)"
                className="w-full max-w-xs rounded-[2px] border border-[#b58b42]/45 bg-[#120a05] px-3 py-2 text-sm text-[#f3e6cb] placeholder-[#9c8460] outline-none focus:border-[#ebd093]"
              />
              {enableRolePicker && (
                <select
                  aria-label="Your role"
                  value={replyRole}
                  onChange={(e) => setReplyRole(e.target.value as PosterRole)}
                  className="rounded-[2px] border border-[#b58b42]/45 bg-[#120a05] px-3 py-2 text-sm text-[#f3e6cb] outline-none focus:border-[#ebd093]"
                >
                  <option value="Author">Author</option>
                  <option value="Writing coach">Writing coach</option>
                </select>
              )}
            </div>
            <textarea
              value={replyBody}
              onChange={(e) => setReplyBody(e.target.value)}
              rows={3}
              placeholder="Add your thoughts to the conversation…"
              className="w-full rounded-[2px] border border-[#b58b42]/45 bg-[#120a05] px-3 py-2 text-sm text-[#f3e6cb] placeholder-[#9c8460] outline-none focus:border-[#ebd093]"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-[#d9c5a0]">
                <input
                  type="checkbox"
                  checked={replySpoiler}
                  onChange={(e) => setReplySpoiler(e.target.checked)}
                />
                Contains spoilers (hidden until tapped)
              </label>
              <button
                type="submit"
                className="brass-plate min-h-[40px] rounded-[2px] px-4 py-1.5 text-xs font-bold uppercase tracking-wider"
              >
                Post reply
              </button>
            </div>
          </form>
        </section>
      </div>
    );
  }

  // THREAD LIST VIEW
  const mainFeed = (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#b58b42]/30 pb-4">
        <div>
          <h2 className="font-serif-display text-2xl font-semibold text-[#f5e7c8]">
            {enableRolePicker ? genreLabel : "Pinned Notes & Threads"}
          </h2>
          <p className="mt-0.5 text-xs text-[#cbb691]">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewForm((v) => !v)}
          className="brass-plate inline-flex min-h-[42px] items-center gap-1.5 rounded-[2px] px-4 py-2 text-xs font-bold uppercase tracking-wider"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {showNewForm ? "Close" : "Spill the Ink"}
        </button>
      </div>

      {showNewForm && (
        <form
          onSubmit={handleCreateThread}
          className="space-y-3 rounded-sm border border-[#b58b42]/45 bg-[#22130b]/95 p-5 shadow-lg"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#e6d5b2]">
                Thread title *
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Comfort reads for a rainy evening"
                className="w-full rounded-[2px] border border-[#b58b42]/45 bg-[#120a05] px-3 py-2 text-sm text-[#f3e6cb] placeholder-[#9c8460] outline-none focus:border-[#ebd093]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#e6d5b2]">
                Your name (optional)
              </label>
              <input
                type="text"
                value={newAuthor}
                onChange={(e) => setNewAuthor(e.target.value)}
                placeholder="Reader"
                className="w-full rounded-[2px] border border-[#b58b42]/45 bg-[#120a05] px-3 py-2 text-sm text-[#f3e6cb] placeholder-[#9c8460] outline-none focus:border-[#ebd093]"
              />
            </div>
          </div>

          {enableRolePicker && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#e6d5b2]">
                Your role
              </label>
              <select
                aria-label="Your role"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as PosterRole)}
                className="w-full max-w-xs rounded-[2px] border border-[#b58b42]/45 bg-[#120a05] px-3 py-2 text-sm text-[#f3e6cb] outline-none focus:border-[#ebd093]"
              >
                <option value="Author">Author</option>
                <option value="Writing coach">Writing coach</option>
              </select>
            </div>
          )}

          {!hideBookTag && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#e6d5b2]">
                Book tag (optional)
              </label>
              <input
                type="text"
                list={`books-${genreKey}`}
                value={newBookTag}
                onChange={(e) => setNewBookTag(e.target.value)}
                placeholder="Tag a book from this genre…"
                className="w-full rounded-[2px] border border-[#b58b42]/45 bg-[#120a05] px-3 py-2 text-sm text-[#f3e6cb] placeholder-[#9c8460] outline-none focus:border-[#ebd093]"
              />
              {availableBookTitles.length > 0 && (
                <datalist id={`books-${genreKey}`}>
                  {availableBookTitles.map((title) => (
                    <option key={title} value={title} />
                  ))}
                </datalist>
              )}
            </div>
          )}

          {isGenreNoticeboard && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#e6d5b2]">
                  Flair
                </label>
                <select
                  aria-label="Thread flair"
                  value={newFlair}
                  onChange={(e) => setNewFlair(e.target.value as ThreadFlair)}
                  className="w-full rounded-[2px] border border-[#b58b42]/45 bg-[#120a05] px-3 py-2 text-sm text-[#f3e6cb] outline-none focus:border-[#ebd093]"
                >
                  {THREAD_FLAIRS.map((fl) => (
                    <option key={fl} value={fl}>
                      {fl}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#e6d5b2]">
                  Spoiler up to chapter (optional)
                </label>
                <input
                  type="text"
                  value={newSpoilerChapter}
                  onChange={(e) => setNewSpoilerChapter(e.target.value)}
                  placeholder="e.g. 12"
                  className="w-full rounded-[2px] border border-[#b58b42]/45 bg-[#120a05] px-3 py-2 text-sm text-[#f3e6cb] placeholder-[#9c8460] outline-none focus:border-[#ebd093]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#e6d5b2]">
              Message *
            </label>
            <textarea
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              rows={3}
              placeholder="Share what you're thinking or ask fellow readers…"
              className="w-full rounded-[2px] border border-[#b58b42]/45 bg-[#120a05] px-3 py-2 text-sm text-[#f3e6cb] placeholder-[#9c8460] outline-none focus:border-[#ebd093]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-[#d9c5a0]">
              <input
                type="checkbox"
                checked={newSpoiler}
                onChange={(e) => setNewSpoiler(e.target.checked)}
              />
              Contains spoilers (hidden until tapped)
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                className="min-h-[40px] rounded-[2px] border border-[#b58b42]/45 px-3.5 text-xs font-semibold text-[#e6d5b2]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="brass-plate min-h-[40px] rounded-[2px] px-4 py-1.5 text-xs font-bold uppercase tracking-wider"
              >
                Publish thread
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Sort bar for Genre Communities: Hot, New, Most Discussed */}
      {isGenreNoticeboard && threads.length > 0 && (
        <div
          role="group"
          aria-label="Sort threads"
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#cbb691]">
            Sort:
          </span>
          {(
            [
              ["hot", "Hot"],
              ["new", "New"],
              ["discussed", "Most Discussed"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              aria-pressed={sortBy === val}
              onClick={() => setSortBy(val)}
              className={`min-h-[32px] rounded-full border px-3 py-0.5 text-xs font-semibold transition ${
                sortBy === val
                  ? "border-[#e4c580] bg-[#5c3618] text-[#fdf2da]"
                  : "border-[#b58b42]/35 bg-[#1e1109] text-[#d9c5a0] hover:border-[#c9a45c]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {threads.length === 0 ? (
        <div className="gc-parchment-card rounded-sm px-6 py-12 text-center">
          <span className="gc-pin" aria-hidden="true" />
          <MessageSquare
            className="mx-auto h-7 w-7 text-[#7a4b23]"
            aria-hidden="true"
          />
          <p className="mt-3 font-serif-display text-2xl font-semibold text-[#26180f]">
            Start the first conversation
          </p>
          <p className="mt-1.5 text-sm text-[#5c3e26]">
            {emptyMessage ||
              `Pin a note, ask a question, or tag a favourite book in ${genreLabel}.`}
          </p>
          {!showNewForm && (
            <button
              type="button"
              onClick={() => setShowNewForm(true)}
              className="brass-plate mt-5 min-h-[42px] rounded-[2px] px-5 py-2 text-xs font-bold uppercase tracking-wider"
            >
              Start a thread
            </button>
          )}
        </div>
      ) : (
        <ul className="space-y-4">
          {threads.map((t, i) => {
            const cover = findBookCover(t.bookTag);
            const tiltClass =
              isGenreNoticeboard
                ? i % 2 === 0
                  ? "sm:-rotate-[0.4deg]"
                  : "sm:rotate-[0.4deg]"
                : "";
            const spoilerLocked = t.spoiler && !revealedSpoilers[t.id];
            return (
              <li key={t.id}>
                <article
                  className={`gc-parchment-card group flex w-full gap-3.5 rounded-sm p-4 pt-5 text-left ${tiltClass}`}
                >
                  <span className="gc-pin" aria-hidden="true" />
                  {/* Book cover thumbnail on tagged posts */}
                  {cover && (
                    <img
                      src={cover}
                      alt=""
                      className="hidden aspect-[2/3] h-auto w-[48px] shrink-0 self-start rounded-[2px] border border-[#5c3f1e]/35 object-cover shadow-md sm:block"
                    />
                  )}
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {t.flair && (
                        <span
                          className="gc-wax-seal"
                          style={{ background: mood.sealColor }}
                        >
                          {t.flair}
                        </span>
                      )}
                      {t.isSample && (
                        <span className="rounded-full border border-[#7c5226]/45 bg-[#dfd0ad] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#4d3218]">
                          Sample
                        </span>
                      )}
                      {t.bookTag && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#7c5226]/35 bg-[#e6d1a5] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#3d2511]">
                          <BookOpen className="h-3 w-3" aria-hidden="true" />
                          {t.bookTag}
                        </span>
                      )}
                      {t.spoiler && (
                        <span className="rounded-full border border-[#7a252e]/50 bg-[#f6dfd8] px-2 py-0.5 text-[10px] font-semibold text-[#6e1f28]">
                          Spoiler
                          {t.spoilerUpToChapter
                            ? ` · up to Ch. ${t.spoilerUpToChapter}`
                            : ""}
                        </span>
                      )}
                      {t.role && (
                        <span className="rounded-full border border-[#7c5226]/40 bg-[#4a2b18] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#f5e3be]">
                          {t.role}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveThreadId(t.id)}
                      className="block w-full text-left"
                    >
                      <h3 className="font-serif-display text-xl font-bold leading-snug text-[#26180f] group-hover:text-[#6d2028]">
                        {t.title}
                      </h3>
                    </button>

                    {isGenreNoticeboard && (
                      <div className="text-xs leading-relaxed text-[#4f3420]">
                        <p className={spoilerLocked ? "select-none blur-sm" : "line-clamp-2"}>
                          {t.body}
                        </p>
                        {t.spoiler && (
                          <button
                            type="button"
                            onClick={() => toggleReveal(t.id)}
                            className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#6d2028] underline"
                          >
                            {spoilerLocked ? "Tap to reveal spoiler" : "Hide spoiler"}
                          </button>
                        )}
                      </div>
                    )}

                    {/* Meta + Candle upvote + Reactions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#593c24]">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            aria-hidden="true"
                            className="flex h-6 w-6 items-center justify-center rounded-full border border-[#c9a45c]/60 bg-[#3a2013] font-serif-display text-[10px] font-semibold text-[#f7ecd2]"
                          >
                            {getAvatarInitials(t.author)}
                          </span>
                          <span className="font-semibold text-[#2d1b0f]">
                            {t.author}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {formatRelativeTime(t.createdAt)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveThreadId(t.id)}
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          <MessageSquare className="h-3 w-3" aria-hidden="true" />
                          {t.replies.length}{" "}
                          {t.replies.length === 1 ? "reply" : "replies"}
                        </button>
                      </div>

                      {isGenreNoticeboard && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            aria-label="Light a candle"
                            aria-pressed={Boolean(t.myCandle)}
                            onClick={() => toggleCandle(t.id)}
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                              t.myCandle
                                ? "border-[#b87b1e] bg-[#5a3512] text-[#fce7ad] shadow-[0_0_10px_rgba(244,188,76,0.45)]"
                                : "border-[#7c5226]/35 bg-[#e9d8b4] text-[#3d2511] hover:border-[#8f5e28]"
                            }`}
                          >
                            <Flame
                              className={`h-3 w-3 ${
                                t.myCandle
                                  ? "fill-[#f5be4f] text-[#fce29a]"
                                  : "text-[#8a5d24]"
                              }`}
                              aria-hidden="true"
                            />
                            {t.candles || 0}
                          </button>

                          {THREAD_REACTIONS.map((rx) => {
                            const active = (t.myReactions || []).includes(rx.key);
                            const count = t.reactions?.[rx.key] || 0;
                            return (
                              <button
                                key={rx.key}
                                type="button"
                                aria-pressed={active}
                                onClick={() => toggleReaction(t.id, rx.key)}
                                className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold transition ${
                                  active
                                    ? "border-[#6d1f28] bg-[#6d1f28] text-[#fdf2e6]"
                                    : "border-[#7c5226]/30 bg-[#ede0c2] text-[#4d3218] hover:border-[#7c5226]"
                                }`}
                              >
                                {rx.label}
                                {count > 0 ? ` ${count}` : ""}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  if (!isGenreNoticeboard) {
    return <div className="mx-auto max-w-4xl px-3 pb-16 sm:px-6">{mainFeed}</div>;
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-6 px-3 pb-16 sm:px-6">
      {/* Genre Mood Banner */}
      <header
        className="gc-banner rounded-sm px-5 py-6 sm:px-8 sm:py-7"
        style={{ background: mood.gradient }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 right-10 h-44 w-44 rounded-full blur-3xl"
          style={{ background: mood.glow }}
        />
        <p
          className="relative text-[11px] font-semibold uppercase tracking-[0.22em]"
          style={{ color: mood.accent }}
        >
          {mood.boardName}
        </p>
        <h2 className="relative mt-1 font-serif-display text-3xl font-semibold text-[#f7ecd2] sm:text-4xl">
          {genreLabel} Community
        </h2>
        <p className="relative mt-1.5 max-w-2xl text-sm leading-relaxed text-[#e4d3b3]">
          {mood.tagline}
        </p>
      </header>

      {/* Desktop 3-column noticeboard / Mobile 1-column */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[235px_minmax(0,1fr)_255px]">
        {/* Left rail: Rankings & Hidden Gems */}
        <aside aria-label="Rankings" className="space-y-4">
          <GenreMostLovedCard
            genreKey={genreKey}
            genreLabel={genreLabel}
            availableBooks={availableBooks}
          />
          <GenreMostTalkedCard
            threads={threads}
            onSelectThread={(id) => setActiveThreadId(id)}
          />
          <GenreHiddenGemsCard genreKey={genreKey} />
        </aside>

        {/* Centre: Pinned parchment thread feed */}
        <section aria-label="Thread feed">{mainFeed}</section>

        {/* Right rail: Polls & Recommendations */}
        <aside aria-label="Polls and recommendations" className="space-y-4">
          <GenrePollsCard genreKey={genreKey} genreLabel={genreLabel} />
          <GenreTryThisCard genreKey={genreKey} genreLabel={genreLabel} />
        </aside>
      </div>
    </div>
  );
}
