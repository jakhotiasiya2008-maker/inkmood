"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookOpen,
  Flag,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
} from "lucide-react";
import type { EnrichedBoard } from "@/lib/types";
import { useInkmood } from "./InkmoodProvider";
import { Avatar } from "./Avatar";
import { BoardCanvasRenderer } from "./BoardCanvasRenderer";
import { ReportModal } from "./ReportModal";

export function BoardCard({ board }: { board: EnrichedBoard }) {
  const {
    currentUser,
    toggleLike,
    toggleSave,
    toggleFollow,
    toggleBlock,
    deleteBoard,
    getReadingStatus,
  } = useInkmood();
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const isOwner = currentUser?.id === board.author_id;
  const userProgressPct =
    currentUser && board.book
      ? getReadingStatus(currentUser.id, board.book.id)?.progress_pct ?? 0
      : 0;

  return (
    <article className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 shadow-[var(--shadow-card)] transition sm:p-5">
      {/* Header */}
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link href={`/profile/${board.author.username}`}>
            <Avatar
              name={board.author.display_name}
              src={board.author.avatar_url}
              size="sm"
            />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Link
                href={`/profile/${board.author.username}`}
                className="truncate text-sm font-semibold hover:text-[var(--accent)]"
              >
                {board.author.display_name}
              </Link>
              {!isOwner && currentUser && (
                <button
                  type="button"
                  onClick={() => toggleFollow(board.author_id)}
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium transition ${
                    board.isFollowingAuthor
                      ? "bg-[var(--surface)] text-[var(--ink-muted)]"
                      : "bg-[var(--accent-soft)] text-[var(--accent)] hover:opacity-85"
                  }`}
                >
                  {board.isFollowingAuthor ? (
                    <>
                      <UserCheck className="h-3 w-3" /> Following
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-3 w-3" /> Follow
                    </>
                  )}
                </button>
              )}
            </div>
            <p className="truncate text-[11px] text-[var(--ink-faint)]">
              @{board.author.username}
              {board.template_id && board.template_id !== "blank"
                ? ` · ${board.template_id.replace("-", " ")}`
                : ""}
            </p>
          </div>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="rounded-full p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface)]"
            aria-label="Board options"
          >
            <MoreHorizontal className="h-4.5 w-4.5" />
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-9 z-20 w-44 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] py-1 shadow-lg">
                {isOwner ? (
                  <>
                    <Link
                      href={`/boards/${board.id}/edit`}
                      onClick={() => setMenuOpen(false)}
                      className="flex w-full items-center gap-2 px-3.5 py-2 text-xs font-medium hover:bg-[var(--surface)]"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit board
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        deleteBoard(board.id);
                      }}
                      className="flex w-full items-center gap-2 px-3.5 py-2 text-xs font-medium text-[var(--danger)] hover:bg-[var(--surface)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete board
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setReportOpen(true);
                      }}
                      className="flex w-full items-center gap-2 px-3.5 py-2 text-xs font-medium hover:bg-[var(--surface)]"
                    >
                      <Flag className="h-3.5 w-3.5 text-[var(--danger)]" /> Report board
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        toggleBlock(board.author_id);
                      }}
                      className="flex w-full items-center gap-2 px-3.5 py-2 text-xs font-medium text-[var(--danger)] hover:bg-[var(--surface)]"
                    >
                      <UserMinus className="h-3.5 w-3.5" /> Block reader
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Book Tag & Spoiler Ribbon */}
      {board.book && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <Link
            href={`/books/${board.book.open_library_key}`}
            className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium transition hover:border-[var(--accent)]"
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
            <span className="truncate font-serif-display font-semibold">
              {board.book.title}
            </span>
            <span className="hidden truncate text-[var(--ink-faint)] sm:inline">
              · {board.book.author}
            </span>
          </Link>

          <span
            className={`font-mono-note rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
              board.spoiler_progress_pct > 0
                ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                : "bg-[var(--surface)] text-[var(--ink-muted)]"
            }`}
          >
            {board.spoiler_progress_pct > 0
              ? `Spoiler · ${Math.round(board.spoiler_progress_pct)}%`
              : "Spoiler-free"}
          </span>
        </div>
      )}

      {/* Mood Board Plate */}
      <Link href={`/boards/${board.id}`} className="block">
        <BoardCanvasRenderer
          canvas={board.canvas_json}
          spoilerPct={board.spoiler_progress_pct}
          userProgressPct={isOwner ? 100 : userProgressPct}
        />
      </Link>

      {/* Palette strip */}
      {board.palette?.length > 0 && (
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {board.palette.slice(0, 5).map((hex, i) => (
              <span
                key={`${board.id}-sw-${i}`}
                title={hex}
                className="h-3.5 w-3.5 rounded-full border border-black/15"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          <Link
            href={`/boards/${board.id}`}
            className="text-[11px] font-medium text-[var(--ink-faint)] hover:text-[var(--accent)]"
          >
            Open plate →
          </Link>
        </div>
      )}

      {/* Title & Caption */}
      <div className="mt-3">
        <Link href={`/boards/${board.id}`}>
          <h3 className="font-serif-display text-lg font-semibold leading-snug hover:text-[var(--accent)]">
            {board.title}
          </h3>
        </Link>
        {board.caption && (
          <p className="mt-1 text-sm leading-relaxed text-[var(--ink-muted)]">
            {board.caption}
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => toggleLike(board.id)}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold transition ${
              board.isLiked
                ? "text-[var(--accent)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            <Heart
              className={`h-4.5 w-4.5 ${board.isLiked ? "fill-current" : ""}`}
            />
            <span>{board.likeCount}</span>
          </button>

          <Link
            href={`/boards/${board.id}#comments`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)] transition hover:text-[var(--ink)]"
          >
            <MessageCircle className="h-4.5 w-4.5" />
            <span>{board.commentCount}</span>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => toggleSave(board.id)}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition ${
            board.isSaved
              ? "bg-[var(--accent-soft)] text-[var(--accent)]"
              : "text-[var(--ink-muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
          }`}
        >
          <Bookmark
            className={`h-4 w-4 ${board.isSaved ? "fill-current" : ""}`}
          />
          <span>{board.isSaved ? "Saved" : "Save"}</span>
        </button>
      </div>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="board"
        targetId={board.id}
        targetLabel={board.title}
      />
    </article>
  );
}
