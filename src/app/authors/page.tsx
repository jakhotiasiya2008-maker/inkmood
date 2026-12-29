"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Calendar, Feather, Plus } from "lucide-react";
import {
  getAuthorInitials,
  loadAuthorStore,
  saveAuthorStore,
  slugifyAuthorName,
  type AuthorProfile,
  type AuthorStoreData,
} from "@/lib/author-store";
import { safeExternalHttpUrl } from "@/lib/library-store";
import {
  renderAsteriskItalics,
  safeAssetOrHttpUrl,
} from "@/lib/summer-of-seventeen";

export default function AuthorsDirectoryPage() {
  const [store, setStore] = useState<AuthorStoreData | null>(null);
  const [failedPhotos, setFailedPhotos] = useState<Record<string, boolean>>({});
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [bio, setBio] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setStore(loadAuthorStore());
  }, []);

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
      photoUrl: cleanPhoto || undefined,
      bio: bio.trim() || "A new demo author profile.",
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
    setBio("");
    setPhotoUrl("");
    setShowCreate(false);
  };

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)] transition hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Library
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="font-serif-display text-3xl font-semibold tracking-tight text-[var(--ink)]">
              Authors
            </h1>
            <span className="rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              Demo
            </span>
          </div>
          <p className="mt-1.5 max-w-2xl text-sm text-[var(--ink-muted)]">
            Explore author profiles, books, community posts, and upcoming release
            announcements. Demo data is stored in your browser only.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/authors-corner"
            className="inline-flex min-h-[42px] items-center rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] transition hover:opacity-85"
          >
            Author&apos;s Corner
          </Link>
          <Link
            href="/admin"
            className="inline-flex min-h-[42px] items-center rounded-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-muted)] transition hover:bg-[var(--surface)] hover:text-[var(--ink)]"
          >
            Demo Admin
          </Link>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-sm bg-[var(--plum)] px-4 py-2 text-xs font-semibold text-[#FAF7F1] shadow-sm transition hover:opacity-90"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{showCreate ? "Close form" : "New demo author"}</span>
          </button>
        </div>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreateAuthor}
          className="mb-7 space-y-3 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 shadow-sm"
        >
          <p className="font-serif-display text-lg font-semibold text-[var(--ink)]">
            Create a demo author profile
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Meera Kapoor"
                className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Short tagline
              </label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="e.g. Fantasy worlds & slow-burn quests"
                className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
              Photo URL (optional)
            </label>
            <input
              type="url"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
              Bio
            </label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              placeholder="Tell readers a little about your books and writing desk..."
              className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>
          {formError && (
            <p className="text-xs font-medium text-red-700">{formError}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="rounded-sm bg-[var(--plum)] px-4 py-2 text-xs font-semibold text-[#FAF7F1] hover:opacity-90"
            >
              Create profile
            </button>
            <button
              type="button"
              onClick={() => {
                setShowCreate(false);
                setFormError(null);
              }}
              className="rounded-sm border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold text-[var(--ink-muted)]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {!store ? (
        <p className="py-12 text-center text-sm text-[var(--ink-muted)]">
          Loading author profiles…
        </p>
      ) : store.authors.length === 0 ? (
        <div className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] px-6 py-14 text-center">
          <Feather className="mx-auto h-7 w-7 text-[var(--ink-faint)]" />
          <p className="mt-2 font-serif-display text-xl text-[var(--ink)]">
            No demo authors yet
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {store.authors.map((author) => {
            const safePhoto = failedPhotos[author.id]
              ? null
              : safeAssetOrHttpUrl(author.photoUrl);
            const nextRelease = author.announcements[0];
            return (
              <Link
                key={author.id}
                href={`/authors/${author.id}`}
                className="group flex flex-col gap-3 rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-5 shadow-sm transition hover:border-[var(--border-strong)] hover:shadow-md"
              >
                <div className="flex items-center gap-4">
                  {safePhoto ? (
                    <img
                      src={safePhoto}
                      alt={author.name}
                      onError={() =>
                        setFailedPhotos((p) => ({ ...p, [author.id]: true }))
                      }
                      className="h-16 w-16 shrink-0 rounded-full border border-[var(--border-strong)] object-cover"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--plum)] font-serif-display text-xl font-semibold text-[#FAF7F1]"
                    >
                      {getAuthorInitials(author.name)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-serif-display text-xl font-semibold text-[var(--ink)] group-hover:underline">
                      {author.name}
                    </h2>
                    <p className="truncate text-xs italic text-[var(--ink-muted)]">
                      {author.tagline}
                    </p>
                  </div>
                </div>

                <p className="line-clamp-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                  {renderAsteriskItalics(author.bio)}
                </p>

                <div className="mt-auto flex flex-wrap items-center gap-4 border-t border-[var(--border)] pt-3 text-xs text-[var(--ink-faint)]">
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    {author.books.length}{" "}
                    {author.books.length === 1 ? "book" : "books"}
                  </span>
                  {nextRelease && (
                    <span className="inline-flex items-center gap-1 truncate">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      Next: {nextRelease.releaseDate}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
