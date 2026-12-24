"use client";

import React, { useRef, useState } from "react";
import { Compass, ImagePlus, KeyRound, Leaf, Music, ShieldCheck } from "lucide-react";
import type { JourneyCharacter, JourneyStoryStop } from "@/data/overviews/types";

function getSpotifyEmbedUrl(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    if (!u.hostname.includes("spotify.com")) return null;
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null;
    const type = parts[parts.length - 2];
    const id = parts[parts.length - 1];
    if (!["track", "album", "playlist", "episode"].includes(type)) return null;
    return `https://open.spotify.com/embed/${type}/${id}`;
  } catch {
    return null;
  }
}

export function InkTrailDecoration() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 260 28"
      className="mx-auto my-1 h-6 w-52 text-[#5c3c1e]/55"
      fill="none"
    >
      <path
        d="M8 14 C56 4, 88 24, 132 14 C176 4, 206 24, 252 14"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      {/* Tiny ink footprints along the trail */}
      <ellipse cx="44" cy="11" rx="2.6" ry="1.4" fill="currentColor" transform="rotate(-12 44 11)" />
      <ellipse cx="92" cy="17" rx="2.6" ry="1.4" fill="currentColor" transform="rotate(10 92 17)" />
      <ellipse cx="144" cy="12" rx="2.6" ry="1.4" fill="currentColor" transform="rotate(-8 144 12)" />
      <ellipse cx="198" cy="17" rx="2.6" ry="1.4" fill="currentColor" transform="rotate(12 198 17)" />
    </svg>
  );
}

