"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, MessageSquare, Plus, Users } from "lucide-react";
import {
  ensureBookRecord,
  getBookRecord,
  loadLibraryStore,
  saveLibraryStore,
  type DiscussionThread,
  type LibraryStoreData,
} from "@/lib/library-store";
import {
  SUMMER_OF_SEVENTEEN_BOOK,
  safeAssetOrHttpUrl,
} from "@/lib/summer-of-seventeen";
import type { Book } from "@/lib/types";

export default function CommunityPage() {
  const [store, setStore] = useState<LibraryStoreData | null>(null);
  const [activeGenre, setActiveGenre] = useState<string>("All");
  const [activeBookKey, setActiveBookKey] = useState<string | null>(
    SUMMER_OF_SEVENTEEN_BOOK.open_library_key
  );
  const [revealedSpoilers, setRevealedSpoilers] = useState<
    Record<string, boolean>
  >({});

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [body, setBody] = useState("");
  const [isSpoiler, setIsSpoiler] = useState(false);

  useEffect(() => {
    const loaded = loadLibraryStore();
    const ensured = ensureBookRecord(loaded, SUMMER_OF_SEVENTEEN_BOOK);
    setStore(ensured);
    saveLibraryStore(ensured);
  }, []);

  const allBooks: Book[] = useMemo(() => {
    if (!store) return [SUMMER_OF_SEVENTEEN_BOOK];
    const seen = new Set<string>();
    const list: Book[] = [];
    for (const b of [SUMMER_OF_SEVENTEEN_BOOK, ...store.books]) {
      if (!seen.has(b.open_library_key)) {
        seen.add(b.open_library_key);
        list.push(b);
      }
    }
    return list;
  }, [store]);

  const genres = useMemo(() => {
    const set = new Set<string>(["All"]);
    for (const b of allBooks) {
      if (b.metadata?.genre) set.add(b.metadata.genre);
    }
    return Array.from(set);
  }, [allBooks]);

  const filteredBooks = useMemo(() => {
    if (activeGenre === "All") return allBooks;
    return allBooks.filter((b) => b.metadata?.genre === activeGenre);
  }, [allBooks, activeGenre]);

  const activeBook =
    allBooks.find((b) => b.open_library_key === activeBookKey) ||
    filteredBooks[0] ||
    null;

  const activeRecord =
    store && activeBook ? getBookRecord(store, activeBook) : null;

  const realThreads = (activeRecord?.threads || []).filter((t) => !t.isSample);

  const handlePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!store || !activeBook || !activeRecord) return;
    if (!title.trim() || !body.trim()) return;
    const newThread: DiscussionThread = {
      id: `ct-${Date.now()}`,
      title: title.trim(),
      author: author.trim() || "Reader",
      body: body.trim(),
      upvotes: 0,
      spoiler: isSpoiler,
      createdAt: new Date().toISOString(),
      replies: [],
    };
    const next: LibraryStoreData = {
      ...store,
      records: {
        ...store.records,
        [activeBook.open_library_key]: {
          ...activeRecord,
          threads: [newThread, ...activeRecord.threads],
        },
      },
    };
    setStore(next);
    saveLibraryStore(next);
    setTitle("");
    setAuthor("");
    setBody("");
    setIsSpoiler(false);
    setShowForm(false);
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 pb-16 pt-6 sm:px-6">
      <div className="border-b border-[var(--border)] pb-5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Library
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-2.5">
          <h1 className="inline-flex items-center gap-2.5 font-serif-display text-3xl font-semibold text-[var(--ink)]">
            <Users className="h-6 w-6 text-[var(--plum)]" aria-hidden="true" />
            Community
          </h1>
          <span className="rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
            Browser storage
          </span>
        </div>
        <p className="mt-1.5 max-w-2xl text-sm text-[var(--ink-muted)]">
          Choose a genre, step into a book’s room, and share what you felt.
          Spoilers stay hidden until you tap to reveal them.
        </p>

        {/* Genre filter pills */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {genres.map((g) => {
            const active = activeGenre === g;
            return (
              <button
                key={g}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveGenre(g)}
                className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition ${
                  active
                    ? "border-[var(--plum)] bg-[var(--plum)] text-[#FAF7F1]"
                    : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--ink-muted)] hover:border-[var(--border-strong)]"
                }`}
              >
                {g}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
        {/* Room list (one room per book) */}
        <aside aria-label="Book rooms" className="space-y-2">
          <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-faint)]">
            Book Rooms ({filteredBooks.length})
          </p>
          <ul className="space-y-1.5">
            {filteredBooks.map((b) => {
              const selected = activeBook?.open_library_key === b.open_library_key;
              const cover = safeAssetOrHttpUrl(b.cover_url);
              const count = store
                ? getBookRecord(store, b).threads.filter((t) => !t.isSample)
                    .length
                : 0;
              return (
                <li key={b.open_library_key}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveBookKey(b.open_library_key);
                      setShowForm(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-sm border p-2.5 text-left transition ${
                      selected
                        ? "border-[var(--plum)] bg-[var(--surface)] shadow-sm"
                        : "border-[var(--border)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {cover ? (
                      <img
                        src={cover}
                        alt=""
                        className="aspect-[2/3] h-auto w-9 shrink-0 rounded-[2px] object-cover"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex aspect-[2/3] w-9 shrink-0 items-center justify-center rounded-[2px] bg-[var(--plum)] font-serif-display text-[10px] font-semibold text-[#FAF7F1]"
                      >
                        {b.title.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-serif-display text-sm font-semibold text-[var(--ink)]">
                        {b.title}
                      </span>
                      <span className="block truncate text-[11px] italic text-[var(--ink-muted)]">
                        {b.author} · {count} {count === 1 ? "post" : "posts"}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Active book's discussion room */}
        <section
          aria-label={activeBook ? `${activeBook.title} room` : "Book room"}
          className="space-y-4"
        >
          {activeBook ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-5 shadow-sm">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[var(--plum)]">
                    {activeBook.metadata?.genre || "General"}
                  </p>
                  <h2 className="mt-0.5 font-serif-display text-2xl font-semibold text-[var(--ink)]">
                    {activeBook.title}
                  </h2>
                  <p className="text-xs italic text-[var(--ink-muted)]">
                    by {activeBook.author}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/?book=${encodeURIComponent(activeBook.open_library_key)}`}
                    className="inline-flex min-h-[38px] items-center rounded-sm border border-[var(--border-strong)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface)]"
                  >
                    Open book
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShowForm((v) => !v)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm bg-[var(--plum)] px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F1] hover:opacity-90"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    {showForm ? "Close" : "Start a discussion"}
                  </button>
                </div>
              </div>

              {showForm && (
                <form
                  onSubmit={handlePost}
                  className="space-y-3 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 shadow-sm"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Topic *"
                      className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                    />
                    <input
                      type="text"
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      placeholder="Your name (optional)"
                      className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                    />
                  </div>
                  <textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    rows={3}
                    placeholder="Share a thought, feeling, or question…"
                    className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                  />
                  <label className="inline-flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                    <input
                      type="checkbox"
                      checked={isSpoiler}
                      onChange={(e) => setIsSpoiler(e.target.checked)}
                    />
                    Contains spoilers (hide until tapped)
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="rounded-sm bg-[var(--plum)] px-4 py-2 text-xs font-semibold text-[#FAF7F1]"
                    >
                      Post
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowForm(false)}
                      className="rounded-sm border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold text-[var(--ink-muted)]"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {realThreads.length === 0 ? (
                <div className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] px-6 py-12 text-center">
                  <MessageSquare
                    className="mx-auto h-6 w-6 text-[var(--ink-faint)]"
                    aria-hidden="true"
                  />
                  <p className="mt-2 font-serif-display text-lg text-[var(--ink)]">
                    This room is quiet for now
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    Be the first to share what you felt while reading{" "}
                    <em>{activeBook.title}</em>.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {realThreads.map((t) => {
                    const hidden = t.spoiler && !revealedSpoilers[t.id];
                    return (
                      <li
                        key={t.id}
                        className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-4 shadow-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-serif-display text-lg font-semibold text-[var(--ink)]">
                            {t.title}
                          </h3>
                          {t.spoiler && (
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedSpoilers((p) => ({
                                  ...p,
                                  [t.id]: !p[t.id],
                                }))
                              }
                              className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--plum)]"
                            >
                              {hidden ? (
                                <>
                                  <Eye className="h-3 w-3" aria-hidden="true" />
                                  Tap to reveal spoiler
                                </>
                              ) : (
                                <>
                                  <EyeOff className="h-3 w-3" aria-hidden="true" />
                                  Hide spoiler
                                </>
                              )}
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] text-[var(--ink-faint)]">
                          {t.author} ·{" "}
                          {new Date(t.createdAt).toLocaleDateString()}
                        </p>
                        <p
                          className={`mt-2 text-sm leading-relaxed text-[var(--ink)] ${
                            hidden ? "select-none blur-sm" : ""
                          }`}
                        >
                          {t.body}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          ) : (
            <p className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-8 text-center text-sm text-[var(--ink-muted)]">
              No rooms in this genre yet.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
