"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  Calendar,
  ExternalLink,
  Loader2,
  Megaphone,
  MessageSquare,
  PenLine,
  Plus,
  SearchCheck,
} from "lucide-react";
import {
  AUTHOR_HUB_SECTIONS,
  formatHubTime,
  loadAuthorHubData,
  type AuthorHubThread,
} from "@/lib/author-hub-store";
import {
  getAuthorInitials,
  loadAuthorStore,
  saveAuthorStore,
  type AuthorBook,
  type AuthorPost,
  type AuthorProfile,
  type AuthorStoreData,
  type ReleaseAnnouncement,
} from "@/lib/author-store";
import {
  formatIdentifierLabel,
  lookupIsbnOpenLibrary,
  validateBookIdentifier,
  type IdentifierKind,
} from "@/lib/book-verify";
import { safeExternalHttpUrl } from "@/lib/library-store";
import {
  renderAsteriskItalics,
  safeAssetOrHttpUrl,
} from "@/lib/summer-of-seventeen";

export default function AuthorProfilePage() {
  const params = useParams<{ id: string }>();
  const authorId = params?.id;

  const [store, setStore] = useState<AuthorStoreData | null>(null);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [failedCovers, setFailedCovers] = useState<Record<string, boolean>>({});

  // Add-a-book form
  const [showAddBook, setShowAddBook] = useState(false);
  const [bTitle, setBTitle] = useState("");
  const [bGenre, setBGenre] = useState("");
  const [bYear, setBYear] = useState("");
  const [bDesc, setBDesc] = useState("");
  const [bCover, setBCover] = useState("");
  const [bGoodreads, setBGoodreads] = useState("");
  const [bAmazon, setBAmazon] = useState("");
  const [bIdentifier, setBIdentifier] = useState("");
  const [bIdKind, setBIdKind] = useState<IdentifierKind | undefined>(undefined);
  const [bIdNormalized, setBIdNormalized] = useState<string | undefined>(
    undefined
  );
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyNote, setVerifyNote] = useState<string | null>(null);
  const [verifyOk, setVerifyOk] = useState<boolean | null>(null);
  const [bookError, setBookError] = useState<string | null>(null);

  // Community post form
  const [showAddPost, setShowAddPost] = useState(false);
  const [postBody, setPostBody] = useState("");

  // Release announcement form
  const [showAddAnn, setShowAddAnn] = useState(false);
  const [annTitle, setAnnTitle] = useState("");
  const [annDate, setAnnDate] = useState("");
  const [annNote, setAnnNote] = useState("");

  // Currently writing + author discussion threads
  const [editingCw, setEditingCw] = useState(false);
  const [cwDraft, setCwDraft] = useState("");
  const [hubThreads, setHubThreads] = useState<AuthorHubThread[]>([]);

  useEffect(() => {
    setStore(loadAuthorStore());
    setHubThreads(loadAuthorHubData().threads);
  }, []);

  const author: AuthorProfile | undefined = store?.authors.find(
    (a) => a.id === authorId
  );

  const updateAuthor = (updater: (current: AuthorProfile) => AuthorProfile) => {
    if (!store || !author) return;
    const next: AuthorStoreData = {
      authors: store.authors.map((a) =>
        a.id === author.id ? updater(a) : a
      ),
    };
    setStore(next);
    saveAuthorStore(next);
  };

  const handleVerifyIdentifier = async () => {
    const check = validateBookIdentifier(bIdentifier);
    if (!check.ok) {
      setVerifyOk(false);
      setVerifyNote(check.error);
      setBIdKind(undefined);
      setBIdNormalized(undefined);
      return;
    }

    setBIdKind(check.kind);
    setBIdNormalized(check.normalized);
    setVerifyOk(true);

    if (check.kind === "asin") {
      setVerifyNote(
        `Valid ASIN (${check.normalized}). Open Library lookup is skipped for ASINs; this is not proof of authorship.`
      );
      return;
    }

    setVerifyLoading(true);
    setVerifyNote("Checking Open Library for catalogue metadata…");
    const result = await lookupIsbnOpenLibrary(check.normalized);
    setVerifyLoading(false);
    setVerifyNote(result.note);
    if (result.found) {
      if (result.title && !bTitle.trim()) setBTitle(result.title);
      if (result.publishYear && !bYear.trim())
        setBYear(String(result.publishYear));
      if (result.coverUrl && !bCover.trim()) setBCover(result.coverUrl);
    }
  };

  const handleAddBook = (e: React.FormEvent) => {
    e.preventDefault();
    const title = bTitle.trim();
    if (!title) {
      setBookError("Please enter a book title.");
      return;
    }
    let validatedKind = bIdKind;
    let validatedCode = bIdNormalized;
    if (bIdentifier.trim()) {
      const check = validateBookIdentifier(bIdentifier);
      if (!check.ok) {
        setBookError(check.error);
        return;
      }
      validatedKind = check.kind;
      validatedCode = check.normalized;
    }
    if (bCover.trim() && !safeExternalHttpUrl(bCover)) {
      setBookError("Cover URL must start with https:// or http://");
      return;
    }
    if (bGoodreads.trim() && !safeExternalHttpUrl(bGoodreads)) {
      setBookError("Goodreads URL must start with https:// or http://");
      return;
    }
    if (bAmazon.trim() && !safeExternalHttpUrl(bAmazon)) {
      setBookError("Amazon URL must start with https:// or http://");
      return;
    }
    setBookError(null);

    const parsedYear = Number(bYear.trim());
    const newBook: AuthorBook = {
      id: `ab-${Date.now()}`,
      title,
      genre: bGenre.trim() || "Fiction",
      releaseYear:
        Number.isFinite(parsedYear) && parsedYear > 0 ? parsedYear : undefined,
      description: bDesc.trim() || "Added via demo author profile.",
      coverUrl: bCover.trim() || undefined,
      goodreadsUrl: bGoodreads.trim() || undefined,
      amazonUrl: bAmazon.trim() || undefined,
      identifier: validatedCode,
      identifierKind: validatedKind,
      reviewStatus: "pending_review",
      isDemo: true,
      createdAt: new Date().toISOString(),
    };

    updateAuthor((curr) => ({ ...curr, books: [newBook, ...curr.books] }));
    setBTitle("");
    setBGenre("");
    setBYear("");
    setBDesc("");
    setBCover("");
    setBGoodreads("");
    setBAmazon("");
    setBIdentifier("");
    setBIdKind(undefined);
    setBIdNormalized(undefined);
    setVerifyNote(null);
    setVerifyOk(null);
    setShowAddBook(false);
  };

  const handleAddPost = (e: React.FormEvent) => {
    e.preventDefault();
    const body = postBody.trim();
    if (!body) return;
    const newPost: AuthorPost = {
      id: `ap-${Date.now()}`,
      body,
      createdAt: new Date().toISOString(),
      isDemo: true,
    };
    updateAuthor((curr) => ({ ...curr, posts: [newPost, ...curr.posts] }));
    setPostBody("");
    setShowAddPost(false);
  };

  const handleAddAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annDate.trim()) return;
    const newAnn: ReleaseAnnouncement = {
      id: `aa-${Date.now()}`,
      title: annTitle.trim(),
      releaseDate: annDate.trim(),
      note: annNote.trim(),
      isDemo: true,
      createdAt: new Date().toISOString(),
    };
    updateAuthor((curr) => ({
      ...curr,
      announcements: [newAnn, ...curr.announcements],
    }));
    setAnnTitle("");
    setAnnDate("");
    setAnnNote("");
    setShowAddAnn(false);
  };

  if (!store) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-[var(--ink-muted)]">
        Loading author profile…
      </main>
    );
  }

  if (!author) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="font-serif-display text-2xl font-semibold text-[var(--ink)]">
          Author profile not found
        </h1>
        <Link
          href="/authors"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--plum)] underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Authors
        </Link>
      </main>
    );
  }

  const safePhoto = photoFailed ? null : safeAssetOrHttpUrl(author.photoUrl);
  const authorHubThreads = hubThreads.filter(
    (th) =>
      th.authorId === author.id ||
      th.authorName.trim().toLowerCase() === author.name.trim().toLowerCase()
  );

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 pb-16 pt-6 sm:px-6">
      <div>
        <Link
          href="/authors"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)] transition hover:text-[var(--ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All Authors
        </Link>
      </div>

      {/* Author Header */}
      <section className="flex flex-col gap-5 rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-sm sm:flex-row sm:items-start">
        {safePhoto ? (
          <img
            src={safePhoto}
            alt={author.name}
            onError={() => setPhotoFailed(true)}
            className="h-24 w-24 shrink-0 rounded-full border border-[var(--border-strong)] object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--plum)] font-serif-display text-3xl font-semibold text-[#FAF7F1]"
          >
            {getAuthorInitials(author.name)}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-serif-display text-3xl font-semibold text-[var(--ink)]">
              {author.name}
            </h1>
            {author.manuallyVerified && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#b58b42]/70 bg-[#3d2912] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#f5d98e]">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Verified
              </span>
            )}
            {author.isDemo && (
              <span className="rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                Sample
              </span>
            )}
          </div>
          <p className="mt-1 text-sm italic text-[var(--ink-muted)]">
            {author.tagline}
          </p>

          {/* Currently writing (editable) */}
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]">
            {!editingCw ? (
              <>
                <PenLine className="h-3.5 w-3.5 text-[var(--plum)]" aria-hidden="true" />
                <span>
                  <strong className="text-[var(--ink)]">Currently writing:</strong>{" "}
                  {author.currentlyWriting || "Not shared yet"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCwDraft(author.currentlyWriting || "");
                    setEditingCw(true);
                  }}
                  className="text-[11px] font-semibold underline hover:text-[var(--ink)]"
                >
                  Edit
                </button>
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateAuthor((curr) => ({
                    ...curr,
                    currentlyWriting: cwDraft.trim() || undefined,
                  }));
                  setEditingCw(false);
                }}
                className="flex flex-wrap items-center gap-2"
              >
                <input
                  type="text"
                  value={cwDraft}
                  onChange={(e) => setCwDraft(e.target.value)}
                  placeholder="What are you working on?"
                  className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--ink)]"
                />
                <button
                  type="submit"
                  className="rounded-[2px] bg-[var(--plum)] px-2.5 py-1 text-[11px] font-semibold text-[#FAF7F1]"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingCw(false)}
                  className="rounded-[2px] border border-[var(--border-strong)] px-2.5 py-1 text-[11px]"
                >
                  Cancel
                </button>
              </form>
            )}
          </div>
          <div className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--ink)]">
            {author.bio.split(/\n\n+/).map((para, idx) => (
              <p key={idx}>{renderAsteriskItalics(para)}</p>
            ))}
          </div>
          {safeExternalHttpUrl(author.websiteUrl) && (
            <a
              href={safeExternalHttpUrl(author.websiteUrl)!}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:opacity-85"
            >
              Visit author website
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </section>

      {/* Books + Add a Book */}
      <section aria-labelledby="author-books-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
          <h2
            id="author-books-heading"
            className="inline-flex items-center gap-2 font-serif-display text-2xl font-semibold text-[var(--ink)]"
          >
            <BookOpen className="h-5 w-5 text-[var(--plum)]" aria-hidden="true" />
            Books
          </h2>
          <button
            type="button"
            onClick={() => setShowAddBook((v) => !v)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm bg-[var(--plum)] px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F1] hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {showAddBook ? "Close" : "Add a book"}
          </button>
        </div>

        {showAddBook && (
          <form
            onSubmit={handleAddBook}
            className="space-y-3 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 shadow-sm"
          >
            {/* Optional ISBN-10 / ISBN-13 / ASIN verification */}
            <div className="space-y-1.5 rounded-sm border border-[var(--border)] bg-[var(--surface)]/55 p-3">
              <label className="block text-xs font-semibold text-[var(--ink-muted)]">
                ISBN-10, ISBN-13, or ASIN (optional)
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={bIdentifier}
                  onChange={(e) => {
                    setBIdentifier(e.target.value);
                    setVerifyNote(null);
                    setVerifyOk(null);
                  }}
                  placeholder="e.g. 9780141439518 or B08XYZ1234"
                  className="min-w-[200px] flex-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-sm text-[var(--ink)]"
                />
                <button
                  type="button"
                  onClick={handleVerifyIdentifier}
                  disabled={verifyLoading}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface)] disabled:opacity-60"
                >
                  {verifyLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <SearchCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Validate &amp; Look up
                </button>
              </div>
              {verifyNote && (
                <p
                  className={`text-xs font-medium ${
                    verifyOk === false ? "text-red-700" : "text-[var(--ink-muted)]"
                  }`}
                >
                  {verifyNote}
                </p>
              )}
              <p className="text-[11px] text-[var(--ink-faint)]">
                An ISBN match confirms catalogue metadata only — it is never
                proof of authorship. New books stay{" "}
                <strong>Pending review</strong> until approved in{" "}
                <Link href="/admin" className="underline">
                  Demo Admin
                </Link>
                .
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                  Title *
                </label>
                <input
                  type="text"
                  value={bTitle}
                  onChange={(e) => setBTitle(e.target.value)}
                  placeholder="Book title"
                  className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                  Year
                </label>
                <input
                  type="number"
                  value={bYear}
                  onChange={(e) => setBYear(e.target.value)}
                  placeholder="2026"
                  className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                  Genre
                </label>
                <input
                  type="text"
                  value={bGenre}
                  onChange={(e) => setBGenre(e.target.value)}
                  placeholder="e.g. Fantasy, Romance"
                  className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                  Cover image URL (optional)
                </label>
                <input
                  type="url"
                  value={bCover}
                  onChange={(e) => setBCover(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Short description
              </label>
              <textarea
                value={bDesc}
                onChange={(e) => setBDesc(e.target.value)}
                rows={2}
                placeholder="Spoiler-free pitch for readers..."
                className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                  Goodreads URL (optional)
                </label>
                <input
                  type="url"
                  value={bGoodreads}
                  onChange={(e) => setBGoodreads(e.target.value)}
                  placeholder="https://www.goodreads.com/..."
                  className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                  Amazon URL (optional)
                </label>
                <input
                  type="url"
                  value={bAmazon}
                  onChange={(e) => setBAmazon(e.target.value)}
                  placeholder="https://www.amazon.com/..."
                  className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </div>
            </div>

            {bookError && (
              <p className="text-xs font-medium text-red-700">{bookError}</p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className="rounded-sm bg-[var(--plum)] px-4 py-2 text-xs font-semibold text-[#FAF7F1] hover:opacity-90"
              >
                Save book
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddBook(false);
                  setBookError(null);
                }}
                className="rounded-sm border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold text-[var(--ink-muted)]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {author.books.length === 0 ? (
          <p className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-6 text-center text-sm text-[var(--ink-muted)]">
            No books added yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {author.books.map((book) => {
              const cover = failedCovers[book.id]
                ? null
                : safeAssetOrHttpUrl(book.coverUrl);
              const web = safeExternalHttpUrl(book.websiteUrl);
              const gr = safeExternalHttpUrl(book.goodreadsUrl);
              const az = safeExternalHttpUrl(book.amazonUrl);
              const ns = safeExternalHttpUrl(book.namyaSetuUrl);
              return (
                <article
                  key={book.id}
                  className="flex flex-col gap-4 rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-5 shadow-sm sm:flex-row"
                >
                  {cover ? (
                    <img
                      src={cover}
                      alt={book.title}
                      onError={() =>
                        setFailedCovers((c) => ({ ...c, [book.id]: true }))
                      }
                      className="h-auto max-h-[150px] w-[100px] shrink-0 rounded-[2px] border border-[var(--border)] bg-[#1b1008]/10 object-contain"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="flex aspect-[2/3] w-[96px] shrink-0 items-center justify-center rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface)] px-1.5 text-center font-serif-display text-xs font-semibold leading-tight text-[var(--ink-muted)]"
                    >
                      {book.title.slice(0, 32)}
                    </div>
                  )}

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="font-serif-display text-xl font-semibold leading-snug text-[var(--ink)]">
                        {book.title}
                      </h3>
                      {book.reviewStatus === "pending_review" && (
                        <Link
                          href="/admin"
                          className="shrink-0 rounded-full border border-amber-700/45 bg-amber-100/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-900"
                        >
                          Pending review
                        </Link>
                      )}
                    </div>
                    <p className="text-xs text-[var(--ink-faint)]">
                      {book.genre}
                      {book.releaseYear ? ` · ${book.releaseYear}` : ""}
                      {formatIdentifierLabel(
                        book.identifierKind,
                        book.identifier
                      )
                        ? ` · ${formatIdentifierLabel(
                            book.identifierKind,
                            book.identifier
                          )}`
                        : ""}
                    </p>
                    <div className="mt-2.5 space-y-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                      {book.description.split(/\n\n+/).map((para, idx) => (
                        <p key={idx}>{renderAsteriskItalics(para)}</p>
                      ))}
                    </div>

                    {(web || az || gr || ns) && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {web && (
                          <a
                            href={web}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--plum)] px-3 py-1.5 text-xs font-semibold text-[#FAF7F1] hover:opacity-90"
                          >
                            Visit book website
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                        {az && (
                          <a
                            href={az}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:opacity-85"
                          >
                            Get on Amazon
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                        {gr && (
                          <a
                            href={gr}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:opacity-85"
                          >
                            View on Goodreads
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                        {ns && (
                          <a
                            href={ns}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:opacity-85"
                          >
                            View on Namya Setu
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Release Announcements */}
      <section aria-labelledby="announcements-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
          <h2
            id="announcements-heading"
            className="inline-flex items-center gap-2 font-serif-display text-2xl font-semibold text-[var(--ink)]"
          >
            <Megaphone className="h-5 w-5 text-[var(--plum)]" aria-hidden="true" />
            Teasers &amp; Release Announcements
          </h2>
          <button
            type="button"
            onClick={() => setShowAddAnn((v) => !v)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface)]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {showAddAnn ? "Close" : "Add announcement"}
          </button>
        </div>

        {showAddAnn && (
          <form
            onSubmit={handleAddAnnouncement}
            className="space-y-3 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 shadow-sm"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                  Announcement title *
                </label>
                <input
                  type="text"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="e.g. Paperback launch & Q&A"
                  className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                  Release date *
                </label>
                <input
                  type="date"
                  value={annDate}
                  onChange={(e) => setAnnDate(e.target.value)}
                  className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Details
              </label>
              <textarea
                value={annNote}
                onChange={(e) => setAnnNote(e.target.value)}
                rows={2}
                placeholder="Share a quick note about the release..."
                className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-sm bg-[var(--plum)] px-4 py-2 text-xs font-semibold text-[#FAF7F1] hover:opacity-90"
              >
                Publish announcement
              </button>
              <button
                type="button"
                onClick={() => setShowAddAnn(false)}
                className="rounded-sm border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold text-[var(--ink-muted)]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {author.announcements.length === 0 ? (
          <p className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-6 text-center text-sm text-[var(--ink-muted)]">
            No release announcements yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {author.announcements.map((ann) => (
              <li
                key={ann.id}
                className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-serif-display text-lg font-semibold text-[var(--ink)]">
                    {ann.title}
                  </h3>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface)] px-2.5 py-0.5 text-xs font-semibold text-[var(--plum)]">
                    <Calendar className="h-3 w-3" aria-hidden="true" />
                    {ann.releaseDate}
                  </span>
                </div>
                {ann.note && (
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                    {ann.note}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Community Posts */}
      <section aria-labelledby="posts-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
          <h2
            id="posts-heading"
            className="inline-flex items-center gap-2 font-serif-display text-2xl font-semibold text-[var(--ink)]"
          >
            <MessageSquare className="h-5 w-5 text-[var(--plum)]" aria-hidden="true" />
            Updates &amp; Community Posts
          </h2>
          <button
            type="button"
            onClick={() => setShowAddPost((v) => !v)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface)]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {showAddPost ? "Close" : "Write a post"}
          </button>
        </div>

        {showAddPost && (
          <form
            onSubmit={handleAddPost}
            className="space-y-3 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 shadow-sm"
          >
            <textarea
              value={postBody}
              onChange={(e) => setPostBody(e.target.value)}
              rows={3}
              placeholder="Share a writing update or ask readers a question..."
              className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-sm bg-[var(--plum)] px-4 py-2 text-xs font-semibold text-[#FAF7F1] hover:opacity-90"
              >
                Post update
              </button>
              <button
                type="button"
                onClick={() => setShowAddPost(false)}
                className="rounded-sm border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold text-[var(--ink-muted)]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {author.posts.length === 0 ? (
          <p className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-6 text-center text-sm text-[var(--ink-muted)]">
            No community posts yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {author.posts.map((post) => (
              <li
                key={post.id}
                className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-4 shadow-sm"
              >
                <p className="text-sm leading-relaxed text-[var(--ink)]">
                  {post.body}
                </p>
                <p className="mt-2 text-[11px] text-[var(--ink-faint)]">
                  {new Date(post.createdAt).toLocaleDateString()} · Sample post
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Author Discussion Threads (from Authors Gallery lounge) */}
      <section aria-labelledby="author-threads-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
          <h2
            id="author-threads-heading"
            className="inline-flex items-center gap-2 font-serif-display text-2xl font-semibold text-[var(--ink)]"
          >
            <MessageSquare className="h-5 w-5 text-[var(--plum)]" aria-hidden="true" />
            Discussion Threads
          </h2>
          <Link
            href="/authors"
            className="text-xs font-semibold text-[var(--plum)] underline"
          >
            Join the Authors Lounge →
          </Link>
        </div>

        {authorHubThreads.length === 0 ? (
          <p className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-6 text-center text-sm text-[var(--ink-muted)]">
            No linked discussion threads yet. Start one in{" "}
            <Link href="/authors" className="underline">
              Meet the Author, Ask Me Anything, or Author&apos;s Corner
            </Link>{" "}
            and tag {author.name}.
          </p>
        ) : (
          <ul className="space-y-3">
            {authorHubThreads.map((th) => {
              const secLabel =
                AUTHOR_HUB_SECTIONS.find((s) => s.id === th.section)?.label ||
                th.section;
              return (
                <li
                  key={th.id}
                  className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-2 py-0.5 font-semibold text-[var(--ink)]">
                      {th.flair}
                    </span>
                    <span className="text-[var(--ink-muted)]">{secLabel}</span>
                    <span className="text-[var(--ink-faint)]">
                      · {formatHubTime(th.createdAt)} · {th.replies.length}{" "}
                      {th.replies.length === 1 ? "reply" : "replies"}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-serif-display text-lg font-semibold text-[var(--ink)]">
                    {th.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--ink-muted)]">
                    {th.body}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
