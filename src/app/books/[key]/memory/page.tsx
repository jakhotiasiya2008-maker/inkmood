"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Globe,
  ImagePlus,
  Lock,
  Palette,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useInkmood } from "@/components/InkmoodProvider";
import type { MemoryItem, MemoryItemType } from "@/lib/types";

const CARD_THEMES = [
  { id: "plum", name: "Deep Plum", bg: "#4A3347", text: "#F7F1E6" },
  { id: "sage", name: "Sage Linen", bg: "#687A60", text: "#F7F1E6" },
  { id: "parchment", name: "Warm Paper", bg: "#F4EDE1", text: "#241E1A" },
  { id: "espresso", name: "Lamp-lit Dark", bg: "#221C19", text: "#F1E8DC" },
  { id: "terracotta", name: "Soft Terracotta", bg: "#A85844", text: "#F7F1E6" },
] as const;

const STICKERS = ["🌿", "☕", "🕯️", "🌙", "📖", "🥀", "🗝️", "✨", "💌", "🍄"];

export default function MemoryPageRoute() {
  const params = useParams<{ key: string }>();
  const router = useRouter();
  const {
    books,
    getMemoryPage,
    updateMemoryPage,
    addMemoryItem,
    toggleMemoryItemShare,
    deleteMemoryItem,
    saveBoard,
    showToast,
  } = useInkmood();

  const book = useMemo(
    () => books.find((b) => b.open_library_key === params.key) ?? null,
    [books, params.key]
  );

  const memory = book ? getMemoryPage(book.id) : undefined;
  const isPrivate = memory?.is_private ?? true;
  const feelings = memory?.feelings ?? [];
  const characters = memory?.favorite_characters ?? [];
  const items = memory?.items ?? [];

  const [newFeeling, setNewFeeling] = useState("");
  const [newChar, setNewChar] = useState("");
  const [addType, setAddType] = useState<MemoryItemType>("quote");
  const [content, setContent] = useState("");
  const [pageRef, setPageRef] = useState("");
  const [mood, setMood] = useState("");
  const [cardModalItem, setCardModalItem] = useState<MemoryItem | null>(null);
  const [selectedCardTheme, setSelectedCardTheme] =
    useState<(typeof CARD_THEMES)[number]["id"]>("plum");
  const fileRef = useRef<HTMLInputElement>(null);

  if (!book) {
    return (
      <div className="py-20 text-center">
        <p className="font-serif-display text-2xl font-semibold">Book not found</p>
        <Link href="/bookshelf" className="mt-4 inline-block text-sm text-[var(--accent)]">
          Back to Bookshelf
        </Link>
      </div>
    );
  }

  const handleAddFeeling = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFeeling.trim()) return;
    if (!feelings.includes(newFeeling.trim())) {
      updateMemoryPage(book.id, { feelings: [...feelings, newFeeling.trim()] });
    }
    setNewFeeling("");
  };

  const handleAddChar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChar.trim()) return;
    if (!characters.includes(newChar.trim())) {
      updateMemoryPage(book.id, {
        favorite_characters: [...characters, newChar.trim()],
      });
    }
    setNewChar("");
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    addMemoryItem(book.id, {
      type: addType,
      content: content.trim(),
      page_ref: pageRef.trim() || undefined,
      mood: mood.trim() || feelings[0] || "Quiet",
      is_shared: false,
      card_theme: addType === "quote" ? "plum" : "parchment",
    });
    setContent("");
    setPageRef("");
    setMood("");
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      addMemoryItem(book.id, {
        type: "photo",
        content: String(reader.result || ""),
        label: file.name,
        mood: feelings[0] || "Memory",
        is_shared: false,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSaveCardAsBoard = () => {
    if (!cardModalItem) return;
    const theme =
      CARD_THEMES.find((t) => t.id === selectedCardTheme) || CARD_THEMES[0];
    const board = saveBoard({
      book_id: book.id,
      title: `${book.title} — Quote Card`,
      caption: `Saved from my Memory Page (${cardModalItem.mood || "reading note"}).`,
      template_id: theme.id === "sage" ? "cottagecore" : "dark-academia",
      canvas_json: {
        background: theme.bg,
        backgroundPattern: "paper",
        width: 600,
        height: 750,
        elements: [
          {
            id: `qc-1`,
            type: "quote",
            x: 10,
            y: 26,
            width: 80,
            height: 36,
            rotation: 0,
            zIndex: 2,
            content: cardModalItem.content,
            author: `${book.title} · ${book.author}`,
            color: theme.text,
            bgColor: "transparent",
            fontSize: 22,
            fontFamily: "serif",
            align: "center",
          },
          {
            id: `qc-2`,
            type: "text",
            x: 15,
            y: 72,
            width: 70,
            height: 8,
            rotation: 0,
            zIndex: 1,
            content: (cardModalItem.mood || book.author).toUpperCase(),
            color: theme.text,
            fontSize: 12,
            fontFamily: "mono",
            align: "center",
          },
        ],
      },
      palette: [theme.bg, theme.text, "#A85844", "#687A60"],
      preview_url: null,
      spoiler_progress_pct: 0,
      spoiler_page: null,
      rights_confirmed: true,
      status: "draft",
      published_at: null,
    });
    setCardModalItem(null);
    showToast("Quote card saved as a Mood Board draft!");
    router.push(`/boards/${board.id}/edit`);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/books/${book.open_library_key}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {book.title}
        </Link>

        {/* Private by default toggle */}
        <button
          type="button"
          onClick={() => updateMemoryPage(book.id, { is_private: !isPrivate })}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            isPrivate
              ? "bg-[var(--plum)] text-[#F7F1E6]"
              : "bg-[var(--sage)] text-[#F7F1E6]"
          }`}
        >
          {isPrivate ? (
            <>
              <Lock className="h-3.5 w-3.5" /> Private · Only you
            </>
          ) : (
            <>
              <Globe className="h-3.5 w-3.5" /> Shared · Selected
            </>
          )}
        </button>
      </div>

      <header className="space-y-1">
        <p className="font-mono-note text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
          Memory Page
        </p>
        <h1 className="font-serif-display text-3xl font-semibold tracking-tight">
          {book.title}
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          by {book.author} · Private by default. You choose what to share.
        </p>
      </header>

      {/* Feelings & Favorite Characters */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <section className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
          <h2 className="font-serif-display text-base font-semibold">
            Feelings &amp; Mood
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {feelings.map((f) => (
              <span
                key={f}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--plum)] px-3 py-1 text-xs font-medium text-[#F7F1E6]"
              >
                {f}
                <button
                  type="button"
                  onClick={() =>
                    updateMemoryPage(book.id, {
                      feelings: feelings.filter((x) => x !== f),
                    })
                  }
                  aria-label={`Remove ${f}`}
                >
                  <X className="h-3 w-3 opacity-80" />
                </button>
              </span>
            ))}
          </div>
          <form onSubmit={handleAddFeeling} className="flex gap-2">
            <input
              value={newFeeling}
              onChange={(e) => setNewFeeling(e.target.value)}
              placeholder="e.g. Wonder, cozy..."
              className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              className="rounded-xl bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-hover)]"
            >
              Add
            </button>
          </form>
        </section>

        <section className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
          <h2 className="font-serif-display text-base font-semibold">
            Favorite Characters
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {characters.map((c) => (
              <span
                key={c}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium"
              >
                {c}
                <button
                  type="button"
                  onClick={() =>
                    updateMemoryPage(book.id, {
                      favorite_characters: characters.filter((x) => x !== c),
                    })
                  }
                  aria-label={`Remove ${c}`}
                >
                  <X className="h-3 w-3 opacity-60" />
                </button>
              </span>
            ))}
          </div>
          <form onSubmit={handleAddChar} className="flex gap-2">
            <input
              value={newChar}
              onChange={(e) => setNewChar(e.target.value)}
              placeholder="Add a character..."
              className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              className="rounded-xl bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-hover)]"
            >
              Add
            </button>
          </form>
        </section>
      </div>

      {/* Add Quote / Note / Photo / Sticker */}
      <section className="space-y-3 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {(["quote", "note"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setAddType(t)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize ${
                  addType === t
                    ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "bg-[var(--surface)] text-[var(--ink-muted)]"
                }`}
              >
                {t === "quote" ? "Short quote" : "Personal note"}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoUpload}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--surface)]"
            >
              <ImagePlus className="h-3.5 w-3.5 text-[var(--accent)]" />
              Photo
            </button>
          </div>
        </div>

        <form onSubmit={handleAddItem} className="space-y-3">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={3}
            placeholder={
              addType === "quote"
                ? "Type a short favorite line from the book..."
                : "Write how this book felt, where you were reading it..."
            }
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
          />
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={pageRef}
              onChange={(e) => setPageRef(e.target.value)}
              placeholder="Page / Ch. (optional)"
              className="w-36 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs"
            />
            <input
              value={mood}
              onChange={(e) => setMood(e.target.value)}
              placeholder="Mood tag (optional)"
              className="w-36 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs"
            />
            <button
              type="submit"
              className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Save to Memory Page
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border)] pt-3">
          <span className="mr-1 text-[11px] text-[var(--ink-faint)]">
            Stickers:
          </span>
          {STICKERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() =>
                addMemoryItem(book.id, {
                  type: "sticker",
                  content: s,
                  is_shared: false,
                })
              }
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--surface)] text-base transition hover:scale-110"
            >
              {s}
            </button>
          ))}
        </div>
      </section>

      {/* Saved Memories */}
      <section className="space-y-4">
        {items.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-[var(--border-strong)] p-10 text-center text-sm text-[var(--ink-muted)]">
            Your Memory Page is waiting for its first quote, note, or sticker.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {items.map((item) => (
              <article
                key={item.id}
                className={`relative rounded-2xl border border-[var(--border)] p-4 shadow-xs ${
                  item.type === "note"
                    ? "bg-[var(--surface)] pt-6"
                    : "bg-[var(--bg-elevated)]"
                }`}
              >
                {item.type === "note" && (
                  <div className="washi-tape absolute -top-2 left-1/2 h-4 w-16 -translate-x-1/2 rotate-1 rounded-xs" />
                )}

                {item.type === "quote" && (
                  <p className="font-serif-display text-sm italic leading-relaxed">
                    “{item.content}”
                  </p>
                )}
                {item.type === "note" && (
                  <p className="text-sm leading-relaxed">{item.content}</p>
                )}
                {item.type === "photo" && (
                  <img
                    src={item.content}
                    alt={item.label || "Memory photo"}
                    className="h-44 w-full rounded-xl object-cover"
                  />
                )}
                {item.type === "sticker" && (
                  <div className="py-3 text-center text-4xl">{item.content}</div>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 text-[11px] text-[var(--ink-faint)]">
                  <span>
                    {item.page_ref ? `${item.page_ref} · ` : ""}
                    {item.mood || item.type}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {(item.type === "quote" || item.type === "note") && (
                      <button
                        type="button"
                        onClick={() => setCardModalItem(item)}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 font-semibold text-[var(--accent)]"
                      >
                        <Palette className="h-3 w-3" />
                        Turn into card
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleMemoryItemShare(book.id, item.id)}
                      className="rounded-full px-2 py-1 hover:bg-[var(--surface)]"
                      title={item.is_shared ? "Shared" : "Private"}
                    >
                      {item.is_shared ? (
                        <Globe className="h-3.5 w-3.5 text-[var(--sage)]" />
                      ) : (
                        <Lock className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMemoryItem(book.id, item.id)}
                      className="rounded-full p-1 hover:text-[var(--danger)]"
                      aria-label="Delete memory"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Turn Quote/Note into Card Modal */}
      {cardModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md space-y-4 rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-display text-xl font-semibold">
                Turn into card
              </h2>
              <button
                type="button"
                onClick={() => setCardModalItem(null)}
                className="rounded-full p-1 hover:bg-[var(--surface)]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {(() => {
              const t =
                CARD_THEMES.find((x) => x.id === selectedCardTheme) ||
                CARD_THEMES[0];
              return (
                <div
                  className="flex aspect-[4/5] flex-col items-center justify-center rounded-2xl p-8 text-center shadow-md transition-colors"
                  style={{ backgroundColor: t.bg, color: t.text }}
                >
                  <p className="font-serif-display text-lg italic leading-relaxed">
                    “{cardModalItem.content}”
                  </p>
                  <span className="mt-4 text-xs uppercase tracking-[0.18em] opacity-75">
                    {book.title} · {book.author}
                  </span>
                </div>
              );
            })()}

            <div className="flex flex-wrap gap-2">
              {CARD_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedCardTheme(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                    selectedCardTheme === t.id
                      ? "border-[var(--accent)] ring-1 ring-[var(--accent)]"
                      : "border-[var(--border)]"
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-black/15"
                    style={{ backgroundColor: t.bg }}
                  />
                  {t.name}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleSaveCardAsBoard}
              className="w-full rounded-full bg-[var(--accent)] py-2.5 text-xs font-semibold text-[var(--accent-ink)]"
            >
              Open in Mood Board Studio
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
