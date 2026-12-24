"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Flag,
  Heart,
  Palette,
  Pencil,
  Send,
  Trash2,
} from "lucide-react";
import { useInkmood } from "@/components/InkmoodProvider";
import { BoardCanvasRenderer } from "@/components/BoardCanvasRenderer";
import { Avatar } from "@/components/Avatar";
import { ReportModal } from "@/components/ReportModal";
import { deriveThemeFromPalette } from "@/lib/templates";

export default function BoardDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    enrichedBoards,
    comments,
    profiles,
    currentUser,
    toggleLike,
    toggleSave,
    toggleFollow,
    deleteBoard,
    addComment,
    deleteComment,
    getReadingStatus,
    updateTheme,
  } = useInkmood();

  const board = enrichedBoards.find((b) => b.id === params.id);
  const [commentBody, setCommentBody] = useState("");
  const [reportOpen, setReportOpen] = useState(false);

  if (!board) {
    return (
      <div className="py-20 text-center">
        <p className="font-serif-display text-2xl font-semibold">
          Mood board not found
        </p>
        <Link
          href="/"
          className="mt-4 inline-block text-sm font-semibold text-[var(--accent)] hover:underline"
        >
          Back to feed
        </Link>
      </div>
    );
  }

  const isOwner = currentUser?.id === board.author_id;
  const userProgressPct =
    currentUser && board.book
      ? getReadingStatus(currentUser.id, board.book.id)?.progress_pct ?? 0
      : 0;

  const boardComments = comments
    .filter((c) => c.board_id === board.id)
    .sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );

  const handleComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    addComment({
      boardId: board.id,
      bookId: board.book_id,
      body: commentBody,
      spoilerProgressPct: board.spoiler_progress_pct,
    });
    setCommentBody("");
  };

  const handleUsePaletteAsTheme = () => {
    updateTheme(deriveThemeFromPalette(board.palette, board.id));
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to feed
      </Link>

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-[1.1fr_0.9fr]">
        {/* Left: Full Plate */}
        <div className="space-y-4">
          <BoardCanvasRenderer
            canvas={board.canvas_json}
            spoilerPct={board.spoiler_progress_pct}
            userProgressPct={isOwner ? 100 : userProgressPct}
          />

          {/* Palette & Apply as Theme */}
          {board.palette?.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3">
              <div className="flex items-center gap-2">
                {board.palette.map((hex, i) => (
                  <div key={`${hex}-${i}`} className="flex flex-col items-center">
                    <span
                      className="h-7 w-7 rounded-full border border-black/15"
                      style={{ backgroundColor: hex }}
                    />
                    <span className="font-mono-note mt-0.5 text-[9px] text-[var(--ink-faint)]">
                      {hex}
                    </span>
                  </div>
                ))}
              </div>
              {currentUser && (
                <button
                  type="button"
                  onClick={handleUsePaletteAsTheme}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface)]"
                >
                  <Palette className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Use as profile theme
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: Metadata & Comments */}
        <div className="space-y-5">
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Avatar
                  name={board.author.display_name}
                  src={board.author.avatar_url}
                  size="md"
                />
                <div>
                  <Link
                    href={`/profile/${board.author.username}`}
                    className="text-sm font-semibold hover:text-[var(--accent)]"
                  >
                    {board.author.display_name}
                  </Link>
                  <p className="text-xs text-[var(--ink-faint)]">
                    @{board.author.username}
                    {board.status === "draft" ? " · Draft" : ""}
                  </p>
                </div>
              </div>

              {!isOwner && currentUser && (
                <button
                  type="button"
                  onClick={() => toggleFollow(board.author_id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                    board.isFollowingAuthor
                      ? "bg-[var(--surface)] text-[var(--ink-muted)]"
                      : "bg-[var(--accent)] text-[var(--accent-ink)]"
                  }`}
                >
                  {board.isFollowingAuthor ? "Following" : "Follow"}
                </button>
              )}
            </div>

            {board.book && (
              <Link
                href={`/books/${board.book.open_library_key}`}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold hover:border-[var(--accent)]"
              >
                <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span className="font-serif-display">{board.book.title}</span>
              </Link>
            )}

            <h1 className="font-serif-display mt-3 text-2xl font-semibold leading-snug">
              {board.title}
            </h1>
            {board.caption && (
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                {board.caption}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => toggleLike(board.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                    board.isLiked
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "bg-[var(--surface)] text-[var(--ink-muted)]"
                  }`}
                >
                  <Heart
                    className={`h-4 w-4 ${board.isLiked ? "fill-current" : ""}`}
                  />
                  {board.likeCount}
                </button>
                <button
                  type="button"
                  onClick={() => toggleSave(board.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                    board.isSaved
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "bg-[var(--surface)] text-[var(--ink-muted)]"
                  }`}
                >
                  <Bookmark
                    className={`h-4 w-4 ${board.isSaved ? "fill-current" : ""}`}
                  />
                  {board.isSaved ? "Saved" : "Save"}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {isOwner ? (
                  <>
                    <Link
                      href={`/boards/${board.id}/edit`}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface)]"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        deleteBoard(board.id);
                        router.push("/");
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--danger)] hover:bg-[var(--surface)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] hover:bg-[var(--surface)] hover:text-[var(--danger)]"
                  >
                    <Flag className="h-3.5 w-3.5" /> Report
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Comments */}
          <section
            id="comments"
            className="space-y-3 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5"
          >
            <h2 className="font-serif-display text-lg font-semibold">
              Comments ({boardComments.length})
            </h2>

            {currentUser && (
              <form onSubmit={handleComment} className="flex gap-2">
                <input
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Leave a kind note..."
                  className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)]"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            )}

            <div className="space-y-2.5 pt-1">
              {boardComments.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--ink-faint)]">
                  No comments yet. Say hello!
                </p>
              ) : (
                boardComments.map((c) => {
                  const author =
                    profiles.find((p) => p.id === c.author_id) || profiles[0];
                  const canDelete = currentUser?.id === c.author_id;
                  return (
                    <div
                      key={c.id}
                      className="flex items-start justify-between gap-2 rounded-2xl bg-[var(--surface)]/70 p-3"
                    >
                      <div className="flex gap-2.5">
                        <Avatar
                          name={author.display_name}
                          src={author.avatar_url}
                          size="xs"
                        />
                        <div className="text-xs leading-relaxed">
                          <Link
                            href={`/profile/${author.username}`}
                            className="font-semibold hover:text-[var(--accent)]"
                          >
                            {author.display_name}
                          </Link>
                          <p className="text-[var(--ink-muted)]">{c.body}</p>
                        </div>
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => deleteComment(c.id)}
                          className="p-1 text-[var(--ink-faint)] hover:text-[var(--danger)]"
                          aria-label="Delete comment"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </div>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="board"
        targetId={board.id}
        targetLabel={board.title}
      />
    </div>
  );
}