export function WaxSealDot({ label }: { label: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full bg-[#6b2d38] px-2.5 py-0.5 font-mono-note text-[9px] font-bold uppercase tracking-[0.14em] text-[#f5e7c8] shadow-xs"
    >
      {label}
    </span>
  );
}

export function JourneyStoryPage({
  stops,
  moodItems,
}: {
  stops: JourneyStoryStop[];
  moodItems: Array<{ label: string; color: string }>;
}) {
  return (
    <div className="flex flex-1 flex-col gap-3">
      <div className="flex items-center justify-between border-b border-[#5c3c1e]/35 pb-1.5">
        <span className="inline-flex items-center gap-1.5 font-mono-note text-[10px] uppercase tracking-[0.18em] text-[#6b2d38]">
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          Reader&apos;s Journey Map
        </span>
        <Leaf className="h-3.5 w-3.5 text-[#5a6b3e]/75" aria-hidden="true" />
      </div>

      {stops.map((stop, idx) => (
        <div key={stop.id} className="relative pl-4">
          {/* Winding ink marker dot */}
          <span
            aria-hidden="true"
            className="absolute left-0 top-1.5 h-2 w-2 rounded-full bg-[#6b2d38]"
          />
          {idx < stops.length - 1 && (
            <span
              aria-hidden="true"
              className="absolute bottom-[-14px] left-[3.5px] top-4 border-l border-dashed border-[#5c3c1e]/45"
            />
          )}
          <p className="font-mono-note text-[9.5px] uppercase tracking-[0.16em] text-[#7a522c]">
            {stop.label}
          </p>
          <h3 className="font-serif-display text-[1.15em] font-semibold leading-tight text-[#2b1d10]">
            {stop.heading}
          </h3>
          <p className="mt-0.5 text-[13px] leading-relaxed text-[#3b2a18]">
            {stop.body}
          </p>
          <p className="mt-0.5 text-[11px] italic text-[#6e5232]">
            — {stop.marginNote}
          </p>
        </div>
      ))}

      <InkTrailDecoration />

      {/* Mood board woven directly into the trail */}
      <div className="pt-0.5">
        <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-[#4a2c18]">
          <KeyRound className="h-3.5 w-3.5 text-[#7a522c]" aria-hidden="true" />
          {moodItems.map((m) => (
            <span key={m.label} className="inline-flex items-center gap-1">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-full border border-[#3b2a18]/30"
                style={{ backgroundColor: m.color }}
              />
              {m.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function JourneyCharactersTrail({
  characters,
  imagesMap,
  onUploadImage,
  spoilerHidden,
}: {
  characters: JourneyCharacter[];
  imagesMap: Record<string, string>;
  onUploadImage: (charId: string, dataUrl: string) => void;
  spoilerHidden: boolean;
}) {
  const [rightsOk, setRightsOk] = useState(false);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const handleFile = (charId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!rightsOk) {
      alert("Please tick the rights box before adding a portrait image.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      onUploadImage(charId, String(reader.result || ""));
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  return (
    <div className="flex flex-1 flex-col gap-2.5">
      <div className="flex items-center justify-between border-b border-[#5c3c1e]/35 pb-1">
        <span className="font-mono-note text-[10px] uppercase tracking-[0.18em] text-[#6b2d38]">
          Companions Along the Trail
        </span>
        <label className="flex items-center gap-1 text-[10px] text-[#5c462f]">
          <input
            type="checkbox"
            checked={rightsOk}
            onChange={(e) => setRightsOk(e.target.checked)}
          />
          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          Rights OK
        </label>
      </div>

      <div className="flex flex-col gap-2.5">
        {characters.map((ch) => {
          const imgSrc = imagesMap[ch.id];
          return (
            <div
              key={ch.id}
              className={`flex items-start gap-2.5 border-b border-dashed border-[#5c3c1e]/25 pb-2 last:border-b-0 ${
                spoilerHidden ? "blur-xs select-none" : ""
              }`}
            >
              {/* Empty framed portrait where the reader can add an image */}
              <div className="shrink-0">
                <input
                  ref={(el) => {
                    inputRefs.current[ch.id] = el;
                  }}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFile(ch.id, e)}
                />
                <button
                  type="button"
                  onClick={() => inputRefs.current[ch.id]?.click()}
                  title={`Add portrait for ${ch.name}`}
                  aria-label={`Add portrait for ${ch.name}`}
                  className="flex h-14 w-12 items-center justify-center overflow-hidden rounded-t-full border-2 border-[#4a2c18] bg-[#f4e6c2]/70 text-[#6e5232] hover:border-[#6b2d38]"
                >
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={ch.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImagePlus className="h-4 w-4 opacity-70" aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className="min-w-0 flex-1 text-[12px]">
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <span className="font-serif-display text-[14px] font-semibold text-[#2b1d10]">
                    {ch.name}
                  </span>
                  <span className="text-[10px] italic text-[#6e5232]">
                    {ch.traits.join(" · ")}
                  </span>
                </div>
                <p className="mt-0.5 leading-snug text-[#3b2a18]">{ch.intro}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-[#5c462f]">
                  <span className="inline-flex gap-0.5">
                    {ch.colors.map((c) => (
                      <span
                        key={c}
                        aria-hidden="true"
                        className="inline-block h-2.5 w-2.5 rounded-full border border-[#3b2a18]/30"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </span>
                  <span>{ch.objects.join(", ")}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function TravellingMusicStop({
  spotifyUrl,
  onSaveUrl,
}: {
  spotifyUrl: string;
  onSaveUrl: (url: string) => void;
}) {
  const [draft, setDraft] = useState(spotifyUrl);
  const embed = spotifyUrl ? getSpotifyEmbedUrl(spotifyUrl) : null;

  return (
    <div className="border-t border-dashed border-[#5c3c1e]/35 pt-2.5">
      <div className="mb-1.5 flex items-center gap-1.5 font-mono-note text-[10px] uppercase tracking-[0.16em] text-[#6b2d38]">
        <Music className="h-3.5 w-3.5" aria-hidden="true" />
        Travelling Music (No Autoplay)
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSaveUrl(draft.trim());
        }}
        className="flex gap-1.5 text-[12px]"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Paste public Spotify link..."
          className="flex-1 rounded border border-[#8b5a2b]/45 bg-[#f8edd1] px-2 py-1 outline-none"
        />
        <button type="submit" className="im-book-btn !px-2.5 !py-1 !text-[11px]">
          Set
        </button>
      </form>
      {embed && (
        <iframe
          src={embed}
          width="100%"
          height="80"
          loading="lazy"
          allow="encrypted-media"
          className="mt-2 rounded border-0"
          title="Travelling music playlist"
        />
      )}
    </div>
  );
}
