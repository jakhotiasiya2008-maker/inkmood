"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  Calendar,
  Feather,
  MessageSquare,
  PenLine,
  Plus,
  Sparkles,
} from "lucide-react";
import {
  getAuthorInitials,
  loadAuthorStore,
  saveAuthorStore,
  slugifyAuthorName,
  type AuthorProfile,
  type AuthorStoreData,
} from "@/lib/author-store";
import {
  AUTHOR_HUB_FLAIRS,
  AUTHOR_HUB_SECTIONS,
  formatHubTime,
  loadAuthorHubData,
  saveAuthorHubData,
  type AuthorHubData,
  type AuthorHubFlair,
  type AuthorHubSection,
  type AuthorHubThread,
} from "@/lib/author-hub-store";
import { safeExternalHttpUrl } from "@/lib/library-store";
import {
  renderAsteriskItalics,
  safeAssetOrHttpUrl,
} from "@/lib/summer-of-seventeen";

function PortraitAvatar({
  author,
  size = "md",
  failed,
  onError,
}: {
  author: AuthorProfile;
  size?: "md" | "lg";
  failed: boolean;
  onError: () => void;
}) {
  const safePhoto = failed ? null : safeAssetOrHttpUrl(author.photoUrl);
  const frameClass =
    size === "lg"
      ? "h-40 w-32 sm:h-48 sm:w-36"
      : "h-28 w-24";

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-[3px] border-2 border-[#c9a45c]/70 bg-[#23140b] p-1 shadow-[0_10px_24px_rgba(0,0,0,0.45)] ${frameClass}`}
    >
      {safePhoto ? (
        <img
          src={safePhoto}
          alt={author.name}
          onError={onError}
          className="h-full w-full rounded-[2px] object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex h-full w-full flex-col items-center justify-center rounded-[2px] border border-[#c9a45c]/30 bg-gradient-to-b from-[#3d2314] to-[#21120a] font-serif-display text-2xl font-semibold text-[#f5e7c8]"
        >
          {getAuthorInitials(author.name)}
        </div>
      )}
    </div>
  );
}

