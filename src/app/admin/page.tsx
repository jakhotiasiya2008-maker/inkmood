"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock, ShieldAlert } from "lucide-react";
import {
  loadAuthorStore,
  saveAuthorStore,
  type AuthorStoreData,
} from "@/lib/author-store";
import {
  getFeaturedExpiryDate,
  isFeaturedActive,
  isFeaturedExpired,
  loadFeaturedStore,
  saveFeaturedStore,
  type FeaturedStoreData,
} from "@/lib/featured-store";

import { formatIdentifierLabel } from "@/lib/book-verify";

export default function DemoAdminReviewPage() {
  const [store, setStore] = useState<AuthorStoreData | null>(null);
  const [featuredStore, setFeaturedStore] = useState<FeaturedStoreData | null>(
    null
  );

  useEffect(() => {
    setStore(loadAuthorStore());
    setFeaturedStore(loadFeaturedStore());
  }, []);

  const toggleFeaturedApproved = (id: string, approved: boolean) => {
    if (!featuredStore) return;
    const next: FeaturedStoreData = {
      listings: featuredStore.listings.map((l) =>
        l.id === id ? { ...l, approved } : l
      ),
    };
    setFeaturedStore(next);
    saveFeaturedStore(next);
  };

  const removeFeatured = (id: string) => {
    if (!featuredStore) return;
    const next: FeaturedStoreData = {
      listings: featuredStore.listings.filter((l) => l.id !== id),
    };
    setFeaturedStore(next);
    saveFeaturedStore(next);
  };

  const entries = useMemo(() => {
    if (!store) return [];
    const list: Array<{
      authorId: string;
      authorName: string;
      book: AuthorStoreData["authors"][number]["books"][number];
    }> = [];
    for (const author of store.authors) {
      for (const book of author.books) {
        list.push({ authorId: author.id, authorName: author.name, book });
      }
    }
    return list;
  }, [store]);

  const pending = entries.filter(
    (e) => (e.book.reviewStatus || "approved") === "pending_review"
  );
  const approved = entries.filter(
    (e) => (e.book.reviewStatus || "approved") === "approved"
  );

  const setReviewStatus = (
    authorId: string,
    bookId: string,
    status: "approved" | "pending_review"
  ) => {
    if (!store) return;
    const next: AuthorStoreData = {
      authors: store.authors.map((a) =>
        a.id !== authorId
          ? a
          : {
              ...a,
              books: a.books.map((b) =>
                b.id === bookId ? { ...b, reviewStatus: status } : b
              ),
            }
      ),
    };
    setStore(next);
    saveAuthorStore(next);
  };

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 pb-16 pt-6 sm:px-6">
      <div className="border-b border-[var(--border)] pb-5">
        <Link
          href="/authors"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Authors
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-2.5">
          <h1 className="font-serif-display text-3xl font-semibold text-[var(--ink)]">
            Book Review Queue
          </h1>
          <span className="rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
            Demo Admin
          </span>
        </div>
        <div className="mt-3 flex items-start gap-2 rounded-sm border border-[var(--border-strong)] bg-[var(--surface)]/70 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-muted)]">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--plum)]"
            aria-hidden="true"
          />
          <p>
            <strong>Demo only (browser storage):</strong> Review newly added
            author books here. An ISBN match from Open Library confirms
            catalogue metadata only — it is <strong>never</strong> proof of
            authorship.
          </p>
        </div>
      </div>

      {/* Pending Review */}
      <section aria-labelledby="pending-heading" className="space-y-3">
        <h2
          id="pending-heading"
          className="inline-flex items-center gap-2 font-serif-display text-2xl font-semibold text-[var(--ink)]"
        >
          <Clock className="h-5 w-5 text-amber-700" aria-hidden="true" />
          Pending review ({pending.length})
        </h2>

        {pending.length === 0 ? (
          <p className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-6 text-center text-sm text-[var(--ink-muted)]">
            No books waiting for review right now.
          </p>
        ) : (
          <ul className="space-y-3">
            {pending.map(({ authorId, authorName, book }) => {
              const idLabel = formatIdentifierLabel(
                book.identifierKind,
                book.identifier
              );
              return (
                <li
                  key={book.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-sm border border-amber-700/35 bg-[var(--bg-elevated)] p-4 shadow-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-serif-display text-lg font-semibold text-[var(--ink)]">
                      {book.title}
                    </p>
                    <p className="text-xs text-[var(--ink-muted)]">
                      Submitted by{" "}
                      <Link
                        href={`/authors/${authorId}`}
                        className="font-semibold underline"
                      >
                        {authorName}
                      </Link>
                      {book.genre ? ` · ${book.genre}` : ""}
                      {book.releaseYear ? ` · ${book.releaseYear}` : ""}
                    </p>
                    {idLabel && (
                      <p className="mt-1 text-[11px] font-medium text-[var(--ink-faint)]">
                        {idLabel} (metadata check only — not proof of authorship)
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setReviewStatus(authorId, book.id, "approved")
                    }
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm bg-[var(--plum)] px-4 py-1.5 text-xs font-semibold text-[#FAF7F1] hover:opacity-90"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Approve
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Approved */}
      <section aria-labelledby="approved-heading" className="space-y-3">
        <h2
          id="approved-heading"
          className="inline-flex items-center gap-2 font-serif-display text-2xl font-semibold text-[var(--ink)]"
        >
          <CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
          Approved ({approved.length})
        </h2>

        {approved.length === 0 ? (
          <p className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-6 text-center text-sm text-[var(--ink-muted)]">
            No approved books yet.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {approved.map(({ authorId, authorName, book }) => {
              const idLabel = formatIdentifierLabel(
                book.identifierKind,
                book.identifier
              );
              return (
                <li
                  key={book.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-serif-display text-base font-semibold text-[var(--ink)]">
                      {book.title}
                    </p>
                    <p className="text-xs text-[var(--ink-muted)]">
                      {authorName}
                      {idLabel ? ` · ${idLabel}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setReviewStatus(authorId, book.id, "pending_review")
                    }
                    className="rounded-sm border border-[var(--border-strong)] px-3 py-1 text-[11px] font-semibold text-[var(--ink-muted)] hover:bg-[var(--surface)]"
                  >
                    Mark pending
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Featured (paid) spots management */}
      <section aria-labelledby="featured-admin-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="featured-admin-heading"
            className="font-serif-display text-2xl font-semibold text-[var(--ink)]"
          >
            Featured (paid) spots ({featuredStore?.listings.length ?? 0})
          </h2>
          <Link
            href="/featured"
            className="text-xs font-semibold text-[var(--plum)] underline"
          >
            Request form →
          </Link>
        </div>

        {!featuredStore || featuredStore.listings.length === 0 ? (
          <p className="rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-6 text-center text-sm text-[var(--ink-muted)]">
            No featured listings. The Featured (paid) shelf on Home is currently
            hidden.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {featuredStore.listings.map((item) => {
              const active = isFeaturedActive(item);
              const expired = isFeaturedExpired(item);
              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-serif-display text-base font-semibold text-[var(--ink)]">
                      {item.title}
                    </p>
                    <p className="text-xs text-[var(--ink-muted)]">
                      {item.author} · {item.startDate} →{" "}
                      {getFeaturedExpiryDate(item.startDate)} ·{" "}
                      {expired
                        ? "Expired"
                        : active
                          ? "Active on Home"
                          : "Pending approval"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        toggleFeaturedApproved(item.id, !item.approved)
                      }
                      className="rounded-sm border border-[var(--border-strong)] px-3 py-1 text-[11px] font-semibold text-[var(--ink)] hover:bg-[var(--surface)]"
                    >
                      {item.approved ? "Hide" : "Approve"}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFeatured(item.id)}
                      className="rounded-sm border border-red-700/35 px-3 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
