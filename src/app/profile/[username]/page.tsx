"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Flag,
  Palette,
  Settings,
  UserCheck,
  UserMinus,
  UserPlus,
} from "lucide-react";
import { useInkmood } from "@/components/InkmoodProvider";
import { Avatar } from "@/components/Avatar";
import { BookCover } from "@/components/BookCover";
import { BoardCard } from "@/components/BoardCard";
import { ReportModal } from "@/components/ReportModal";

const HEADING_FONT_VAR: Record<string, string> = {
  Fraunces: "var(--font-fraunces), Georgia, serif",
  "Cormorant Garamond": "var(--font-cormorant), Georgia, serif",
  "Playfair Display": "var(--font-playfair), Georgia, serif",
  Lora: "var(--font-lora), Georgia, serif",
};

export default function ProfilePage() {
  const params = useParams<{ username: string }>();
  const {
    profiles,
    books,
    enrichedBoards,
    readingStatuses,
    follows,
    currentUser,
    isFollowing,
    toggleFollow,
    isBlocked,
    toggleBlock,
    getReadingStatus,
  } = useInkmood();

  const profile = useMemo(
    () => profiles.find((p) => p.username === params.username) ?? null,
    [profiles, params.username]
  );

  const [tab, setTab] = useState<"boards" | "drafts" | "log">("boards");
  const [reportOpen, setReportOpen] = useState(false);

  if (!profile) {
    return (
      <div className="py-20 text-center">
        <p className="font-serif-display text-2xl font-semibold">
          Reader not found
        </p>
        <Link
          href="/"
          className="mt-4 inline-block text-sm text-[var(--accent)] hover:underline"
        >
          Back to feed
        </Link>
      </div>
    );
  }

  const isOwn = currentUser?.id === profile.id;
  const blocked = isBlocked(profile.id);
  const following = isFollowing(profile.id);
  const theme = profile.theme_config;

  const followerCount = follows.filter((f) => f.following_id === profile.id).length;
  const followingCount = follows.filter((f) => f.follower_id === profile.id).length;

  const currentBook = profile.current_book_id
    ? books.find((b) => b.id === profile.current_book_id) ?? null
    : null;
  const currentProgress = currentBook
    ? getReadingStatus(profile.id, currentBook.id)
    : undefined;

  const publishedBoards = enrichedBoards.filter(
    (b) => b.author_id === profile.id && b.status === "published"
  );
  const draftBoards = isOwn
    ? enrichedBoards.filter(
        (b) => b.author_id === profile.id && b.status === "draft"
      )
    : [];
  const log = readingStatuses.filter((rs) => rs.user_id === profile.id);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Dynamically Themed Profile Hero */}
      <section
        className="overflow-hidden rounded-3xl border shadow-[var(--shadow-card)] transition-colors duration-300"
        style={{
          backgroundColor: theme.bg,
          color: theme.text,
          borderColor: "rgba(128,128,128,0.22)",
        }}
      >
        <div
          className="h-24 w-full"
          style={{
            background: `linear-gradient(125deg, ${theme.surface} 0%, ${theme.accent}35 100%)`,
          }}
        />
        <div className="px-5 pb-6 sm:px-7">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
            <Avatar
              name={profile.display_name}
              src={profile.avatar_url}
              size="xl"
            />

            <div className="flex flex-wrap items-center gap-2 pt-3">
              {isOwn ? (
                <>
                  <Link
                    href="/settings#theme"
                    className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition"
                    style={{
                      borderColor: `${theme.text}33`,
                      backgroundColor: theme.surface,
                      color: theme.text,
                    }}
                  >
                    <Palette className="h-3.5 w-3.5" style={{ color: theme.accent }} />
                    Profile theme
                  </Link>
                  <Link
                    href="/settings"
                    className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition"
                    style={{
                      borderColor: `${theme.text}33`,
                      color: theme.text,
                    }}
                  >
                    <Settings className="h-3.5 w-3.5" />
                    Edit profile
                  </Link>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => toggleFollow(profile.id)}
                    className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition"
                    style={{
                      backgroundColor: following ? theme.surface : theme.accent,
                      color: following ? theme.text : "#FAF6F0",
                    }}
                  >
                    {following ? (
                      <>
                        <UserCheck className="h-3.5 w-3.5" /> Following
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-3.5 w-3.5" /> Follow
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleBlock(profile.id)}
                    className="inline-flex items-center gap-1 rounded-full border px-3 py-2 text-xs font-medium"
                    style={{ borderColor: `${theme.text}33`, color: theme.text }}
                  >
                    <UserMinus className="h-3.5 w-3.5" />
                    {blocked ? "Unblock" : "Block"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    className="rounded-full border p-2"
                    style={{ borderColor: `${theme.text}33`, color: theme.text }}
                    aria-label="Report reader"
                  >
                    <Flag className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <h1
              className="text-3xl font-semibold leading-tight"
              style={{
                fontFamily: HEADING_FONT_VAR[theme.headingFont] || "Georgia, serif",
              }}
            >
              {profile.display_name}
            </h1>
            <p className="text-xs opacity-70">
              @{profile.username} · {publishedBoards.length} boards ·{" "}
              {followerCount} followers · {followingCount} following
            </p>
            {profile.bio && (
              <p className="max-w-xl text-sm leading-relaxed opacity-85">
                {profile.bio}
              </p>
            )}
          </div>

          {/* Current Read inside themed card */}
          {currentBook && (
            <Link
              href={`/books/${currentBook.open_library_key}`}
              className="mt-5 flex items-center gap-3.5 rounded-2xl p-3.5 transition"
              style={{ backgroundColor: theme.surface }}
            >
              <BookCover
                title={currentBook.title}
                author={currentBook.author}
                src={currentBook.cover_url}
                className="h-18 w-12"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] opacity-65">
                  Current read
                </span>
                <p
                  className="truncate text-base font-semibold"
                  style={{
                    fontFamily:
                      HEADING_FONT_VAR[theme.headingFont] || "Georgia, serif",
                  }}
                >
                  {currentBook.title}
                </p>
                <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-black/15">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.round(currentProgress?.progress_pct ?? 0)}%`,
                      backgroundColor: theme.accent,
                    }}
                  />
                </div>
                <p className="font-mono-note text-[11px] opacity-75">
                  {Math.round(currentProgress?.progress_pct ?? 0)}% read
                  {currentProgress?.current_page
                    ? ` · p. ${currentProgress.current_page}`
                    : ""}
                </p>
              </div>
            </Link>
          )}
        </div>
      </section>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[var(--border)] pb-3">
        <button
          type="button"
          onClick={() => setTab("boards")}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
            tab === "boards"
              ? "bg-[var(--ink)] text-[var(--bg)]"
              : "bg-[var(--surface)] text-[var(--ink-muted)]"
          }`}
        >
          Boards ({publishedBoards.length})
        </button>
        {isOwn && (
          <button
            type="button"
            onClick={() => setTab("drafts")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
              tab === "drafts"
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "bg-[var(--surface)] text-[var(--ink-muted)]"
            }`}
          >
            Drafts ({draftBoards.length})
          </button>
        )}
        <button
          type="button"
          onClick={() => setTab("log")}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
            tab === "log"
              ? "bg-[var(--ink)] text-[var(--bg)]"
              : "bg-[var(--surface)] text-[var(--ink-muted)]"
          }`}
        >
          Reading Log ({log.length})
        </button>
      </div>

      {/* Tab Body */}
      {blocked && !isOwn ? (
        <div className="rounded-3xl border border-dashed border-[var(--border-strong)] p-12 text-center text-sm text-[var(--ink-muted)]">
          You’ve blocked this reader. Unblock to see their boards.
        </div>
      ) : tab === "boards" ? (
        publishedBoards.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-[var(--border-strong)] p-12 text-center text-sm text-[var(--ink-muted)]">
            No published boards yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {publishedBoards.map((board) => (
              <BoardCard key={board.id} board={board} />
            ))}
          </div>
        )
      ) : tab === "drafts" ? (
        draftBoards.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-[var(--border-strong)] p-12 text-center text-sm text-[var(--ink-muted)]">
            No drafts saved.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {draftBoards.map((board) => (
              <Link
                key={board.id}
                href={`/boards/${board.id}/edit`}
                className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 hover:border-[var(--accent)]"
              >
                <div>
                  <span className="font-mono-note text-[10px] uppercase tracking-wider text-[var(--accent)]">
                    Draft
                  </span>
                  <h3 className="font-serif-display text-base font-semibold">
                    {board.title}
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {board.book?.title || "No book tagged"}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[var(--accent)]">
                  Resume →
                </span>
              </Link>
            ))}
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {log.map((rs) => {
            const book = books.find((b) => b.id === rs.book_id);
            if (!book) return null;
            return (
              <Link
                key={rs.id}
                href={`/books/${book.open_library_key}`}
                className="flex items-center gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 hover:border-[var(--accent)]"
              >
                <BookCover
                  title={book.title}
                  author={book.author}
                  src={book.cover_url}
                  className="h-20 w-14"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <span className="font-mono-note text-[10px] uppercase tracking-wider text-[var(--accent)]">
                    {rs.status.replace("_", " ")}
                  </span>
                  <p className="font-serif-display truncate text-sm font-semibold">
                    {book.title}
                  </p>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {Math.round(rs.progress_pct)}% · p. {rs.current_page}
                    {rs.total_pages ? `/${rs.total_pages}` : ""}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="user"
        targetId={profile.id}
        targetLabel={profile.display_name}
      />
    </div>
  );
}
