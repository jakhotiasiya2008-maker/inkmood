"use client";

import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Plus, Trash2 } from "lucide-react";
import type { Book } from "@/lib/types";
import { BookCover } from "./BookCover";

interface CustomShelf {
  id: string;
  name: string;
  bookKeys: string[];
}

const SHELF_STORAGE_KEY = "inkmood_custom_shelves_v1";

export function PersonalizedBookshelf({
  books,
  onOpenBook,
}: {
  books: Book[];
  onOpenBook: (book: Book) => void;
}) {
  const [shelves, setShelves] = useState<CustomShelf[]>([]);
  const [newShelfName, setNewShelfName] = useState("");
  const [showAddShelf, setShowAddShelf] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  // Load persisted custom shelves
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SHELF_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CustomShelf[];
        if (Array.isArray(parsed)) {
          setShelves(parsed);
          setLoaded(true);
          return;
        }
      }
    } catch {
      // Fall through to default shelf
    }
    setShelves([
      {
        id: "shelf-main",
        name: "My Main Shelf",
        bookKeys: books.map((b) => b.open_library_key),
      },
    ]);
    setLoaded(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep any newly added books present on the first shelf
  useEffect(() => {
    if (!loaded) return;
    setShelves((prev) => {
      if (prev.length === 0) {
        return [{ id: "shelf-main", name: "My Main Shelf", bookKeys: books.map((b) => b.open_library_key) }];
      }
      const placed = new Set(prev.flatMap((s) => s.bookKeys));
      const missing = books
        .map((b) => b.open_library_key)
        .filter((k) => !placed.has(k));
      if (missing.length === 0) return prev;
      return prev.map((s, idx) =>
        idx === 0 ? { ...s, bookKeys: [...s.bookKeys, ...missing] } : s
      );
    });
  }, [books, loaded]);

  // Persist changes
  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(SHELF_STORAGE_KEY, JSON.stringify(shelves));
    } catch {
      // Ignore storage quota errors
    }
  }, [shelves, loaded]);

  const bookMap = new Map(books.map((b) => [b.open_library_key, b]));

  const handleCreateShelf = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShelfName.trim()) return;
    setShelves((prev) => [
      ...prev,
      { id: `shelf-${Date.now()}`, name: newShelfName.trim(), bookKeys: [] },
    ]);
    setNewShelfName("");
    setShowAddShelf(false);
  };

  const handleMoveOrder = (shelfId: string, bookKey: string, dir: -1 | 1) => {
    setShelves((prev) =>
      prev.map((s) => {
        if (s.id !== shelfId) return s;
        const keys = [...s.bookKeys];
        const i = keys.indexOf(bookKey);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= keys.length) return s;
        [keys[i], keys[j]] = [keys[j], keys[i]];
        return { ...s, bookKeys: keys };
      })
    );
  };

  const handleMoveToShelf = (bookKey: string, targetShelfId: string) => {
    setShelves((prev) =>
      prev.map((s) => {
        const cleaned = s.bookKeys.filter((k) => k !== bookKey);
        if (s.id === targetShelfId) {
          return { ...s, bookKeys: [...cleaned, bookKey] };
        }
        return { ...s, bookKeys: cleaned };
      })
    );
  };

  const handleDeleteShelf = (shelfId: string) => {
    if (shelves.length <= 1) return;
    const removed = shelves.find((s) => s.id === shelfId);
    const rest = shelves.filter((s) => s.id !== shelfId);
    if (removed && removed.bookKeys.length > 0) {
      rest[0] = {
        ...rest[0],
        bookKeys: [...rest[0].bookKeys, ...removed.bookKeys],
      };
    }
    setShelves(rest);
  };

  return (
    <div className="space-y-6">
      {/* Shelf creation controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm italic text-[#d8c4a4]">
          Tap a book to open it, or arrange and group books onto your own wooden shelves.
        </p>
        <button
          type="button"
          onClick={() => setShowAddShelf((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded border border-[#a57c46] bg-[#3b2415] px-3 py-1.5 text-xs font-semibold text-[#f3e4bd] hover:bg-[#4e301d]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          {showAddShelf ? "Cancel" : "New shelf"}
        </button>
      </div>

      {showAddShelf && (
        <form onSubmit={handleCreateShelf} className="flex flex-wrap items-center gap-2 rounded border border-[#a57c46]/45 bg-[#2a1a10] p-3">
          <input
            value={newShelfName}
            onChange={(e) => setNewShelfName(e.target.value)}
            placeholder="Shelf name (e.g. Rainy Sundays, Favorites)..."
            required
            className="min-w-[200px] flex-1 rounded border border-[#a57c46]/40 bg-[#1f130c] px-3 py-1.5 text-sm text-[#f3e4bd] outline-none placeholder:text-[#9c8468]"
          />
          <button
            type="submit"
            className="rounded border border-[#c28e97] bg-[#6b2d38] px-3.5 py-1.5 text-xs font-semibold text-[#fdf5e6]"
          >
            Create shelf
          </button>
        </form>
      )}

      {/* Personalized Wooden Shelves */}
      {shelves.map((shelf) => {
        const shelfBooks = shelf.bookKeys
          .map((k) => bookMap.get(k))
          .filter((b): b is Book => Boolean(b));

        return (
          <section
            key={shelf.id}
            aria-label={shelf.name}
            className="rounded-[4px] border-2 border-[#4d2f18] bg-[#21140d] shadow-xl"
          >
            {/* Brass nameplate header */}
            <div className="flex items-center justify-between gap-2 border-b border-[#5b3820] bg-[#2d1c12] px-4 py-2">
              <h2 className="font-serif-display text-base font-semibold tracking-wide text-[#e5c583]">
                {shelf.name}
                <span className="ml-2 text-xs font-normal italic text-[#bfa582]">
                  ({shelfBooks.length})
                </span>
              </h2>
              {shelves.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDeleteShelf(shelf.id)}
                  aria-label={`Remove shelf ${shelf.name}`}
                  className="text-[#bfa582] hover:text-[#f3e4bd]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Wooden plank + books */}
            <div className="overflow-x-auto px-4 pb-0 pt-5">
              {shelfBooks.length === 0 ? (
                <p className="pb-5 text-sm italic text-[#9c8468]">
                  This shelf is waiting — move any book here using its shelf menu.
                </p>
              ) : (
                <div className="flex items-end gap-4 pb-2">
                  {shelfBooks.map((book, idx) => {
                    const isSel = selectedKey === book.open_library_key;
                    return (
                      <div key={book.open_library_key} className="flex shrink-0 flex-col items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedKey((cur) =>
                              cur === book.open_library_key ? null : book.open_library_key
                            )
                          }
                          onDoubleClick={() => onOpenBook(book)}
                          className={`group relative overflow-hidden rounded-[2px] shadow-[0_12px_20px_-6px_rgba(0,0,0,0.7)] transition hover:-translate-y-1 ${
                            isSel ? "ring-2 ring-[#e5c583]" : ""
                          }`}
                          title={`${book.title} — click to arrange or open`}
                        >
                          <BookCover
                            title={book.title}
                            author={book.author}
                            src={book.cover_url}
                            className="aspect-[2/3] h-auto w-[96px] rounded-none sm:w-[112px]"
                          />
                        </button>
                        <p className="w-[100px] truncate text-center text-[11px] text-[#e5d2ab] sm:w-[112px]">
                          {book.title}
                        </p>
                        {isSel && (
                          <div className="flex flex-col items-center gap-1 rounded border border-[#a57c46]/45 bg-[#2d1c12] p-1.5 text-[11px] text-[#f3e4bd]">
                            <button
                              type="button"
                              onClick={() => onOpenBook(book)}
                              className="w-full rounded bg-[#6b2d38] px-2 py-0.5 font-semibold text-[#fdf5e6]"
                            >
                              Open Book
                            </button>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                aria-label="Move left"
                                disabled={idx === 0}
                                onClick={() => handleMoveOrder(shelf.id, book.open_library_key, -1)}
                                className="rounded border border-[#a57c46]/40 px-1.5 py-0.5 disabled:opacity-35"
                              >
                                <ArrowLeft className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                aria-label="Move right"
                                disabled={idx === shelfBooks.length - 1}
                                onClick={() => handleMoveOrder(shelf.id, book.open_library_key, 1)}
                                className="rounded border border-[#a57c46]/40 px-1.5 py-0.5 disabled:opacity-35"
                              >
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            </div>
                            {shelves.length > 1 && (
                              <select
                                aria-label="Move to shelf"
                                value={shelf.id}
                                onChange={(e) =>
                                  handleMoveToShelf(book.open_library_key, e.target.value)
                                }
                                className="w-full rounded border border-[#a57c46]/40 bg-[#1f130c] px-1 py-0.5 text-[10.5px] text-[#f3e4bd]"
                              >
                                {shelves.map((opt) => (
                                  <option key={opt.id} value={opt.id}>
                                    {opt.name}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Wooden plank edge */}
            <div className="h-4 w-full border-t border-[#8a5d34]/50 bg-gradient-to-b from-[#5d3a1f] via-[#3e2412] to-[#231309] shadow-inner" />
          </section>
        );
      })}
    </div>
  );
}
