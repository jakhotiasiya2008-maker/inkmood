"use client";

import React, { useState } from "react";
import { Music, Trash2 } from "lucide-react";
import type { BookRecord, BookSoundtrackItem } from "@/lib/library-store";

const stopFlip = (e: React.SyntheticEvent) => e.stopPropagation();

export function toSpotifyEmbedUrl(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    if (!u.hostname.includes("spotify.com")) return null;
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null;
    const type = parts[parts.length - 2];
    const id = parts[parts.length - 1];
    if (!["track", "album", "playlist", "episode"].includes(type)) return null;
    return `https://open.spotify.com/embed/${type}/${id}?utm_source=generator`;
  } catch {
    return null;
  }
}

export function PlaylistsPanel({
  record,
  patch,
}: {
  record: BookRecord;
  patch: (next: Partial<BookRecord>) => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [chapter, setChapter] = useState("");
  const [officialSource, setOfficialSource] = useState("");
  const [activeEmbedId, setActiveEmbedId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const items = record.soundtrack || [];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!title.trim() || !toSpotifyEmbedUrl(url)) {
      setErr("Please enter a title and a valid public Spotify track, album, or playlist link.");
      return;
    }
    const chNum = chapter.trim() ? Math.max(1, Math.floor(Number(chapter) || 1)) : undefined;
    const entry: BookSoundtrackItem = {
      id: `song-${Date.now()}`,
      title: title.trim(),
      spotifyUrl: url.trim(),
      chapter: chNum,
      officialSource: officialSource.trim() || undefined,
      upvotes: 0,
      createdAt: new Date().toISOString(),
    };
    patch({ soundtrack: [entry, ...items] });
    setTitle("");
    setUrl("");
    setChapter("");
    setOfficialSource("");
    setShowForm(false);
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
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#3e271a]/35 pb-2">
        <div>
          <p className="text-[11.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
            Big Cafe Table
          </p>
          <h2 className="mt-0.5 text-[1.4em] font-semibold text-[#22160f]">
            Playlists
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="mb-btn !px-3 !py-1 !text-[13.5px]"
        >
          {showForm ? "Cancel" : "Add Spotify link"}
        </button>
      </div>

      <p className="text-[13.5px] italic text-[#5e4736]">
        Public Spotify embeds only — never autoplays. Attach a chapter number to show &ldquo;Play this chapter&rsquo;s song&rdquo; inside Small Cafe.
      </p>

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="space-y-2 rounded-[3px] border border-[#9c6639]/35 bg-[#faf1da] p-3"
        >
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="Song or playlist title..."
            className="w-full border-b border-[#3e271a]/35 bg-transparent py-1 text-[15px] outline-none"
          />
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
            placeholder="https://open.spotify.com/track/..."
            className="w-full border-b border-[#3e271a]/25 bg-transparent py-0.5 text-[14.5px] outline-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={1}
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              placeholder="Chapter # (optional)"
              className="border-b border-[#3e271a]/25 bg-transparent py-0.5 text-[14px] outline-none"
            />
            <input
              value={officialSource}
              onChange={(e) => setOfficialSource(e.target.value)}
              placeholder="Official source URL (optional)"
              className="border-b border-[#3e271a]/25 bg-transparent py-0.5 text-[14px] outline-none"
            />
          </div>
          {err && <p className="text-[12.5px] text-[#8f3d24]">{err}</p>}
          <div className="flex justify-end pt-1">
            <button type="submit" className="mb-btn mb-btn-active !px-3.5 !py-1 !text-[13.5px]">
              Save link
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <p className="my-auto text-center text-[15px] italic text-[#5e4736]">
          No songs added yet. Paste a public Spotify link above.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((song) => {
            const embedUrl = toSpotifyEmbedUrl(song.spotifyUrl);
            const open = activeEmbedId === song.id;
            return (
              <article
                key={song.id}
                className="space-y-2 rounded-[3px] border border-[#9c6639]/35 bg-[#faf1da] p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[15.5px] font-semibold text-[#22160f]">
                      <Music className="h-3.5 w-3.5 shrink-0 text-[#8f3d24]" aria-hidden="true" />
                      <span className="truncate">{song.title}</span>
                    </p>
                    <p className="text-[12.5px] italic text-[#5e4736]">
                      {song.chapter ? `Chapter ${song.chapter} · ` : "Whole book · "}
                      {song.officialSource
                        ? `Official author playlist (source: ${song.officialSource})`
                        : "Reader pick"}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${song.title}`}
                    onClick={() =>
                      patch({ soundtrack: items.filter((x) => x.id !== song.id) })
                    }
                    className="text-[#5e4736] hover:text-[#8f3d24]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {embedUrl && (
                  <button
                    type="button"
                    onClick={() => setActiveEmbedId(open ? null : song.id)}
                    className="mb-btn !px-3 !py-1 !text-[13px]"
                  >
                    {open ? "Hide player" : song.chapter ? "Play this chapter’s song" : "Show player"}
                  </button>
                )}

                {open && embedUrl && (
                  <iframe
                    src={embedUrl}
                    title={song.title}
                    width="100%"
                    height="80"
                    loading="lazy"
                    allow="encrypted-media"
                    className="rounded-[2px] border border-[#3e271a]/20"
                  />
                )}
              </article>
            );
          })}
        </div>
      )}

      <p className="mt-auto pt-1 text-center text-[13.5px] text-[#5e442c]">8</p>
    </div>
  );
}
