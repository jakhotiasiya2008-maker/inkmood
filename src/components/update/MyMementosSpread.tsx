"use client";

import React, { useState } from "react";
import { BRAND_PASSPORT } from "@/lib/brand";
import { Lock, Sparkles, Trash2 } from "lucide-react";
import type {
  BookRecord,
  MementoEntry,
  MementoKind,
} from "@/lib/library-store";

const stopFlip = (e: React.SyntheticEvent) => e.stopPropagation();

const KINDS: Array<{ id: MementoKind; label: string }> = [
  { id: "quote", label: "Quote" },
  { id: "note", label: "Note" },
  { id: "thought", label: "Thought" },
  { id: "keepsake", label: "Keepsake" },
];

export function MyMementosLeftPage({
  record,
  patch,
}: {
  record: BookRecord;
  patch: (next: Partial<BookRecord>) => void;
}) {
  const [kind, setKind] = useState<MementoKind>("quote");
  const [body, setBody] = useState("");
  const [page, setPage] = useState("");
  const [isPrivate, setIsPrivate] = useState(true);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    const entry: MementoEntry = {
      id: `mem-${Date.now()}`,
      kind,
      body: body.trim(),
      page: page.trim() ? Math.max(1, Math.floor(Number(page) || 1)) : undefined,
      isPrivate,
      createdAt: new Date().toISOString(),
    };
    patch({ mementos: [entry, ...(record.mementos || [])] });
    setBody("");
    setPage("");
    setIsPrivate(true);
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
      className="mb-page-inner gap-4 !py-5"
    >
      <div className="border-b border-[#3e271a]/35 pb-2">
        <p className="text-[11.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
          Chapter IV
        </p>
        <h2 className="mt-0.5 text-[1.45em] font-semibold text-[#22160f]">
          My Mementos
        </h2>
        <p className="text-[14px] italic text-[#5e4736]">
          Quotes, notes, thoughts, and keepsakes — private by default.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {KINDS.map((k) => {
            const active = kind === k.id;
            return (
              <button
                key={k.id}
                type="button"
                aria-pressed={active}
                onClick={() => setKind(k.id)}
                className={`mb-btn !px-3 !py-1 !text-[13.5px] ${
                  active ? "mb-btn-active" : ""
                }`}
              >
                {k.label}
              </button>
            );
          })}
        </div>

        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          required
          placeholder={`Save a ${kind} from this book...`}
          className="w-full resize-none border-b border-[#3e271a]/35 bg-transparent py-1.5 text-[16px] leading-relaxed text-[#22160f] outline-none placeholder:italic placeholder:text-[#866d55] focus:border-[#8f3d24]"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-[13.5px] text-[#3e271a]">
            <label className="flex items-center gap-1.5">
              <span>Page</span>
              <input
                type="number"
                min={1}
                value={page}
                onChange={(e) => setPage(e.target.value)}
                placeholder="opt."
                className="w-14 border-b border-[#3e271a]/35 bg-transparent px-1 text-center outline-none"
              />
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="accent-[#8f3d24]"
              />
              Private
            </label>
          </div>
          <button type="submit" className="mb-btn mb-btn-active !px-4 !py-1 !text-[14px]">
            Save memento
          </button>
        </div>
      </form>

      <p className="mt-auto pt-1 text-center text-[13.5px] text-[#5e442c]">9</p>
    </div>
  );
}

