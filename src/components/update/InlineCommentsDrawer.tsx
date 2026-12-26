"use client";

import React, { useState } from "react";
import { MessageCircle, X } from "lucide-react";
import type { InlineComment } from "@/lib/library-store";

const stopFlip = (e: React.SyntheticEvent) => e.stopPropagation();

export function InlineCommentBubble({
  count,
  label,
  onClick,
}: {
  count: number;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        stopFlip(e);
        onClick();
      }}
      aria-label={`Comments for ${label} (${count})`}
      className="ml-1.5 inline-flex items-center gap-1 rounded-full border border-[#8f3d24]/35 bg-[#faf1da] px-2 py-0.5 align-middle text-[11.5px] font-semibold text-[#8f3d24] transition hover:bg-[#8f3d24] hover:text-[#fdf6e8]"
    >
      <MessageCircle className="h-3 w-3" aria-hidden="true" />
      <span>{count}</span>
    </button>
  );
}

/**
 * Opens beside the text on desktop (right side panel) and from the bottom on phones.
 */
export function InlineCommentsDrawer({
  open,
  title,
  comments,
  onClose,
  onAddComment,
}: {
  open: boolean;
  title: string;
  comments: InlineComment[];
  onClose: () => void;
  onAddComment: (body: string) => void;
}) {
  const [draft, setDraft] = useState("");

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onAddComment(draft.trim());
    setDraft("");
  };

  return (
    <div
      onPointerDown={stopFlip}
      onPointerUp={stopFlip}
      onMouseDown={stopFlip}
      onMouseUp={stopFlip}
      onClick={stopFlip}
      onTouchStart={stopFlip}
      onWheel={stopFlip}
      className="fixed inset-0 z-[260] flex items-end justify-center bg-black/45 md:items-stretch md:justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Inline comments: ${title}`}
    >
      <div className="flex max-h-[75dvh] w-full flex-col rounded-t-xl border-t-2 border-[#8f3d24] bg-[#f5ebd6] text-[#22160f] shadow-2xl md:h-full md:max-h-none md:w-[360px] md:rounded-none md:border-l-2 md:border-t-0">
        <div className="flex items-center justify-between gap-2 border-b border-[#3e271a]/25 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#8f3d24]">
              Inline Comments
            </p>
            <h3 className="truncate text-[16px] font-semibold">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comments"
            className="rounded p-1 text-[#3e271a] hover:bg-[#3e271a]/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
          {comments.length === 0 ? (
            <p className="py-6 text-center text-[14.5px] italic text-[#5e4736]">
              No comments here yet. Add the first thought below.
            </p>
          ) : (
            comments.map((c) => (
              <div
                key={c.id}
                className="rounded-[3px] border border-[#9c6639]/30 bg-[#faf1da] p-3 text-[14.5px]"
              >
                <p className="text-[12.5px] font-semibold text-[#8f3d24]">
                  {c.author}
                </p>
                <p className="mt-0.5 leading-snug text-[#22160f]">{c.body}</p>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-[#3e271a]/25 bg-[#efe0bf] px-4 py-3"
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write a comment..."
            className="flex-1 rounded-[3px] border border-[#3e271a]/30 bg-[#faf1da] px-3 py-1.5 text-[14px] outline-none focus:border-[#8f3d24]"
          />
          <button
            type="submit"
            className="mb-btn mb-btn-active !px-3.5 !py-1.5 !text-[13.5px]"
          >
            Post
          </button>
        </form>
      </div>
    </div>
  );
}
