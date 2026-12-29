"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Eye,
  EyeOff,
  Flag,
  MessageSquare,
  Plus,
} from "lucide-react";
import {
  formatRelativeTime,
  loadGenreCommunityStore,
  normalizeGenreKey,
  saveGenreCommunityStore,
  type GenreCommunityStoreData,
  type GenreReply,
  type GenreThread,
  type PosterRole,
} from "@/lib/genre-community-store";

export function GenreCommunityPanel({
  genreLabel,
  availableBookTitles = [],
  storageKeyOverride,
  subtitle = "Discussions saved in your browser. Spoilers stay hidden until tapped.",
  emptyMessage,
  enableRolePicker = false,
  enableReportButton = false,
  hideBookTag = false,
}: {
  genreLabel: string;
  availableBookTitles?: string[];
  storageKeyOverride?: string;
  subtitle?: string;
  emptyMessage?: string;
  enableRolePicker?: boolean;
  enableReportButton?: boolean;
  hideBookTag?: boolean;
}) {
  const genreKey = storageKeyOverride || normalizeGenreKey(genreLabel);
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
  const [newBody, setNewBody] = useState("");
  const [newSpoiler, setNewSpoiler] = useState(false);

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

  const threads = (store[genreKey] || []).slice().sort((a, b) =>
    (b.latestActivityAt || b.createdAt).localeCompare(
      a.latestActivityAt || a.createdAt
    )
  );

  const activeThread = threads.find((t) => t.id === activeThreadId) || null;

  const updateGenreThreads = (nextThreads: GenreThread[]) => {
    const nextStore: GenreCommunityStoreData = {
      ...store,
      [genreKey]: nextThreads,
    };
    setStore(nextStore);
    saveGenreCommunityStore(nextStore);
  };

  const handleCreateThread = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) return;
    const now = new Date().toISOString();
    const created: GenreThread = {
      id: `gt-${Date.now()}`,
      genreKey,
      title: newTitle.trim(),
      author: newAuthor.trim() || (enableRolePicker ? newRole : "Reader"),
      role: enableRolePicker ? newRole : undefined,
      body: newBody.trim(),
      bookTag: hideBookTag ? undefined : newBookTag.trim() || undefined,
      spoiler: newSpoiler,
      createdAt: now,
      latestActivityAt: now,
      replies: [],
    };
    updateGenreThreads([created, ...(store[genreKey] || [])]);
    setNewTitle("");
    setNewAuthor("");
    setNewBookTag("");
    setNewBody("");
    setNewSpoiler(false);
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
    const nextThreads = (store[genreKey] || []).map((t) =>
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
  return (
    <div className="mx-auto max-w-4xl space-y-5 px-3 pb-16 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#b58b42]/30 pb-4">
        <div>
          <h2 className="font-serif-display text-2xl font-semibold text-[#f5e7c8]">
            {enableRolePicker ? genreLabel : `${genreLabel} Community`}
          </h2>
          <p className="mt-0.5 text-xs text-[#cbb691]">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewForm((v) => !v)}
          className="brass-plate inline-flex min-h-[42px] items-center gap-1.5 rounded-[2px] px-4 py-2 text-xs font-bold uppercase tracking-wider"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {showNewForm ? "Close" : "Start a thread"}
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

      {threads.length === 0 ? (
        <div className="rounded-sm border border-[#b58b42]/35 bg-[#1d1109]/90 px-6 py-14 text-center">
          <MessageSquare
            className="mx-auto h-7 w-7 text-[#d4b168]/80"
            aria-hidden="true"
          />
          <p className="mt-3 font-serif-display text-2xl text-[#f5e7c8]">
            Start the first conversation
          </p>
          <p className="mt-1.5 text-sm text-[#cbb691]">
            {emptyMessage ||
              `Share a thought, ask a question, or tag a favourite book in ${genreLabel}.`}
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
        <ul className="space-y-3">
          {threads.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => setActiveThreadId(t.id)}
                className="group flex w-full flex-col gap-2 rounded-sm border border-[#b58b42]/35 bg-[#1f1209]/95 p-4 text-left shadow-sm transition hover:border-[#e4c580]/70 hover:bg-[#2a180d]"
              >
                <div className="flex flex-wrap items-center gap-2">
                  {t.bookTag && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#c9a45c]/45 bg-[#331e11] px-2.5 py-0.5 text-[10.5px] font-medium text-[#e7ca88]">
                      <BookOpen className="h-3 w-3" aria-hidden="true" />
                      {t.bookTag}
                    </span>
                  )}
                  {t.spoiler && (
                    <span className="rounded-full border border-amber-500/45 bg-amber-950/50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-200">
                      Spoiler
                    </span>
                  )}
                </div>

                <h3 className="font-serif-display text-xl font-semibold text-[#f7ecd2] group-hover:text-[#ebd093]">
                  {t.title}
                </h3>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#cbb691]">
                  <span className="font-medium text-[#f2dfb6]">{t.author}</span>
                  {t.role && (
                    <span className="rounded-full border border-[#c9a45c]/45 bg-[#321e11] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#e7ca88]">
                      {t.role}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    Posted {formatRelativeTime(t.createdAt)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="h-3 w-3" aria-hidden="true" />
                    {t.replies.length}{" "}
                    {t.replies.length === 1 ? "reply" : "replies"}
                  </span>
                  <span>
                    Latest: {formatRelativeTime(t.latestActivityAt || t.createdAt)}
                  </span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
