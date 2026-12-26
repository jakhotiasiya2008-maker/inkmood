"use client";

import React, { useState } from "react";
import { Lock } from "lucide-react";
import type {
  BookDebate,
  BookRecord,
  ChapterComment,
  ChapterCommentReply,
  SpoilerMode,
} from "@/lib/library-store";
import {
  formatSpoilerTag,
  getReaderPosition,
  getTrackUnit,
  isHiddenByShield,
} from "@/lib/spoiler-shield";
import { CharacterSketchesPanel } from "./CharacterSketchesPanel";
import { PlaylistsPanel, toSpotifyEmbedUrl } from "./PlaylistsPanel";
import { MoodBoardJournal } from "./MoodBoardJournal";
import {
  InlineCommentBubble,
  InlineCommentsDrawer,
} from "./InlineCommentsDrawer";

const stopFlip = (e: React.SyntheticEvent) => e.stopPropagation();

const BIG_CAFE_TABLES = [
  { id: "characters", label: "Characters", note: "Draw or upload character sketches" },
  { id: "moodboards", label: "Mood Boards", note: "Journal collage, doodle pen & PNG export" },
  { id: "playlists", label: "Playlists", note: "Public Spotify links (never autoplays)" },
  { id: "plot", label: "Plot", note: "Twists, pacing & turning points" },
  { id: "ending", label: "Ending", note: "Keep behind Spoiler Shield while reading" },
  { id: "debate", label: "Open Debate", note: "Multi-side debates — change your vote anytime" },
];