function MiniBookCovers({ author }: { author: AuthorProfile }) {
  if (author.books.length === 0) {
    return (
      <p className="text-[11px] italic text-[#cbb691]/80">
        No books listed yet
      </p>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {author.books.slice(0, 4).map((b) => {
        const src = safeAssetOrHttpUrl(b.coverUrl);
        return src ? (
          <img
            key={b.id}
            src={src}
            alt={b.title}
            title={b.title}
            className="aspect-[2/3] w-11 rounded-[2px] border border-[#c9a45c]/45 object-cover shadow-md transition hover:-translate-y-0.5"
          />
        ) : (
          <div
            key={b.id}
            title={b.title}
            className="flex aspect-[2/3] w-11 flex-col items-center justify-center rounded-[2px] border border-[#c9a45c]/40 bg-[#2d1a0f] px-1 text-center shadow-md"
          >
            <BookOpen className="h-3 w-3 text-[#d8b878]" aria-hidden="true" />
            <span className="mt-0.5 line-clamp-2 font-serif-display text-[7px] leading-tight text-[#f3e6cb]">
              {b.title}
            </span>
          </div>
        );
      })}
      {author.books.length > 4 && (
        <span className="text-[11px] font-semibold text-[#d9c5a0]">
          +{author.books.length - 4}
        </span>
      )}
    </div>
  );
}

export default function AuthorsDirectoryPage() {
  const [store, setStore] = useState<AuthorStoreData | null>(null);
  const [hub, setHub] = useState<AuthorHubData>({
    featuredAuthorId: null,
    threads: [],
  });
  const [failedPhotos, setFailedPhotos] = useState<Record<string, boolean>>({});
  const [activeSection, setActiveSection] = useState<AuthorHubSection>("meet");

  // Create author form
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [currentlyWriting, setCurrentlyWriting] = useState("");
  const [bio, setBio] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  // Discussion composer
  const [showComposer, setShowComposer] = useState(false);
  const [tTitle, setTTitle] = useState("");
  const [tAuthor, setTAuthor] = useState("");
  const [tLinkedAuthorId, setTLinkedAuthorId] = useState("");
  const [tFlair, setTFlair] = useState<AuthorHubFlair>("New Release");
  const [tBody, setTBody] = useState("");
  // Inline replies
  const [expandedThreadId, setExpandedThreadId] = useState<string | null>(null);
  const [replyAuthor, setReplyAuthor] = useState("");
  const [replyBody, setReplyBody] = useState("");

  useEffect(() => {
    setStore(loadAuthorStore());
    setHub(loadAuthorHubData());
  }, []);

  const authors = store?.authors || [];

  const featuredAuthor = useMemo(() => {
    if (authors.length === 0) return null;
    if (hub.featuredAuthorId) {
      const match = authors.find((a) => a.id === hub.featuredAuthorId);
      if (match) return match;
    }
    return authors[0];
  }, [authors, hub.featuredAuthorId]);

  const handleSelectFeatured = (id: string) => {
    const next: AuthorHubData = { ...hub, featuredAuthorId: id };
    setHub(next);
    saveAuthorHubData(next);
  };

  const handleToggleVerified = (authorId: string) => {
    if (!store) return;
    const next: AuthorStoreData = {
      authors: store.authors.map((a) =>
        a.id === authorId
          ? { ...a, manuallyVerified: !a.manuallyVerified }
          : a
      ),
    };
    setStore(next);
    saveAuthorStore(next);
  };

  const handleCreateAuthor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!store) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Please enter an author name.");
      return;
    }
    const cleanPhoto = photoUrl.trim();
    if (cleanPhoto && !safeExternalHttpUrl(cleanPhoto)) {
      setFormError("Photo URL must start with https:// or http://");
      return;
    }
    setFormError(null);

    let id = slugifyAuthorName(trimmedName);
    if (store.authors.some((a) => a.id === id)) {
      id = `${id}-${Date.now().toString().slice(-4)}`;
    }

    const newAuthor: AuthorProfile = {
      id,
      name: trimmedName,
      tagline: tagline.trim() || "Author on Shelf Mate",
      currentlyWriting: currentlyWriting.trim() || undefined,
      photoUrl: cleanPhoto || undefined,
      bio: bio.trim() || "A new author profile on Shelf Mate.",
      manuallyVerified: false,
      isDemo: true,
      books: [],
      posts: [],
      announcements: [],
    };

    const next: AuthorStoreData = {
      authors: [newAuthor, ...store.authors],
    };
    setStore(next);
    saveAuthorStore(next);
    setName("");
    setTagline("");
    setCurrentlyWriting("");
    setBio("");
    setPhotoUrl("");
    setShowCreate(false);
  };

  const handleCreateThread = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tTitle.trim() || !tBody.trim()) return;
    const linkedAuthor = tLinkedAuthorId
      ? authors.find((a) => a.id === tLinkedAuthorId)
      : undefined;
    const nextThread: AuthorHubThread = {
      id: `ah-${Date.now()}`,
      section: activeSection,
      title: tTitle.trim(),
      authorName: tAuthor.trim() || linkedAuthor?.name || "Reader / Author",
      authorId: linkedAuthor?.id,
      flair: tFlair,
      body: tBody.trim(),
      createdAt: new Date().toISOString(),
      replies: [],
    };
    const nextHub: AuthorHubData = {
      ...hub,
      threads: [nextThread, ...hub.threads],
    };
    setHub(nextHub);
    saveAuthorHubData(nextHub);
    setTTitle("");
    setTAuthor("");
    setTLinkedAuthorId("");
    setTBody("");
    setShowComposer(false);
    setExpandedThreadId(nextThread.id);
  };

  const handleAddReply = (e: React.FormEvent, threadId: string) => {
    e.preventDefault();
    if (!replyBody.trim()) return;
    const nextHub: AuthorHubData = {
      ...hub,
      threads: hub.threads.map((th) =>
        th.id === threadId
          ? {
              ...th,
              replies: [
                ...th.replies,
                {
                  id: `ahr-${Date.now()}`,
                  author: replyAuthor.trim() || "Reader",
                  body: replyBody.trim(),
                  createdAt: new Date().toISOString(),
                },
              ],
            }
          : th
      ),
    };
    setHub(nextHub);
    saveAuthorHubData(nextHub);
    setReplyAuthor("");
    setReplyBody("");
  };

  const sectionMeta =
    AUTHOR_HUB_SECTIONS.find((s) => s.id === activeSection) ||
    AUTHOR_HUB_SECTIONS[0];
  const sectionThreads = hub.threads.filter((t) => t.section === activeSection);

  return (
    <main className="min-h-screen bg-[#150c07] pb-20 pt-5 text-[#f3e6cb]">
      <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
        {/* Top Header */}
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#b58b42]/30 pb-5">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#cbb691] transition hover:text-[#f7ecd2]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Library
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <h1 className="font-serif-display text-3xl font-semibold tracking-tight text-[#f7ecd2] sm:text-4xl">
                Authors Gallery
              </h1>
              <span className="rounded-full border border-[#c9a45c]/45 bg-[#2d1a0f] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#e4c580]">
                Browser storage
              </span>
            </div>
            <p className="mt-1.5 max-w-2xl text-sm text-[#cbb691]">
              A quiet portrait hall celebrating new voices, indie writers, and
              thoughtful conversations between authors and readers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin"
              className="inline-flex min-h-[40px] items-center rounded-[2px] border border-[#b58b42]/45 bg-[#22130b] px-3.5 py-2 text-xs font-semibold text-[#e9d8b6] transition hover:bg-[#311d11]"
            >
              Demo Admin
            </Link>
            <button
              type="button"
              onClick={() => setShowCreate((v) => !v)}
              className="brass-plate inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] px-4 py-2 text-xs font-bold uppercase tracking-wider"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {showCreate ? "Close" : "Add author"}
            </button>
          </div>
        </header>

        {/* Add Author Form */}
        {showCreate && (
          <form
            onSubmit={handleCreateAuthor}
            className="space-y-3 rounded-sm border border-[#b58b42]/45 bg-[#22130b]/95 p-5 shadow-xl"
          >
            <p className="font-serif-display text-xl font-semibold text-[#f7ecd2]">
              Add an author profile
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#e6d5b2]">
                  Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Author name"
                  className="w-full rounded-[2px] border border-[#b58b42]/45 bg-[#120a05] px-3 py-2 text-sm text-[#f3e6cb] placeholder-[#9c8460]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#e6d5b2]">
                  One-line intro
                </label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="e.g. Debut novelist & night-owl writer"
                  className="w-full rounded-[2px] border border-[#b58b42]/45 bg-[#120a05] px-3 py-2 text-sm text-[#f3e6cb] placeholder-[#9c8460]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#e6d5b2]">
                  Currently writing (optional)
                </label>
                <input
                  type="text"
                  value={currentlyWriting}
                  onChange={(e) => setCurrentlyWriting(e.target.value)}
                  placeholder="e.g. Drafting book two"
                  className="w-full rounded-[2px] border border-[#b58b42]/45 bg-[#120a05] px-3 py-2 text-sm text-[#f3e6cb] placeholder-[#9c8460]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#e6d5b2]">
                  Photo URL (optional)
                </label>
                <input
                  type="url"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-[2px] border border-[#b58b42]/45 bg-[#120a05] px-3 py-2 text-sm text-[#f3e6cb] placeholder-[#9c8460]"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#e6d5b2]">
                Short bio (in their own words)
              </label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                placeholder="Write a short introduction..."
                className="w-full rounded-[2px] border border-[#b58b42]/45 bg-[#120a05] px-3 py-2 text-sm text-[#f3e6cb] placeholder-[#9c8460]"
              />
            </div>
            {formError && (
              <p className="text-xs font-medium text-[#f2a89c]">{formError}</p>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className="brass-plate rounded-[2px] px-4 py-2 text-xs font-bold uppercase tracking-wider"
              >
                Save profile
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCreate(false);
                  setFormError(null);
                }}
                className="rounded-[2px] border border-[#b58b42]/45 px-4 py-2 text-xs font-semibold text-[#e6d5b2]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* TOP: "New Voices" Spotlight */}
        {featuredAuthor && (
          <section
            aria-label="New Voices spotlight"
            className="relative overflow-hidden rounded-sm border border-[#c9a45c]/50 bg-gradient-to-br from-[#2a170c] via-[#1d1008] to-[#160d07] p-5 shadow-[0_20px_50px_rgba(0,0,0,0.6)] sm:p-7"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 right-12 h-52 w-52 rounded-full bg-[#e4b862]/15 blur-3xl"
            />
            <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-[#c9a45c]/25 pb-3.5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#e4c580]" aria-hidden="true" />
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#e4c580]">
                  New Voices Spotlight
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs text-[#cbb691]">
                <span className="hidden sm:inline">Featured:</span>
                <select
                  aria-label="Change featured New Voices author"
                  value={featuredAuthor.id}
                  onChange={(e) => handleSelectFeatured(e.target.value)}
                  className="rounded-[2px] border border-[#c9a45c]/45 bg-[#120a05] px-2.5 py-1 text-xs font-semibold text-[#f3e6cb]"
                >
                  {authors.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                      {a.isDemo ? " (Sample)" : ""}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="relative mt-5 flex flex-col gap-6 sm:flex-row sm:items-start">
              <PortraitAvatar
                author={featuredAuthor}
                size="lg"
                failed={Boolean(failedPhotos[featuredAuthor.id])}
                onError={() =>
                  setFailedPhotos((p) => ({
                    ...p,
                    [featuredAuthor.id]: true,
                  }))
                }
              />

              <div className="min-w-0 flex-1 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-serif-display text-3xl font-semibold text-[#f7ecd2]">
                    {featuredAuthor.name}
                  </h2>
                  {featuredAuthor.manuallyVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#c9a45c]/65 bg-[#3d2912] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#f5d98e]">
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Verified
                    </span>
                  )}
                  {featuredAuthor.isDemo && (
                    <span className="rounded-full border border-[#c9a45c]/45 bg-[#2d1a0f] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#e4c580]">
                      Sample
                    </span>
                  )}
                </div>

                <p className="text-sm italic text-[#e4c580]">
                  {featuredAuthor.tagline}
                </p>

                <p className="max-w-2xl line-clamp-3 text-sm leading-relaxed text-[#eadab8]">
                  {renderAsteriskItalics(featuredAuthor.bio)}
                </p>

                <div className="pt-1">
                  <MiniBookCovers author={featuredAuthor} />
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <Link
                    href={`/authors/${featuredAuthor.id}`}
                    className="brass-plate inline-flex min-h-[38px] items-center gap-1.5 rounded-[2px] px-4 py-1.5 text-xs font-bold uppercase tracking-wider"
                  >
                    Visit portrait profile
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleToggleVerified(featuredAuthor.id)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[2px] border border-[#c9a45c]/45 bg-[#1b1008] px-3 py-1.5 text-xs font-semibold text-[#e9d8b6] hover:bg-[#2c1a0f]"
                  >
                    <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {featuredAuthor.manuallyVerified
                      ? "Remove Verified"
                      : "Approve Verified"}
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* BELOW: Author Cards styled like Library Portraits */}
        <section aria-label="Library author portraits" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#b58b42]/25 pb-2.5">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#e4c580]">
                Portrait Wall
              </p>
              <h2 className="font-serif-display text-2xl font-semibold text-[#f7ecd2]">
                Meet the Authors
              </h2>
            </div>
            <p className="text-xs text-[#cbb691]">
              {authors.length} {authors.length === 1 ? "author" : "authors"} on the wall
            </p>
          </div>

          {!store ? (
            <p className="py-10 text-center text-sm text-[#cbb691]">
              Loading author portraits…
            </p>
          ) : authors.length === 0 ? (
            <div className="rounded-sm border border-dashed border-[#c9a45c]/35 bg-[#1c1008] px-6 py-12 text-center">
              <Feather className="mx-auto h-7 w-7 text-[#c9a45c]" aria-hidden="true" />
              <p className="mt-2 font-serif-display text-xl text-[#f7ecd2]">
                No authors on the portrait wall yet
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {authors.map((author) => {
                const nextRelease = author.announcements[0];
                return (
                  <article
                    key={author.id}
                    className="group relative flex flex-col gap-4 rounded-sm border border-[#b58b42]/40 bg-gradient-to-b from-[#23140b] to-[#190e07] p-5 shadow-[0_12px_28px_rgba(0,0,0,0.42)] transition hover:border-[#d8b878]/70"
                  >
                    <div className="flex items-start gap-4">
                      <PortraitAvatar
                        author={author}
                        size="md"
                        failed={Boolean(failedPhotos[author.id])}
                        onError={() =>
                          setFailedPhotos((p) => ({
                            ...p,
                            [author.id]: true,
                          }))
                        }
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/authors/${author.id}`}
                            className="font-serif-display text-xl font-semibold text-[#f7ecd2] group-hover:underline"
                          >
                            {author.name}
                          </Link>
                          {author.manuallyVerified && (
                            <span
                              title="Manually verified"
                              className="inline-flex items-center gap-0.5 rounded-full border border-[#c9a45c]/65 bg-[#3d2912] px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-[#f5d98e]"
                            >
                              <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                              Verified
                            </span>
                          )}
                          {author.isDemo && (
                            <span className="rounded-full border border-[#c9a45c]/45 bg-[#2d1a0f] px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-[#e4c580]">
                              Sample
                            </span>
                          )}
                        </div>

                        <p className="line-clamp-2 text-xs italic leading-relaxed text-[#d9c5a0]">
                          {author.tagline}
                        </p>

                        {author.currentlyWriting && (
                          <p className="inline-flex items-center gap-1.5 pt-0.5 text-[11px] text-[#e4c580]">
                            <PenLine className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>
                              <strong>Currently writing:</strong>{" "}
                              {author.currentlyWriting}
                            </span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-[#b58b42]/20 pt-3">
                      <MiniBookCovers author={author} />
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#cbb691]">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="inline-flex items-center gap-1">
                            <BookOpen className="h-3 w-3" aria-hidden="true" />
                            {author.books.length}{" "}
                            {author.books.length === 1 ? "book" : "books"}
                          </span>
                          {nextRelease && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3 w-3" aria-hidden="true" />
                              {nextRelease.releaseDate}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleVerified(author.id)}
                            className="text-[10.5px] font-semibold text-[#cbb691] underline hover:text-[#f5d98e]"
                          >
                            {author.manuallyVerified ? "Unverify" : "Verify"}
                          </button>
                          <Link
                            href={`/authors/${author.id}`}
                            className="text-[11px] font-bold uppercase tracking-wider text-[#e4c580] hover:underline"
                          >
                            Open profile →
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* DISCUSSION AREA: 3 Sections + Rules + New Release Flair + Starter Prompts */}
        <section
          aria-label="Author discussion area"
          className="space-y-5 rounded-sm border border-[#b58b42]/40 bg-gradient-to-b from-[#20120a] to-[#170c07] p-5 shadow-xl sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#e4c580]">
                Author &amp; Reader Lounge
              </p>
              <h2 className="mt-0.5 font-serif-display text-2xl font-semibold text-[#f7ecd2]">
                Discussions
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowComposer((v) => !v)}
              className="brass-plate inline-flex min-h-[38px] items-center gap-1.5 rounded-[2px] px-4 py-1.5 text-xs font-bold uppercase tracking-wider"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {showComposer ? "Close" : "Spill the Ink"}
            </button>
          </div>

          {/* Short, friendly community rules */}
          <p className="rounded-[2px] border border-[#c9a45c]/25 bg-[#140b06]/85 px-3.5 py-2 text-xs leading-relaxed text-[#d9c5a0]">
            <strong className="text-[#e4c580]">Friendly rules:</strong> Be kind
            and welcoming · give feedback only when asked · tag book launches
            with <strong className="text-[#f7ecd2]">New Release</strong> · no
            unsolicited pitching or spam. Posts are currently saved only in this
            browser.
          </p>

          {/* Three sections */}
          <div
            role="tablist"
            aria-label="Author discussion sections"
            className="flex flex-wrap gap-2 border-b border-[#b58b42]/25 pb-3"
          >
            {AUTHOR_HUB_SECTIONS.map((sec) => {
              const active = sec.id === activeSection;
              return (
                <button
                  key={sec.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveSection(sec.id)}
                  className={`min-h-[38px] rounded-[2px] border px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "brass-plate border-transparent"
                      : "border-[#b58b42]/40 bg-[#1a0f08] text-[#e9d8b6] hover:bg-[#2a180d]"
                  }`}
                >
                  {sec.label}
                </button>
              );
            })}
          </div>

          <p className="text-xs italic text-[#cbb691]">{sectionMeta.subtitle}</p>

          {/* Composer */}
          {showComposer && (
            <form
              onSubmit={handleCreateThread}
              className="space-y-3 rounded-[2px] border border-[#c9a45c]/40 bg-[#160c06] p-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={tTitle}
                  onChange={(e) => setTTitle(e.target.value)}
                  placeholder="Thread title *"
                  className="sm:col-span-2 rounded-[2px] border border-[#b58b42]/45 bg-[#0f0804] px-3 py-2 text-sm text-[#f3e6cb] placeholder-[#9c8460]"
                />
                <select
                  aria-label="Flair"
                  value={tFlair}
                  onChange={(e) => setTFlair(e.target.value as AuthorHubFlair)}
                  className="rounded-[2px] border border-[#b58b42]/45 bg-[#0f0804] px-3 py-2 text-sm text-[#f3e6cb]"
                >
                  {AUTHOR_HUB_FLAIRS.map((fl) => (
                    <option key={fl} value={fl}>
                      {fl}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={tAuthor}
                  onChange={(e) => setTAuthor(e.target.value)}
                  placeholder="Your name (optional)"
                  className="w-full rounded-[2px] border border-[#b58b42]/45 bg-[#0f0804] px-3 py-2 text-sm text-[#f3e6cb] placeholder-[#9c8460]"
                />
                <select
                  aria-label="Tag an author profile (optional)"
                  value={tLinkedAuthorId}
                  onChange={(e) => setTLinkedAuthorId(e.target.value)}
                  className="w-full rounded-[2px] border border-[#b58b42]/45 bg-[#0f0804] px-3 py-2 text-sm text-[#f3e6cb]"
                >
                  <option value="">Link to author profile (optional)</option>
                  {authors.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                required
                rows={3}
                value={tBody}
                onChange={(e) => setTBody(e.target.value)}
                placeholder="Share your thoughts, introduction, or question…"
                className="w-full rounded-[2px] border border-[#b58b42]/45 bg-[#0f0804] px-3 py-2 text-sm text-[#f3e6cb] placeholder-[#9c8460]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowComposer(false)}
                  className="rounded-[2px] border border-[#b58b42]/40 px-3.5 py-1.5 text-xs text-[#e6d5b2]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="brass-plate rounded-[2px] px-4 py-1.5 text-xs font-bold uppercase tracking-wider"
                >
                  Post thread
                </button>
              </div>
            </form>
          )}

          {/* Friendly empty state with starter prompts */}
          {sectionThreads.length === 0 ? (
            <div className="rounded-sm border border-dashed border-[#c9a45c]/35 bg-[#150b06]/80 px-5 py-10 text-center">
              <MessageSquare
                className="mx-auto h-6 w-6 text-[#c9a45c]"
                aria-hidden="true"
              />
              <p className="mt-2 font-serif-display text-xl font-semibold text-[#f7ecd2]">
                {sectionMeta.emptyTitle}
              </p>
              <p className="mt-1 text-xs text-[#cbb691]">
                Tap a starter prompt below to begin the conversation:
              </p>
              <div className="mx-auto mt-4 flex max-w-2xl flex-wrap justify-center gap-2">
                {sectionMeta.prompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => {
                      setTTitle(prompt);
                      setTFlair(
                        activeSection === "ama"
                          ? "AMA"
                          : activeSection === "corner"
                          ? "Writing Craft"
                          : "New Release"
                      );
                      setShowComposer(true);
                    }}
                    className="rounded-full border border-[#c9a45c]/40 bg-[#26150b] px-3.5 py-1.5 text-xs text-[#f2dfb6] transition hover:border-[#e4c580] hover:bg-[#351e10]"
                  >
                    “{prompt}”
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <ul className="space-y-3">
              {sectionThreads.map((th) => {
                const isOpen = expandedThreadId === th.id;
                return (
                  <li
                    key={th.id}
                    className="gc-parchment-card rounded-sm p-4 text-[#26180f]"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="gc-wax-seal">{th.flair}</span>
                      {th.isSample && (
                        <span className="rounded-full border border-[#7c5226]/40 bg-[#dfd0ad] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#4d3218]">
                          Sample
                        </span>
                      )}
                      <span className="text-xs text-[#5c3e26]">
                        {th.authorName} · {formatHubTime(th.createdAt)}
                      </span>
                      {th.authorId && (
                        <Link
                          href={`/authors/${th.authorId}`}
                          className="text-[11px] font-semibold text-[#6d2028] underline"
                        >
                          View author
                        </Link>
                      )}
                    </div>
                    <h3 className="mt-1.5 font-serif-display text-lg font-bold text-[#26180f]">
                      {th.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#4a311e]">
                      {th.body}
                    </p>

                    <div className="mt-3 flex items-center gap-3 border-t border-[#7c5226]/20 pt-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedThreadId(isOpen ? null : th.id)
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5c3e26] hover:text-[#26180f]"
                      >
                        <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        {th.replies.length}{" "}
                        {th.replies.length === 1 ? "reply" : "replies"}
                        {isOpen ? " · Hide" : " · Reply"}
                      </button>
                    </div>

                    {isOpen && (
                      <div className="mt-3 space-y-2.5 border-t border-[#7c5226]/20 pt-3">
                        {th.replies.length > 0 && (
                          <ul className="space-y-2">
                            {th.replies.map((r) => (
                              <li
                                key={r.id}
                                className="rounded-[2px] border border-[#7c5226]/25 bg-[#f8eed6] px-3 py-2 text-xs text-[#26180f]"
                              >
                                <p className="font-semibold text-[#4a311e]">
                                  {r.author}{" "}
                                  <span className="font-normal text-[#6f5032]">
                                    · {formatHubTime(r.createdAt)}
                                  </span>
                                </p>
                                <p className="mt-0.5 leading-relaxed">{r.body}</p>
                              </li>
                            ))}
                          </ul>
                        )}
                        <form
                          onSubmit={(e) => handleAddReply(e, th.id)}
                          className="flex flex-col gap-2 sm:flex-row"
                        >
                          <input
                            type="text"
                            value={replyAuthor}
                            onChange={(e) => setReplyAuthor(e.target.value)}
                            placeholder="Your name"
                            className="w-full sm:w-36 rounded-[2px] border border-[#7c5226]/35 bg-[#fffdf8] px-2.5 py-1.5 text-xs text-[#26180f]"
                          />
                          <input
                            type="text"
                            required
                            value={replyBody}
                            onChange={(e) => setReplyBody(e.target.value)}
                            placeholder="Write a kind reply…"
                            className="flex-1 rounded-[2px] border border-[#7c5226]/35 bg-[#fffdf8] px-2.5 py-1.5 text-xs text-[#26180f]"
                          />
                          <button
                            type="submit"
                            className="brass-plate rounded-[2px] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider"
                          >
                            Reply
                          </button>
                        </form>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
