"use client";

import React, { useMemo, useState } from "react";
import type {
  BookRecord,
  BookReview,
  BookReviewCraftRatings,
  SpoilerMode,
} from "@/lib/library-store";
import { formatSpoilerTag, getTrackUnit, isHiddenByShield } from "@/lib/spoiler-shield";

const stopFlip = (e: React.SyntheticEvent) => e.stopPropagation();

const CRAFT_KEYS: Array<{ key: keyof BookReviewCraftRatings; label: string }> = [
  { key: "plot", label: "Plot" },
  { key: "characters", label: "Characters" },
  { key: "writing", label: "Writing" },
  { key: "ending", label: "Ending" },
];

const REACTION_LABELS = [
  "Cozy",
  "Couldn’t put down",
  "Made me cry",
  "Thought-provoking",
  "Slow burn",
  "Unforgettable ending",
];

const SAMPLE_REVIEWS: BookReview[] = [
  {
    id: "v2-sample-rev-1",
    author: "Clara M.",
    rating: 4.5,
    craftRatings: { plot: 4, characters: 5, writing: 5 },
    reactions: ["Cozy", "Thought-provoking"],
    body: "Rich atmosphere and tender pacing. Best read slowly beside a warm lamp.",
    spoiler: false,
    isSample: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "v2-sample-rev-2",
    author: "Julian R.",
    rating: 4,
    craftRatings: { characters: 4.5, ending: 4 },
    reactions: ["Made me cry"],
    body: "A quiet turning point stayed with me long after I closed the cover.",
    spoiler: false,
    isSample: true,
    createdAt: "2026-01-02T00:00:00.000Z",
  },
];

function formatStars(rating: number): string {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5 ? 1 : 0;
  return "★".repeat(full) + (half ? "½" : "");
}

function HalfStarInput({
  value,
  onChange,
}: {
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Overall rating">
      {[1, 2, 3, 4, 5].map((star) => {
        const isFull = value >= star;
        const isHalf = !isFull && value >= star - 0.5;
        return (
          <span key={star} className="relative inline-flex h-8 w-8 items-center justify-center">
            <span
              aria-hidden="true"
              className={`pointer-events-none text-[28px] leading-none ${
                isFull || isHalf ? "text-[#8f3d24]" : "text-[#9c7d5e]/45"
              }`}
            >
              {isFull ? "★" : isHalf ? "⯪" : "☆"}
            </span>
            {/* Left half -> star - 0.5 */}
            <button
              type="button"
              aria-label={`Rate ${star - 0.5} stars`}
              aria-pressed={value === star - 0.5}
              onClick={() => onChange(value === star - 0.5 ? 0 : star - 0.5)}
              className="absolute inset-y-0 left-0 w-1/2 cursor-pointer focus-visible:outline-1 focus-visible:outline-[#8f3d24]"
            />
            {/* Right half -> star */}
            <button
              type="button"
              aria-label={`Rate ${star} star${star === 1 ? "" : "s"}`}
              aria-pressed={value === star}
              onClick={() => onChange(value === star ? 0 : star)}
              className="absolute inset-y-0 right-0 w-1/2 cursor-pointer focus-visible:outline-1 focus-visible:outline-[#8f3d24]"
            />
          </span>
        );
      })}
      <span className="ml-2 text-[14.5px] italic text-[#5e4736]">
        {value > 0 ? `${value.toFixed(1)} / 5` : "Not rated"}
      </span>
    </div>
  );
}