export function MyMementosRightPage({
  bookKey,
  bookTitle,
  record,
  patch,
}: {
  bookKey: string;
  bookTitle: string;
  record: BookRecord;
  patch: (next: Partial<BookRecord>) => void;
}) {
  const [sentId, setSentId] = useState<string | null>(null);
  const items = record.mementos || [];
  const isFinished = record.status === "finished";

  const sendToMoodBoard = (m: MementoEntry) => {
    const key = `inkmood_moodboard_v2_${bookKey}`;
    try {
      const raw = window.localStorage.getItem(key);
      const parsed = raw
        ? JSON.parse(raw)
        : { theme: "coffee", items: [], doodleDataUrl: null };
      const existing = Array.isArray(parsed.items) ? parsed.items : [];
      const z = existing.reduce((acc: number, it: { z?: number }) => Math.max(acc, it.z || 0), 0) + 1;
      const nextItem = {
        id: `ji-mem-${Date.now()}`,
        kind: m.kind === "keepsake" ? "cutout" : "text",
        content: m.body,
        x: 10 + ((existing.length * 11) % 52),
        y: 12 + ((existing.length * 9) % 48),
        scale: 1,
        rotation: existing.length % 2 === 0 ? -3 : 3,
        z,
      };
      window.localStorage.setItem(
        key,
        JSON.stringify({ ...parsed, items: [...existing, nextItem] })
      );
      setSentId(m.id);
      setTimeout(() => setSentId((cur) => (cur === m.id ? null : cur)), 2500);
    } catch {
      // Ignore storage failures
    }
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
      className="mb-page-inner gap-3.5 !py-5"
    >
      <div className="border-b border-[#3e271a]/35 pb-2">
        <p className="text-[11.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
          Saved Collection
        </p>
        <h2 className="mt-0.5 text-[1.35em] font-semibold text-[#22160f]">
          {items.length} {items.length === 1 ? "Memento" : "Mementos"}
        </h2>
      </div>

      {items.length === 0 ? (
        <p className="my-auto text-center text-[15px] italic text-[#5e4736]">
          Nothing kept yet. Save a quote, note, thought, or keepsake on the left.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((m) => (
            <article
              key={m.id}
              className="space-y-1.5 rounded-[3px] border border-[#9c6639]/35 bg-[#faf1da] p-3"
            >
              <div className="flex items-center justify-between gap-2 text-[12px] uppercase tracking-[0.12em] text-[#8f3d24]">
                <span>
                  {m.kind}
                  {m.page ? ` · p. ${m.page}` : ""}
                </span>
                <div className="flex items-center gap-2 normal-case tracking-normal text-[#5e4736]">
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        mementos: items.map((x) =>
                          x.id === m.id ? { ...x, isPrivate: !x.isPrivate } : x
                        ),
                      })
                    }
                    className="inline-flex items-center gap-1 hover:text-[#22160f]"
                  >
                    {m.isPrivate && <Lock className="h-3 w-3" aria-hidden="true" />}
                    {m.isPrivate ? "Private" : "Shared"}
                  </button>
                  <button
                    type="button"
                    aria-label="Remove memento"
                    onClick={() =>
                      patch({ mementos: items.filter((x) => x.id !== m.id) })
                    }
                    className="hover:text-[#8f3d24]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <p className="font-handwritten text-[20px] leading-snug text-[#22160f]">
                {m.kind === "quote" ? `“${m.body}”` : m.body}
              </p>
              <button
                type="button"
                onClick={() => sendToMoodBoard(m)}
                className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#8f3d24] underline underline-offset-4 hover:opacity-80"
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {sentId === m.id ? "Added to mood board" : "Add to mood board"}
              </button>
            </article>
          ))}
        </div>
      )}

      {/* Passport Stamp — strictly for FINISHED books only */}
      {isFinished && (
        <div className="mt-auto flex items-center justify-center pt-2">
          <div className="inline-block -rotate-3 rounded-full border-2 border-dashed border-[#8f3d24] px-5 py-2 text-center text-[#8f3d24]">
            <p className="text-[10px] uppercase tracking-[0.22em]">
              {BRAND_PASSPORT}
            </p>
            <p className="text-[15px] font-bold uppercase tracking-[0.14em]">
              Finished
            </p>
            <p className="max-w-[160px] truncate text-[11px] italic">
              {bookTitle}
            </p>
          </div>
        </div>
      )}

      <p className="pt-1 text-center text-[13.5px] text-[#5e442c]">10</p>
    </div>
  );
}