const SAMPLE_DEBATES: BookDebate[] = [
  {
    id: "sample-debate-1",
    prompt: "Did the main turning point feel earned?",
    sides: [
      { id: "s1", label: "Completely earned", votes: 3 },
      { id: "s2", label: "A bit sudden", votes: 2 },
      { id: "s3", label: "Still thinking it over", votes: 1 },
    ],
    myVoteSideId: null,
    isSample: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

export function BookCafeLeftPage({
  record,
  selectedChapter,
  activeView,
  shieldOn = true,
  spoilerMode = "safe",
  onSelectChapter,
  onSelectView,
  onOpenReflection,
  patch,
}: {
  record: BookRecord;
  selectedChapter: number;
  activeView: "chapter" | "debate" | "characters" | "playlists" | "moodboards";
  shieldOn?: boolean;
  spoilerMode?: SpoilerMode;
  onSelectChapter: (ch: number) => void;
  onSelectView: (v: "chapter" | "debate" | "characters" | "playlists" | "moodboards") => void;
  onOpenReflection?: () => void;
  patch: (next: Partial<BookRecord>) => void;
}) {
  const [cafeSize, setCafeSize] = useState<"small" | "big">(
    activeView === "chapter" ? "small" : "big"
  );
  const [showAheadChapters, setShowAheadChapters] = useState(false);
  const chapterCount = Math.max(1, Math.min(200, record.chapterCount || 5));
  const isFinished = record.status === "finished";
  const trackUnit = getTrackUnit(record);
  const currentPage = record.progress.currentPage || 0;
  const totalPages = record.progress.totalPages || 0;
  const pagesPerChapter = totalPages > 0 ? totalPages / chapterCount : 0;
  const maxUnlockedChapter =
    spoilerMode === "all" || !shieldOn || isFinished
      ? chapterCount
      : trackUnit === "chapter"
      ? (record.currentChapter || 0) > 0
        ? Math.max(1, record.currentChapter || 1)
        : chapterCount
      : currentPage <= 0 || pagesPerChapter <= 0
      ? chapterCount
      : Math.max(1, Math.ceil(currentPage / pagesPerChapter));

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
          Chapter III · Community
        </p>
        <h2 className="mt-0.5 text-[1.45em] font-semibold text-[#22160f]">
          The Book Cafe
        </h2>
      </div>

      {/* Big Cafe vs Small Cafe switch */}
      <div className="flex gap-2">
        <button
          type="button"
          aria-pressed={cafeSize === "small"}
          onClick={() => {
            setCafeSize("small");
            onSelectView("chapter");
          }}
          className={`mb-btn flex-1 !px-3 !py-1 !text-[14px] ${
            cafeSize === "small" ? "mb-btn-active" : ""
          }`}
        >
          Small Cafe (Chapters)
        </button>
        <button
          type="button"
          aria-pressed={cafeSize === "big"}
          onClick={() => {
            setCafeSize("big");
            onSelectView("debate");
          }}
          className={`mb-btn flex-1 !px-3 !py-1 !text-[14px] ${
            cafeSize === "big" ? "mb-btn-active" : ""
          }`}
        >
          Big Cafe (Whole Book)
        </button>
      </div>

      {cafeSize === "small" ? (
        <div className="space-y-3">
          <label className="flex items-baseline gap-2.5 text-[15px] text-[#3e271a]">
            <span className="font-semibold">Number of chapters</span>
            <input
              type="number"
              min={1}
              max={200}
              inputMode="numeric"
              value={chapterCount}
              onChange={(e) => {
                const n = Math.max(1, Math.min(200, Math.floor(Number(e.target.value) || 1)));
                patch({ chapterCount: n });
                if (selectedChapter > n) onSelectChapter(n);
              }}
              className="w-16 border-b-2 border-[#3e271a]/45 bg-transparent px-1 pb-0.5 text-center font-semibold text-[#22160f] outline-none focus:border-[#8f3d24]"
            />
          </label>

          <p className="text-[13px] italic text-[#5e4736]">
            Pick a chapter table to join or leave a quiet comment:
          </p>

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {Array.from({ length: Math.min(chapterCount, 24) }, (_, i) => i + 1)
              .filter((ch) => showAheadChapters || ch <= maxUnlockedChapter)
              .map((ch) => {
                const count = (record.chapterComments?.[ch] || []).length;
                const active = selectedChapter === ch;
                return (
                  <button
                    key={ch}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectChapter(ch)}
                    className={`rounded-[3px] border px-2.5 py-2 text-center text-[14px] transition ${
                      active
                        ? "border-[#8f3d24] bg-[#8f3d24] font-semibold text-[#fdf6e8]"
                        : "border-[#3e271a]/25 bg-[#faf1da] text-[#22160f] hover:border-[#8f3d24]"
                    }`}
                  >
                    <span className="block">Ch. {ch}</span>
                    {count > 0 && (
                      <span
                        className={`block text-[11px] ${
                          active ? "text-[#fdf6e8]/85" : "text-[#8f3d24]"
                        }`}
                      >
                        {count} {count === 1 ? "note" : "notes"}
                      </span>
                    )}
                  </button>
                );
              })}
          </div>
          {maxUnlockedChapter < Math.min(chapterCount, 24) && (
            <button
              type="button"
              onClick={() => setShowAheadChapters((v) => !v)}
              className="text-[12.5px] font-semibold text-[#8f3d24] underline underline-offset-2"
            >
              {showAheadChapters
                ? `Hide chapters ahead of ${trackUnit === "chapter" ? `Ch. ${record.currentChapter || 0}` : `page ${currentPage}`}`
                : `Later chapters hidden (ahead of ${trackUnit === "chapter" ? `Ch. ${record.currentChapter || 0}` : `page ${currentPage}`}) — show anyway`}
            </button>
          )}
          {chapterCount > 24 && (
            <label className="flex items-center gap-2 text-[13.5px] text-[#5e4736]">
              <span>Jump to chapter:</span>
              <input
                type="number"
                min={1}
                max={chapterCount}
                value={selectedChapter}
                onChange={(e) => {
                  const n = Math.max(1, Math.min(chapterCount, Math.floor(Number(e.target.value) || 1)));
                  onSelectChapter(n);
                }}
                className="w-16 border-b border-[#3e271a]/35 bg-transparent px-1 text-center text-[#22160f] outline-none"
              />
            </label>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {BIG_CAFE_TABLES.map((t) =>
            t.id === "debate" || t.id === "characters" || t.id === "playlists" || t.id === "moodboards" ? (
              <button
                key={t.id}
                type="button"
                aria-pressed={activeView === t.id}
                onClick={() => onSelectView(t.id as "debate" | "characters" | "playlists" | "moodboards")}
                className={`block w-full rounded-[3px] border px-3.5 py-2.5 text-left transition ${
                  activeView === t.id
                    ? "border-[#8f3d24] bg-[#8f3d24] text-[#fdf6e8]"
                    : "border-[#3e271a]/25 bg-[#faf1da] text-[#22160f] hover:border-[#8f3d24]"
                }`}
              >
                <p className="text-[16px] font-semibold">{t.label}</p>
                <p
                  className={`text-[13px] italic ${
                    activeView === t.id ? "text-[#fdf6e8]/85" : "text-[#5e4736]"
                  }`}
                >
                  {t.note}
                </p>
              </button>
            ) : (
              <div
                key={t.id}
                className="rounded-[3px] border border-[#3e271a]/25 bg-[#faf1da] px-3.5 py-2.5"
              >
                <p className="text-[16px] font-semibold text-[#22160f]">{t.label}</p>
                <p className="text-[13px] italic text-[#5e4736]">{t.note}</p>
              </div>
            )
          )}
        </div>
      )}

      {/* Final reflection room (unlocked on finishing) */}
      <div className="mt-auto rounded-[3px] border border-[#9c6639]/35 bg-[#f7ebd2]/80 px-3.5 py-2.5 text-[14px]">
        <div className="flex items-center justify-between gap-2 font-semibold text-[#22160f]">
          <span className="inline-flex items-center gap-2">
            {!isFinished && <Lock className="h-3.5 w-3.5 text-[#8f3d24]" aria-hidden="true" />}
            Final Reflection Room
          </span>
          {isFinished && onOpenReflection && (
            <button
              type="button"
              onClick={onOpenReflection}
              className="text-[12.5px] font-semibold text-[#8f3d24] underline"
            >
              Open
            </button>
          )}
        </div>
        <p className="mt-0.5 text-[13px] italic text-[#5e4736]">
          {isFinished
            ? "Unlocked — share how the ending felt whenever you’re ready."
            : "Unlocks automatically once you mark this book Finished in Overview."}
        </p>
      </div>

      <p className="pt-1 text-center text-[13.5px] text-[#5e442c]">7</p>
    </div>
  );
}

export function BookCafeRightPage({
  bookKey,
  bookTitle,
  bookAuthor,
  bookCoverUrl,
  record,
  chapter,
  activeView,
  shieldOn,
  spoilerMode = "safe",
  patch,
}: {
  bookKey: string;
  bookTitle?: string;
  bookAuthor?: string;
  bookCoverUrl?: string | null;
  record: BookRecord;
  chapter: number;
  activeView: "chapter" | "debate" | "characters" | "playlists" | "moodboards";
  shieldOn: boolean;
  spoilerMode?: SpoilerMode;
  patch: (next: Partial<BookRecord>) => void;
}) {
  const trackUnit = getTrackUnit(record);
  const myPos = getReaderPosition(record);
  const [body, setBody] = useState("");
  const [spoiler, setSpoiler] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [tagValue, setTagValue] = useState<string>(String(chapter || myPos || 1));
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [openReplyId, setOpenReplyId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [showChapterSong, setShowChapterSong] = useState(false);
  const [chapterDrawerOpen, setChapterDrawerOpen] = useState(false);

  const reported = record.reportedSpoilers || [];
  const reportSpoiler = (id: string) => {
    if (reported.includes(id)) return;
    patch({ reportedSpoilers: [...reported, id] });
  };

  // Debate form state (Stage 6)
  const [showDebateForm, setShowDebateForm] = useState(false);
  const [debatePrompt, setDebatePrompt] = useState("");
  const [sideInputs, setSideInputs] = useState<string[]>(["", ""]);

  if (activeView === "characters") {
    return (
      <CharacterSketchesPanel record={record} shieldOn={shieldOn} patch={patch} />
    );
  }

  if (activeView === "playlists") {
    return <PlaylistsPanel record={record} patch={patch} />;
  }

  if (activeView === "moodboards") {
    return (
      <MoodBoardJournal
        bookKey={bookKey}
        bookTitle={bookTitle}
        bookAuthor={bookAuthor}
        bookCoverUrl={bookCoverUrl}
        characters={record.characters || []}
      />
    );
  }

  if (activeView === "debate") {
    const stored = record.debates || [];
    const debates = stored.length > 0 ? stored : SAMPLE_DEBATES;

    const handleVote = (debateId: string, sideId: string) => {
      const source = stored.length > 0 ? stored : SAMPLE_DEBATES;
      const next = source.map((d) => {
        if (d.id !== debateId) return d;
        const prevVote = d.myVoteSideId;
        const nextVote = prevVote === sideId ? null : sideId;
        return {
          ...d,
          myVoteSideId: nextVote,
          sides: d.sides.map((s) => {
            let v = s.votes;
            if (s.id === prevVote) v = Math.max(0, v - 1);
            if (s.id === nextVote) v = v + 1;
            return { ...s, votes: v };
          }),
        };
      });
      patch({ debates: next });
    };

    const handleCreateDebate = (e: React.FormEvent) => {
      e.preventDefault();
      const cleaned = sideInputs.map((s) => s.trim()).filter(Boolean);
      if (!debatePrompt.trim() || cleaned.length < 2) return;
      const created: BookDebate = {
        id: `deb-${Date.now()}`,
        prompt: debatePrompt.trim(),
        sides: cleaned.map((label, i) => ({
          id: `side-${Date.now()}-${i}`,
          label,
          votes: 0,
        })),
        myVoteSideId: null,
        createdAt: new Date().toISOString(),
      };
      const base = stored.length > 0 ? stored : [];
      patch({ debates: [created, ...base] });
      setDebatePrompt("");
      setSideInputs(["", ""]);
      setShowDebateForm(false);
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
              Open Debate
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowDebateForm((v) => !v)}
            className="mb-btn !px-3 !py-1 !text-[13.5px]"
          >
            {showDebateForm ? "Cancel" : "Start a debate"}
          </button>
        </div>

        {showDebateForm && (
          <form
            onSubmit={handleCreateDebate}
            className="space-y-2 rounded-[3px] border border-[#9c6639]/35 bg-[#faf1da] p-3"
          >
            <input
              value={debatePrompt}
              onChange={(e) => setDebatePrompt(e.target.value)}
              placeholder="Ask a question with 2 or more sides..."
              required
              className="w-full border-b border-[#3e271a]/35 bg-transparent py-1 text-[15px] outline-none"
            />
            {sideInputs.map((val, i) => (
              <input
                key={i}
                value={val}
                onChange={(e) =>
                  setSideInputs((prev) =>
                    prev.map((x, idx) => (idx === i ? e.target.value : x))
                  )
                }
                placeholder={`Side ${i + 1}`}
                required={i < 2}
                className="w-full border-b border-[#3e271a]/25 bg-transparent py-0.5 text-[14.5px] outline-none"
              />
            ))}
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setSideInputs((prev) => [...prev, ""])}
                className="text-[13px] font-semibold text-[#8f3d24] underline"
              >
                + Add another side
              </button>
              <button type="submit" className="mb-btn mb-btn-active !px-3.5 !py-1 !text-[13.5px]">
                Open debate
              </button>
            </div>
          </form>
        )}

        <div className="space-y-3.5">
          {debates.map((d) => {
            const totalVotes = d.sides.reduce((acc, s) => acc + s.votes, 0);
            return (
              <article
                key={d.id}
                className="space-y-2 rounded-[3px] border border-[#9c6639]/35 bg-[#faf1da] p-3.5"
              >
                <p className="text-[16px] font-semibold text-[#22160f]">
                  {d.prompt}{" "}
                  {d.isSample && (
                    <span className="text-[13px] font-normal italic text-[#8f3d24]">
                      (Sample)
                    </span>
                  )}
                </p>
                <p className="text-[12.5px] italic text-[#5e4736]">
                  Tap a side to vote — tap another anytime to change your vote.
                </p>
                <div className="space-y-1.5">
                  {d.sides.map((s) => {
                    const selected = d.myVoteSideId === s.id;
                    const pct = totalVotes > 0 ? Math.round((s.votes / totalVotes) * 100) : 0;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => handleVote(d.id, s.id)}
                        className={`relative flex w-full items-center justify-between overflow-hidden rounded-[2px] border px-3 py-1.5 text-left text-[14.5px] transition ${
                          selected
                            ? "border-[#8f3d24] font-semibold text-[#22160f]"
                            : "border-[#3e271a]/25 text-[#3e271a] hover:border-[#8f3d24]"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 bg-[#8f3d24]/15 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                        <span className="relative z-10">
                          {selected ? "● " : "○ "}
                          {s.label}
                        </span>
                        <span className="relative z-10 text-[13px] text-[#5e4736]">
                          {s.votes} ({pct}%)
                        </span>
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>

        <p className="mt-auto pt-1 text-center text-[13.5px] text-[#5e442c]">8</p>
      </div>
    );
  }

  const userComments = record.chapterComments?.[chapter] || [];
  const sampleFallback: ChapterComment[] =
    userComments.length === 0
      ? [
          {
            id: `sample-ch-${chapter}`,
            author: "Eleanor",
            body: "What line or image stood out most to you in this chapter?",
            spoiler: false,
            isSample: true,
            createdAt: "2026-01-01T00:00:00.000Z",
            replies: [],
          },
        ]
      : [];
  const comments = userComments.length > 0 ? userComments : sampleFallback;

  const handlePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    const entry: ChapterComment = {
      id: `chc-${Date.now()}`,
      author: "You",
      body: body.trim(),
      spoiler: spoiler || isEnding,
      tagKind: trackUnit,
      tagValue: Math.max(1, Math.floor(Number(tagValue) || chapter || 1)),
      isEnding,
      createdAt: new Date().toISOString(),
      replies: [],
    };
    const prevMap = record.chapterComments || {};
    patch({
      chapterComments: {
        ...prevMap,
        [chapter]: [entry, ...(prevMap[chapter] || [])],
      },
    });
    setBody("");
    setSpoiler(false);
    setIsEnding(false);
  };

  const handleReply = (commentId: string) => {
    const text = (replyDrafts[commentId] || "").trim();
    if (!text) return;
    const rep: ChapterCommentReply = {
      id: `chr-${Date.now()}`,
      author: "You",
      body: text,
      createdAt: new Date().toISOString(),
    };
    const prevMap = record.chapterComments || {};
    patch({
      chapterComments: {
        ...prevMap,
        [chapter]: (prevMap[chapter] || []).map((c) =>
          c.id === commentId ? { ...c, replies: [...c.replies, rep] } : c
        ),
      },
    });
    setReplyDrafts((p) => ({ ...p, [commentId]: "" }));
    setOpenReplyId(null);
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
          Small Cafe Table
        </p>
        <div className="flex items-center justify-between gap-2">
          <h2 className="mt-0.5 text-[1.4em] font-semibold text-[#22160f]">
            Chapter {chapter}
          </h2>
          <InlineCommentBubble
            count={userComments.length}
            label={`Chapter ${chapter}`}
            onClick={() => setChapterDrawerOpen(true)}
          />
        </div>
        <p className="text-[14px] italic text-[#5e4736]">
          Share a reaction right under this chapter — posting is always optional.
        </p>
        {(() => {
          const chSong = (record.soundtrack || []).find((s) => s.chapter === chapter);
          const embed = chSong ? toSpotifyEmbedUrl(chSong.spotifyUrl) : null;
          if (!chSong || !embed) return null;
          return (
            <div className="mt-2 space-y-1.5">
              <button
                type="button"
                onClick={() => setShowChapterSong((v) => !v)}
                className="mb-btn !px-3 !py-1 !text-[13px]"
              >
                {showChapterSong ? "Hide chapter song" : "Play this chapter’s song"}
              </button>
              {showChapterSong && (
                <iframe
                  src={embed}
                  title={chSong.title}
                  width="100%"
                  height="80"
                  loading="lazy"
                  allow="encrypted-media"
                  className="rounded-[2px] border border-[#3e271a]/20"
                />
              )}
            </div>
          );
        })()}
      </div>

      {/* Wattpad-style comment form with pre-filled editable tag + Ending option */}
      <form onSubmit={handlePost} className="space-y-2 border-b border-[#3e271a]/20 pb-3">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={2}
          placeholder={`Write a thought on Chapter ${chapter}...`}
          className="w-full resize-none border-b border-[#3e271a]/35 bg-transparent py-1 text-[15.5px] text-[#22160f] outline-none placeholder:italic placeholder:text-[#866d55] focus:border-[#8f3d24]"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
          <div className="flex flex-wrap items-center gap-2.5 text-[#3e271a]">
            <label className="flex items-center gap-1">
              <span>{trackUnit === "page" ? "Page" : "Ch."}</span>
              <input
                type="number"
                min={1}
                value={tagValue}
                onChange={(e) => setTagValue(e.target.value)}
                className="w-12 border-b border-[#3e271a]/35 bg-transparent text-center outline-none"
              />
            </label>
            <label className="flex cursor-pointer items-center gap-1">
              <input
                type="checkbox"
                checked={isEnding}
                onChange={(e) => setIsEnding(e.target.checked)}
                className="accent-[#8f3d24]"
              />
              Ending
            </label>
            <label className="flex cursor-pointer items-center gap-1">
              <input
                type="checkbox"
                checked={spoiler}
                onChange={(e) => setSpoiler(e.target.checked)}
                className="accent-[#8f3d24]"
              />
              Spoiler
            </label>
          </div>
          <button type="submit" className="mb-btn mb-btn-active !px-3.5 !py-1 !text-[13.5px]">
            Post comment
          </button>
        </div>
      </form>

      {/* Comments list: hidden items show ONLY their chapter/page/Ending tag */}
      <div className="space-y-3">
        {comments.map((c) => {
          const isHidden = isHiddenByShield(c, record, spoilerMode) && !revealed[c.id];
          const tagLabel = formatSpoilerTag(c, trackUnit) || `Chapter ${chapter}`;
          const isReported = reported.includes(c.id);
          return (
            <article
              key={c.id}
              className="space-y-1.5 rounded-[3px] border border-[#9c6639]/30 bg-[#faf1da] px-3.5 py-2.5"
            >
              {isHidden ? (
                <div className="flex items-center justify-between gap-2 text-[13.5px]">
                  <span className="font-semibold italic text-[#8f3d24]">
                    Hidden · {tagLabel}
                  </span>
                  {spoilerMode === "peek" && (
                    <button
                      type="button"
                      onClick={() => setRevealed((p) => ({ ...p, [c.id]: true }))}
                      className="text-[12.5px] font-semibold text-[#8f3d24] underline"
                    >
                      Peek
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="font-semibold text-[#22160f]">
                      {c.author}
                      {c.isSample && (
                        <span className="ml-1.5 font-normal italic text-[#8f3d24]">
                          (Sample)
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#8f3d24]/12 px-1.5 py-0.5 text-[11px] font-semibold text-[#8f3d24]">
                        {tagLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => reportSpoiler(c.id)}
                        className="text-[11px] text-[#5e4736] underline hover:text-[#8f3d24]"
                      >
                        {isReported ? "Reported" : "Report spoiler"}
                      </button>
                    </div>
                  </div>
                  <p className="text-[15.5px] leading-snug text-[#281b10]">{c.body}</p>
                </>
              )}

              {!c.isSample && !isHidden && (
                <button
                  type="button"
                  onClick={() => setOpenReplyId((cur) => (cur === c.id ? null : c.id))}
                  className="text-[12.5px] font-semibold text-[#8f3d24] hover:underline"
                >
                  Reply
                </button>
              )}

              {!isHidden && c.replies.length > 0 && (
                <div className="space-y-1 border-l-2 border-[#3e271a]/20 pl-2.5 pt-1 text-[13.5px] text-[#3a2a1e]">
                  {c.replies.map((r) => {
                    const rRep = reported.includes(r.id);
                    return (
                      <div key={r.id} className="flex items-baseline justify-between gap-2">
                        <p>
                          <strong>{r.author}:</strong> {r.body}
                        </p>
                        <button
                          type="button"
                          onClick={() => reportSpoiler(r.id)}
                          className="shrink-0 text-[10.5px] text-[#5e4736] underline"
                        >
                          {rRep ? "Reported" : "Report spoiler"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {openReplyId === c.id && (
                <div className="flex items-baseline gap-2 pt-1 text-[14px]">
                  <input
                    value={replyDrafts[c.id] || ""}
                    onChange={(e) =>
                      setReplyDrafts((p) => ({ ...p, [c.id]: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleReply(c.id);
                      }
                    }}
                    placeholder="Write a reply..."
                    className="flex-1 border-b border-[#3e271a]/35 bg-transparent py-0.5 text-[#22160f] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleReply(c.id)}
                    className="text-[13px] font-semibold text-[#8f3d24]"
                  >
                    Send
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <p className="mt-auto pt-1 text-center text-[13.5px] text-[#5e442c]">8</p>

      <InlineCommentsDrawer
        open={chapterDrawerOpen}
        title={`Chapter ${chapter} comments`}
        comments={userComments.map((c) => ({
          id: c.id,
          author: c.author,
          body: c.body,
          createdAt: c.createdAt,
        }))}
        onClose={() => setChapterDrawerOpen(false)}
        onAddComment={(text) => {
          const entry: ChapterComment = {
            id: `chc-${Date.now()}`,
            author: "You",
            body: text,
            spoiler: false,
            createdAt: new Date().toISOString(),
            replies: [],
          };
          const prevMap = record.chapterComments || {};
          patch({
            chapterComments: {
              ...prevMap,
              [chapter]: [entry, ...(prevMap[chapter] || [])],
            },
          });
        }}
      />
    </div>
  );
}