export function UpdatedReviewsLeftPage({
  record,
  patch,
}: {
  record: BookRecord;
  patch: (next: Partial<BookRecord>) => void;
}) {
  const [rating, setRating] = useState(0);
  const [craft, setCraft] = useState<BookReviewCraftRatings>({});
  const [reactions, setReactions] = useState<string[]>([]);
  const [body, setBody] = useState("");
  const [spoiler, setSpoiler] = useState(false);

  const { avg, count } = useMemo(() => {
    const real = record.reviews.filter((r) => !r.isSample && r.rating > 0);
    if (real.length === 0) return { avg: null, count: 0 };
    const sum = real.reduce((a, r) => a + r.rating, 0);
    return { avg: Math.round((sum / real.length) * 10) / 10, count: real.length };
  }, [record.reviews]);

  const toggleReaction = (label: string) => {
    setReactions((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0 && !body.trim() && reactions.length === 0) return;
    const rev: BookReview = {
      id: `rev-${Date.now()}`,
      author: "You",
      rating,
      craftRatings: Object.keys(craft).length > 0 ? craft : undefined,
      reactions: reactions.length > 0 ? reactions : undefined,
      body: body.trim(),
      spoiler,
      createdAt: new Date().toISOString(),
    };
    patch({ reviews: [rev, ...record.reviews] });
    setRating(0);
    setCraft({});
    setReactions([]);
    setBody("");
    setSpoiler(false);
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
          Chapter II · Reviews
        </p>
        <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[1.45em] font-semibold text-[#22160f]">
            Write a Review
          </h2>
          <p className="text-[14px] italic text-[#5e4736]">
            {avg !== null ? `${avg.toFixed(1)} / 5 (${count})` : "No ratings yet"}
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-3.5">
        <div>
          <p className="mb-1 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#5e4736]">
            Overall (half stars)
          </p>
          <HalfStarInput value={rating} onChange={setRating} />
        </div>

        {/* Optional craft ratings */}
        <div className="space-y-1.5 border-t border-[#3e271a]/15 pt-2.5">
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#5e4736]">
            Optional ratings
          </p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[13.5px]">
            {CRAFT_KEYS.map(({ key, label }) => {
              const val = craft[key] || 0;
              return (
                <div key={key} className="flex items-center justify-between gap-1.5">
                  <span className="text-[#3e271a]">{label}</span>
                  <div className="flex items-center gap-1">
                    <select
                      aria-label={`${label} rating`}
                      value={val}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        setCraft((prev) => {
                          const next = { ...prev };
                          if (n === 0) delete next[key];
                          else next[key] = n;
                          return next;
                        });
                      }}
                      className="rounded-[2px] border border-[#3e271a]/30 bg-[#faf1da] px-1.5 py-0.5 text-[12.5px] text-[#22160f] outline-none"
                    >
                      <option value={0}>—</option>
                      {[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((n) => (
                        <option key={n} value={n}>
                          {n.toFixed(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* One-tap reactions with text labels */}
        <div className="space-y-1.5 border-t border-[#3e271a]/15 pt-2.5">
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#5e4736]">
            One-tap reactions
          </p>
          <div className="flex flex-wrap gap-1.5">
            {REACTION_LABELS.map((label) => {
              const active = reactions.includes(label);
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleReaction(label)}
                  className={`rounded-[2px] border px-2.5 py-0.5 text-[12.5px] transition ${
                    active
                      ? "border-[#8f3d24] bg-[#8f3d24] text-[#fdf6e8]"
                      : "border-[#3e271a]/25 bg-[#f7ebd2]/75 text-[#3e271a] hover:border-[#8f3d24]"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          placeholder="Your thoughts (optional)..."
          className="w-full resize-none border-b border-[#3e271a]/35 bg-transparent py-1 text-[16px] leading-snug text-[#22160f] outline-none placeholder:italic placeholder:text-[#866d55] focus:border-[#8f3d24]"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex cursor-pointer items-center gap-1.5 text-[14px] text-[#3e271a]">
            <input
              type="checkbox"
              checked={spoiler}
              onChange={(e) => setSpoiler(e.target.checked)}
              className="accent-[#8f3d24]"
            />
            Contains spoilers
          </label>
          <button type="submit" className="mb-btn mb-btn-active !px-4 !py-1 !text-[14.5px]">
            Save review
          </button>
        </div>
      </form>

      <p className="mt-auto pt-1 text-center text-[13.5px] text-[#5e442c]">5</p>
    </div>
  );
}

export function UpdatedReviewsRightPage({
  record,
  shieldOn,
  spoilerMode = "safe",
  patch,
}: {
  record: BookRecord;
  shieldOn: boolean;
  spoilerMode?: SpoilerMode;
  patch?: (next: Partial<BookRecord>) => void;
}) {
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const showingSamples = record.reviews.length === 0;
  const list = showingSamples ? SAMPLE_REVIEWS : record.reviews;
  const reported = record.reportedSpoilers || [];
  const trackUnit = getTrackUnit(record);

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
          Reader Notes
        </p>
        <h2 className="mt-0.5 text-[1.35em] font-semibold text-[#22160f]">
          {showingSamples ? "Sample Reviews" : "Reviews"}
        </h2>
      </div>

      <div className="space-y-3.5">
        {list.map((rev, idx) => {
          const isHidden = isHiddenByShield(rev, record, spoilerMode) && !revealed[rev.id];
          const tagLabel = formatSpoilerTag(rev, trackUnit);
          const isReported = reported.includes(rev.id);
          const folded = isHidden && shieldOn;
          const tilt = idx % 2 === 0 ? "-rotate-[0.8deg]" : "rotate-[0.8deg]";
          const craftEntries = rev.craftRatings
            ? CRAFT_KEYS.filter(({ key }) => (rev.craftRatings?.[key] || 0) > 0)
            : [];
          return (
            <article
              key={rev.id}
              className={`rounded-[3px] border border-[#9c6639]/35 bg-[#faf1da] p-4 shadow-sm ${tilt}`}
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#9c6639]/20 pb-1.5">
                <p className="text-[16px] font-semibold text-[#22160f]">
                  {rev.author}
                  {rev.isSample && (
                    <span className="ml-1.5 text-[13px] font-normal italic text-[#8f3d24]">
                      (Sample)
                    </span>
                  )}
                </p>
                {rev.rating > 0 && (
                  <span className="text-[15px] tracking-wider text-[#8f3d24]">
                    {formatStars(rev.rating)}{" "}
                    <span className="text-[12.5px] text-[#5e4736]">
                      ({rev.rating.toFixed(1)})
                    </span>
                  </span>
                )}
              </div>

              {craftEntries.length > 0 && (
                <p className="mt-1.5 text-[12.5px] italic text-[#5e4736]">
                  {craftEntries
                    .map(({ key, label }) => `${label} ${rev.craftRatings?.[key]?.toFixed(1)}`)
                    .join(" · ")}
                </p>
              )}

              {rev.reactions && rev.reactions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {rev.reactions.map((rx) => (
                    <span
                      key={rx}
                      className="rounded-[2px] border border-[#8f3d24]/30 bg-[#8f3d24]/8 px-2 py-0.5 text-[11.5px] font-semibold text-[#8f3d24]"
                    >
                      {rx}
                    </span>
                  ))}
                </div>
              )}

              {folded ? (
                <div className="mt-2 flex items-center justify-between gap-2">
                  <p className="text-[14.5px] font-semibold italic text-[#8f3d24]">
                    Hidden · {tagLabel || "Spoiler"}
                  </p>
                  {spoilerMode === "peek" && (
                    <button
                      type="button"
                      onClick={() => setRevealed((p) => ({ ...p, [rev.id]: true }))}
                      className="text-[13.5px] font-semibold text-[#8f3d24] underline"
                    >
                      Peek
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {rev.body && (
                    <p className="mt-2 font-handwritten text-[20px] leading-[1.32] text-[#281a0e]">
                      “{rev.body}”
                    </p>
                  )}
                  {patch && !rev.isSample && (
                    <div className="mt-1.5 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          if (reported.includes(rev.id)) return;
                          patch({ reportedSpoilers: [...reported, rev.id] });
                        }}
                        className="text-[11px] text-[#5e4736] underline hover:text-[#8f3d24]"
                      >
                        {isReported ? "Reported" : "Report spoiler"}
                      </button>
                    </div>
                  )}
                </>
              )}
            </article>
          );
        })}
      </div>

      <p className="mt-auto pt-1 text-center text-[13.5px] text-[#5e442c]">6</p>
    </div>
  );
}
