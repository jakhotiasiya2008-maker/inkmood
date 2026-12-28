"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  ExternalLink,
  Eye,
  EyeOff,
  MessageSquare,
  Plus,
  Star,
  Users,
} from "lucide-react";
import {
  getAuthorInitials,
  loadAuthorStore,
  type AuthorProfile,
} from "@/lib/author-store";
import {
  ensureBookRecord,
  getBookRecord,
  loadLibraryStore,
  safeExternalHttpUrl,
  saveLibraryStore,
  type BookRecord,
  type BookReview,
  type DiscussionThread,
  type LibraryStoreData,
  type ReadingShelfStatus,
} from "@/lib/library-store";
import {
  SUMMER_OF_SEVENTEEN_BOOK,
  SUMMER_OF_SEVENTEEN_KEY,
  renderAsteriskItalics,
  safeAssetOrHttpUrl,
} from "@/lib/summer-of-seventeen";
import type { Book } from "@/lib/types";

export default function BookDetailPage() {
  const params = useParams<{ key: string }>();
  const router = useRouter();
  const bookKey = decodeURIComponent(params?.key || "");

  const [store, setStore] = useState<LibraryStoreData | null>(null);
  const [authorProfile, setAuthorProfile] = useState<AuthorProfile | null>(null);
  const [coverFailed, setCoverFailed] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);

  // Forms collapsed by default
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewAuthor, setReviewAuthor] = useState("");
  const [reviewBody, setReviewBody] = useState("");
  const [reviewSpoiler, setReviewSpoiler] = useState(false);
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<string, boolean>>({});

  const [showThreadForm, setShowThreadForm] = useState(false);
  const [threadTitle, setThreadTitle] = useState("");
  const [threadAuthor, setThreadAuthor] = useState("");
  const [threadBody, setThreadBody] = useState("");
  const [threadSpoiler, setThreadSpoiler] = useState(false);

  const [showPostForm, setShowPostForm] = useState(false);
  const [postAuthor, setPostAuthor] = useState("");
  const [postBody, setPostBody] = useState("");

  useEffect(() => {
    const loaded = loadLibraryStore();
    setStore(loaded);

    const foundBook =
      bookKey === SUMMER_OF_SEVENTEEN_KEY
        ? SUMMER_OF_SEVENTEEN_BOOK
        : loaded.books.find((b) => b.open_library_key === bookKey) || null;

    if (foundBook?.metadata?.author_slug) {
      const aStore = loadAuthorStore();
      setAuthorProfile(
        aStore.authors.find((a) => a.id === foundBook.metadata.author_slug) ||
          null
      );
    }
  }, [bookKey]);

  // Escape goes back cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (window.history.length > 1) {
          router.back();
        } else {
          router.push("/");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  const book: Book | null = useMemo(() => {
    if (bookKey === SUMMER_OF_SEVENTEEN_KEY) return SUMMER_OF_SEVENTEEN_BOOK;
    return store?.books.find((b) => b.open_library_key === bookKey) || null;
  }, [bookKey, store]);

  const record: BookRecord | null = useMemo(() => {
    if (!store || !book) return null;
    return getBookRecord(store, book);
  }, [store, book]);

  const patchRecord = (patch: Partial<BookRecord>) => {
    if (!store || !book) return;
    const ensured = ensureBookRecord(store, book);
    const current = getBookRecord(ensured, book);
    const next: LibraryStoreData = {
      ...ensured,
      records: {
        ...ensured.records,
        [book.open_library_key]: { ...current, ...patch },
      },
    };
    setStore(next);
    saveLibraryStore(next);
  };

  const handleSetStatus = (status: ReadingShelfStatus) => {
    patchRecord({ status, dnf: false });
  };

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!record || !reviewBody.trim()) return;
    const newReview: BookReview = {
      id: `rev-${Date.now()}`,
      author: reviewAuthor.trim() || "Reader",
      rating: reviewRating,
      body: reviewBody.trim(),
      spoiler: reviewSpoiler,
      createdAt: new Date().toISOString(),
    };
    patchRecord({ reviews: [newReview, ...record.reviews] });
    setReviewRating(0);
    setReviewAuthor("");
    setReviewBody("");
    setReviewSpoiler(false);
    setShowReviewForm(false);
  };

  const handleAddThread = (e: React.FormEvent) => {
    e.preventDefault();
    if (!record || !threadTitle.trim() || !threadBody.trim()) return;
    const newThread: DiscussionThread = {
      id: `thr-${Date.now()}`,
      title: threadTitle.trim(),
      author: threadAuthor.trim() || "Reader",
      body: threadBody.trim(),
      upvotes: 0,
      spoiler: threadSpoiler,
      createdAt: new Date().toISOString(),
      replies: [],
    };
    patchRecord({ threads: [newThread, ...record.threads] });
    setThreadTitle("");
    setThreadAuthor("");
    setThreadBody("");
    setThreadSpoiler(false);
    setShowThreadForm(false);
  };

  const handleAddPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!record || !postBody.trim()) return;
    const existing = record.chat || [];
    patchRecord({
      chat: [
        {
          id: `post-${Date.now()}`,
          author: postAuthor.trim() || "Reader",
          body: postBody.trim(),
          createdAt: new Date().toISOString(),
        },
        ...existing,
      ],
    });
    setPostAuthor("");
    setPostBody("");
    setShowPostForm(false);
  };

  if (!store) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-[var(--ink-muted)]">
        Loading book page…
      </main>
    );
  }

  if (!book || !record) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="font-serif-display text-2xl font-semibold text-[var(--ink)]">
          Book not found
        </h1>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--plum)] underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Library
        </Link>
      </main>
    );
  }

  const coverSrc = coverFailed ? null : safeAssetOrHttpUrl(book.cover_url);
  const authorPhoto = photoFailed
    ? null
    : safeAssetOrHttpUrl(authorProfile?.photoUrl);

  const websiteUrl = safeExternalHttpUrl(book.metadata?.website_url);
  const amazonUrl = safeExternalHttpUrl(
    record.amazonUrl || book.metadata?.amazon_url
  );
  const goodreadsUrl = safeExternalHttpUrl(
    record.goodreadsUrl || book.metadata?.goodreads_url
  );
  const namyaSetuUrl = safeExternalHttpUrl(book.metadata?.namya_setu_url);

  // Real ratings only — never invent ratings or reviews
  const realReviews = record.reviews.filter((r) => !r.isSample);
  const ratedReviews = realReviews.filter((r) => r.rating > 0);
  const avgRating =
    ratedReviews.length > 0
      ? (
          ratedReviews.reduce((acc, r) => acc + r.rating, 0) /
          ratedReviews.length
        ).toFixed(1)
      : null;

  const realThreads = record.threads.filter((t) => !t.isSample);
  const realPosts = (record.chat || []).filter((p) => !p.isSample);

  const descriptionText =
    book.metadata?.description || record.readerSummary || "";
  const descriptionParas = descriptionText
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <main className="mx-auto max-w-5xl space-y-10 px-4 pb-20 pt-6 sm:px-6">
      {/* Top navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)] transition hover:text-[var(--ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to shelves
        </Link>
        <span className="text-[11px] text-[var(--ink-faint)]">
          Press <kbd className="rounded border border-[var(--border)] px-1 py-0.5 text-[10px]">Esc</kbd> to go back
        </span>
      </div>

      {/* HERO: Large uncropped cover LEFT; title, author, Want to read & buy links RIGHT */}
      <section className="grid grid-cols-1 items-start gap-8 rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-sm md:grid-cols-[minmax(240px,320px)_1fr] md:p-8">
        {/* Left: Full uncropped cover */}
        <div className="mx-auto w-full max-w-[300px] md:mx-0">
          {coverSrc ? (
            <img
              src={coverSrc}
              alt={`${book.title} cover`}
              onError={() => setCoverFailed(true)}
              className="mx-auto h-auto max-h-[460px] w-full rounded-[3px] object-contain shadow-[0_18px_38px_rgba(32,16,8,0.28)]"
            />
          ) : (
            <div className="flex aspect-[2/3] w-full flex-col items-center justify-center rounded-[3px] border border-[var(--border-strong)] bg-[#3a2216] p-6 text-center text-[#f5e7c8] shadow-lg">
              <p className="font-serif-display text-2xl font-semibold">
                {book.title}
              </p>
              <p className="mt-2 text-sm italic text-[#d9c5a0]">
                {book.author}
              </p>
            </div>
          )}
        </div>

        {/* Right: Title, Author, Status & Links */}
        <div className="flex flex-col space-y-5">
          <div>
            {book.metadata?.genre && (
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--plum)]">
                {book.metadata.genre}
              </p>
            )}
            <h1 className="mt-1.5 font-serif-display text-3xl font-semibold leading-tight text-[var(--ink)] sm:text-4xl">
              {book.title}
            </h1>
            <p className="mt-1.5 text-base italic text-[var(--ink-muted)]">
              by{" "}
              {book.metadata?.author_slug ? (
                <Link
                  href={`/authors/${book.metadata.author_slug}`}
                  className="font-semibold not-italic text-[var(--ink)] underline decoration-[var(--plum)]/50 underline-offset-4 hover:text-[var(--plum)]"
                >
                  {book.author}
                </Link>
              ) : (
                <span className="font-semibold not-italic text-[var(--ink)]">
                  {book.author}
                </span>
              )}
            </p>
            {(book.metadata?.format || book.metadata?.isbn) && (
              <p className="mt-2 text-xs text-[var(--ink-faint)]">
                {[
                  book.metadata?.format,
                  book.metadata?.isbn ? `ISBN ${book.metadata.isbn}` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
          </div>

          {/* Reading Status — prominent Want to read button + other shelves */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => handleSetStatus("want_to_read")}
              aria-pressed={!record.dnf && record.status === "want_to_read"}
              className={`inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-sm px-6 py-2.5 text-sm font-semibold transition sm:w-auto ${
                !record.dnf && record.status === "want_to_read"
                  ? "bg-[var(--plum)] text-[#FAF7F1] shadow-sm"
                  : "border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] hover:opacity-90"
              }`}
            >
              <Bookmark className="h-4 w-4" aria-hidden="true" />
              {!record.dnf && record.status === "want_to_read"
                ? "On Want to Read shelf"
                : "Want to read"}
            </button>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["reading", "Add to Reading"],
                  ["paused", "Paused"],
                  ["finished", "Finished"],
                ] as Array<[ReadingShelfStatus, string]>
              ).map(([val, label]) => {
                const active = !record.dnf && record.status === val;
                return (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSetStatus(val)}
                    className={`rounded-sm border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "border-[var(--plum)] bg-[var(--plum)] text-[#FAF7F1]"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {val === "reading" && active ? "Reading" : label}
                  </button>
                );
              })}
              {store.books.some(
                (b) => b.open_library_key === book.open_library_key
              ) && (
                <button
                  type="button"
                  onClick={() => {
                    const nextBooks = store.books.filter(
                      (b) => b.open_library_key !== book.open_library_key
                    );
                    const nextRecords = { ...store.records };
                    delete nextRecords[book.open_library_key];
                    const next = { books: nextBooks, records: nextRecords };
                    setStore(next);
                    saveLibraryStore(next);
                  }}
                  className="rounded-sm border border-red-700/35 bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          {/* Buy & External Links */}
          {(websiteUrl || amazonUrl || goodreadsUrl || namyaSetuUrl) && (
            <div className="space-y-2 border-t border-[var(--border)] pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-faint)]">
                Where to find it
              </p>
              <div className="flex flex-wrap gap-2">
                {websiteUrl && (
                  <a
                    href={websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-sm bg-[var(--plum)] px-4 py-2 text-xs font-semibold text-[#FAF7F1] shadow-sm transition hover:opacity-90"
                  >
                    Visit book website
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
                {amazonUrl && (
                  <a
                    href={amazonUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--ink)] transition hover:opacity-85"
                  >
                    Get on Amazon
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
                {goodreadsUrl && (
                  <a
                    href={goodreadsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--ink)] transition hover:opacity-85"
                  >
                    View on Goodreads
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
                {namyaSetuUrl && (
                  <a
                    href={namyaSetuUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--ink)] transition hover:opacity-85"
                  >
                    View on Namya Setu
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Description */}
      <section aria-labelledby="book-desc-heading" className="space-y-3">
        <h2
          id="book-desc-heading"
          className="border-b border-[var(--border)] pb-2 font-serif-display text-2xl font-semibold text-[var(--ink)]"
        >
          About this book
        </h2>
        {descriptionParas.length === 0 ? (
          <p className="text-sm italic text-[var(--ink-muted)]">
            No description added yet.
          </p>
        ) : (
          <div className="max-w-3xl space-y-3.5 text-[15.5px] leading-relaxed text-[var(--ink)]">
            {descriptionParas.map((p, idx) => (
              <p key={idx}>{renderAsteriskItalics(p)}</p>
            ))}
          </div>
        )}
      </section>

      {/* Author Card */}
      {authorProfile && (
        <section
          aria-labelledby="author-card-heading"
          className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-sm"
        >
          <p
            id="author-card-heading"
            className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--plum)]"
          >
            About the author
          </p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            {authorPhoto ? (
              <img
                src={authorPhoto}
                alt={authorProfile.name}
                onError={() => setPhotoFailed(true)}
                className="h-20 w-20 shrink-0 rounded-full border border-[var(--border-strong)] object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--plum)] font-serif-display text-2xl font-semibold text-[#FAF7F1]"
              >
                {getAuthorInitials(authorProfile.name)}
              </div>
            )}
            <div className="min-w-0 flex-1 space-y-2">
              <Link
                href={`/authors/${authorProfile.id}`}
                className="font-serif-display text-2xl font-semibold text-[var(--ink)] hover:underline"
              >
                {authorProfile.name}
              </Link>
              <div className="space-y-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                {authorProfile.bio.split(/\n\n+/).map((para, idx) => (
                  <p key={idx}>{renderAsteriskItalics(para)}</p>
                ))}
              </div>
              <Link
                href={`/authors/${authorProfile.id}`}
                className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-[var(--plum)] underline underline-offset-2"
              >
                View full author profile →
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Book Community */}
      <section aria-labelledby="community-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
          <h2
            id="community-heading"
            className="inline-flex items-center gap-2 font-serif-display text-2xl font-semibold text-[var(--ink)]"
          >
            <Users className="h-5 w-5 text-[var(--plum)]" aria-hidden="true" />
            Book Community
          </h2>
          <button
            type="button"
            onClick={() => setShowThreadForm((v) => !v)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface)]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {showThreadForm ? "Close" : "Start a discussion"}
          </button>
        </div>

        {showThreadForm && (
          <form
            onSubmit={handleAddThread}
            className="space-y-3 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 shadow-sm"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={threadTitle}
                onChange={(e) => setThreadTitle(e.target.value)}
                placeholder="Discussion topic *"
                className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
              <input
                type="text"
                value={threadAuthor}
                onChange={(e) => setThreadAuthor(e.target.value)}
                placeholder="Your name (optional)"
                className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
            <textarea
              value={threadBody}
              onChange={(e) => setThreadBody(e.target.value)}
              rows={3}
              placeholder="Share a thought, question, or moment…"
              className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
            <label className="inline-flex items-center gap-2 text-xs text-[var(--ink-muted)]">
              <input
                type="checkbox"
                checked={threadSpoiler}
                onChange={(e) => setThreadSpoiler(e.target.checked)}
              />
              Contains spoilers (hide behind Spoiler Shield)
            </label>
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-sm bg-[var(--plum)] px-4 py-2 text-xs font-semibold text-[#FAF7F1]"
              >
                Post discussion
              </button>
              <button
                type="button"
                onClick={() => setShowThreadForm(false)}
                className="rounded-sm border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold text-[var(--ink-muted)]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {realThreads.length === 0 ? (
          <p className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] px-5 py-8 text-center text-sm text-[var(--ink-muted)]">
            No discussions yet. Be the first to start a conversation about{" "}
            <em>{book.title}</em>.
          </p>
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
                          setRevealedSpoilers((p) => ({ ...p, [t.id]: !p[t.id] }))
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--plum)]"
                      >
                        {hidden ? (
                          <>
                            <Eye className="h-3 w-3" aria-hidden="true" />
                            Reveal spoiler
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
                    {t.author} · {new Date(t.createdAt).toLocaleDateString()}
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
      </section>

      {/* Reviews with spoiler hiding (no invented ratings or reviews) */}
      <section aria-labelledby="reviews-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
          <div>
            <h2
              id="reviews-heading"
              className="font-serif-display text-2xl font-semibold text-[var(--ink)]"
            >
              Reviews
            </h2>
            <p className="text-xs text-[var(--ink-faint)]">
              {avgRating
                ? `${avgRating} / 5 from ${ratedReviews.length} ${
                    ratedReviews.length === 1 ? "rating" : "ratings"
                  }`
                : "No ratings yet — only real reader reviews appear here."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowReviewForm((v) => !v)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm bg-[var(--plum)] px-4 py-1.5 text-xs font-semibold text-[#FAF7F1] hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {showReviewForm ? "Close" : "Write a review"}
          </button>
        </div>

        {showReviewForm && (
          <form
            onSubmit={handleAddReview}
            className="space-y-3 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[var(--ink-muted)]">
                Your rating (optional):
              </span>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`Rate ${star} stars`}
                  onClick={() => setReviewRating(star)}
                  className="p-0.5"
                >
                  <Star
                    className={`h-5 w-5 ${
                      star <= reviewRating
                        ? "fill-[#b8862b] text-[#b8862b]"
                        : "text-[var(--ink-faint)]"
                    }`}
                  />
                </button>
              ))}
            </div>
            <input
              type="text"
              value={reviewAuthor}
              onChange={(e) => setReviewAuthor(e.target.value)}
              placeholder="Your name (optional)"
              className="w-full max-w-xs rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
            <textarea
              value={reviewBody}
              onChange={(e) => setReviewBody(e.target.value)}
              rows={3}
              placeholder="What stayed with you after reading?"
              className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
            <label className="inline-flex items-center gap-2 text-xs text-[var(--ink-muted)]">
              <input
                type="checkbox"
                checked={reviewSpoiler}
                onChange={(e) => setReviewSpoiler(e.target.checked)}
              />
              This review contains spoilers
            </label>
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-sm bg-[var(--plum)] px-4 py-2 text-xs font-semibold text-[#FAF7F1]"
              >
                Save review
              </button>
              <button
                type="button"
                onClick={() => setShowReviewForm(false)}
                className="rounded-sm border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold text-[var(--ink-muted)]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {realReviews.length === 0 ? (
          <p className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] px-5 py-8 text-center text-sm text-[var(--ink-muted)]">
            No reviews yet. Be the first reader to leave an honest thought.
          </p>
        ) : (
          <ul className="space-y-3">
            {realReviews.map((rev) => {
              const hidden = rev.spoiler && !revealedSpoilers[rev.id];
              return (
                <li
                  key={rev.id}
                  className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--ink)]">
                        {rev.author}
                      </span>
                      {rev.rating > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#8c6419]">
                          <Star className="h-3.5 w-3.5 fill-[#b8862b] text-[#b8862b]" />
                          {rev.rating}/5
                        </span>
                      )}
                    </div>
                    {rev.spoiler && (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedSpoilers((p) => ({
                            ...p,
                            [rev.id]: !p[rev.id],
                          }))
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--plum)]"
                      >
                        {hidden ? "Reveal spoiler" : "Hide spoiler"}
                      </button>
                    )}
                  </div>
                  <p
                    className={`mt-2 text-sm leading-relaxed text-[var(--ink)] ${
                      hidden ? "select-none blur-sm" : ""
                    }`}
                  >
                    {rev.body}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Reader Posts */}
      <section aria-labelledby="reader-posts-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
          <h2
            id="reader-posts-heading"
            className="inline-flex items-center gap-2 font-serif-display text-2xl font-semibold text-[var(--ink)]"
          >
            <MessageSquare
              className="h-5 w-5 text-[var(--plum)]"
              aria-hidden="true"
            />
            Reader Posts
          </h2>
          <button
            type="button"
            onClick={() => setShowPostForm((v) => !v)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface)]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {showPostForm ? "Close" : "Share a post"}
          </button>
        </div>

        {showPostForm && (
          <form
            onSubmit={handleAddPost}
            className="space-y-3 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 shadow-sm"
          >
            <input
              type="text"
              value={postAuthor}
              onChange={(e) => setPostAuthor(e.target.value)}
              placeholder="Your name (optional)"
              className="w-full max-w-xs rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
            <textarea
              value={postBody}
              onChange={(e) => setPostBody(e.target.value)}
              rows={3}
              placeholder="Share a spoiler-free note, reading mood, or thought…"
              className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-sm bg-[var(--plum)] px-4 py-2 text-xs font-semibold text-[#FAF7F1]"
              >
                Post
              </button>
              <button
                type="button"
                onClick={() => setShowPostForm(false)}
                className="rounded-sm border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold text-[var(--ink-muted)]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {realPosts.length === 0 ? (
          <p className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] px-5 py-8 text-center text-sm text-[var(--ink-muted)]">
            No reader posts yet. Share the first thought when you start reading.
          </p>
        ) : (
          <ul className="space-y-3">
            {realPosts.map((post) => (
              <li
                key={post.id}
                className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-4 shadow-sm"
              >
                <p className="text-sm leading-relaxed text-[var(--ink)]">
                  {post.body}
                </p>
                <p className="mt-2 text-[11px] text-[var(--ink-faint)]">
                  {post.author} · {new Date(post.createdAt).toLocaleDateString()}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
