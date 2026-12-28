"use client";

import React, { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Disc3,
  ExternalLink,
  Eye,
  EyeOff,
  Pin,
  Play,
  X,
} from "lucide-react";
import { BRAND_MASTHEAD, BRAND_NAME } from "@/lib/brand";
import type { BookRecord } from "@/lib/library-store";
import {
  EXCERPT_PAGE_40,
  EXCERPT_PAGE_41,
  HANDBOOK_RULES_EXTRA,
  HANDBOOK_RULES_PRIMARY,
  SUMMER_AUTHOR,
  SUMMER_CAST,
  SUMMER_COMMUNITY_PROMPTS,
  SUMMER_FACTS,
  SUMMER_OVERVIEW_TEXT,
  SUMMER_PLAYLIST,
  SUMMER_QUOTES,
} from "@/lib/summer-site-data";
import { SUMMER_OF_SEVENTEEN_LINKS } from "@/lib/summer-of-seventeen";

export type SummerSection =
  | "contents"
  | "overview"
  | "characters"
  | "quotes"
  | "mementos"
  | "playlist"
  | "excerpt"
  | "reviews"
  | "community"
  | "author";

const SECTIONS: Array<{ id: SummerSection; num: string; title: string; sub: string }> = [
  { id: "overview", num: "I", title: "Overview", sub: "Vintage magazine spread & facts" },
  { id: "characters", num: "II", title: "Characters", sub: "Scrapbook flip cards for the cast" },
  { id: "quotes", num: "III", title: "Quotes", sub: "Torn-paper slips from the book" },
  { id: "mementos", num: "IV", title: "Mementos", sub: "Handbook Nobody Got & private notes" },
  { id: "playlist", num: "V", title: "Playlist", sub: "Veer's soundtrack (click to play)" },
  { id: "excerpt", num: "VI", title: "Excerpt", sub: "2:57 a.m. — Pages 40 & 41" },
  { id: "reviews", num: "VII", title: "Reviews", sub: "Reader review layout examples" },
  { id: "community", num: "VIII", title: "Community", sub: "Questions posted as Shelf Mate" },
  { id: "author", num: "IX", title: "Author", sub: "Vedant Baviskar & links" },
];

const PRIVATE_NOTES_KEY = "shelf_mate_sos_private_notes_v1";
const COMMUNITY_REPLIES_KEY = "shelf_mate_sos_community_replies_v1";

interface ReplyItem {
  id: string;
  promptId: string;
  author: string;
  body: string;
  isSpoiler: boolean;
  createdAt: string;
}

export function SummerOfSeventeenBook({
  record,
  onUpdateRecord,
  onClose,
}: {
  record: BookRecord;
  onUpdateRecord: (patch: Partial<BookRecord>) => void;
  onClose: () => void;
}) {
  const [section, setSection] = useState<SummerSection>("contents");
  const [flippedCast, setFlippedCast] = useState<Record<string, boolean>>({});
  const [showExtraRules, setShowExtraRules] = useState(false);
  const [playSpotify, setPlaySpotify] = useState(false);
  const [excerptMobilePage, setExcerptMobilePage] = useState<0 | 1>(0);
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<string, boolean>>({});

  // Private reader notes in Mementos
  const [noteDraft, setNoteDraft] = useState("");
  const [privateNotes, setPrivateNotes] = useState<Array<{ id: string; text: string; createdAt: string }>>([]);

  // Community replies
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyNames, setReplyNames] = useState<Record<string, string>>({});
  const [replySpoilers, setReplySpoilers] = useState<Record<string, boolean>>({});
  const [replies, setReplies] = useState<ReplyItem[]>([]);

  useEffect(() => {
    try {
      const savedNotes = window.localStorage.getItem(PRIVATE_NOTES_KEY);
      if (savedNotes) setPrivateNotes(JSON.parse(savedNotes));
      const savedReplies = window.localStorage.getItem(COMMUNITY_REPLIES_KEY);
      if (savedReplies) setReplies(JSON.parse(savedReplies));
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const idx = section === "contents" ? -1 : SECTIONS.findIndex((s) => s.id === section);
  const goPrev = () => {
    if (idx <= 0) setSection("contents");
    else setSection(SECTIONS[idx - 1].id);
  };
  const goNext = () => {
    if (idx < SECTIONS.length - 1) setSection(SECTIONS[idx + 1].id);
  };

  const addPrivateNote = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = noteDraft.trim();
    if (!clean) return;
    const next = [
      { id: `note-${Date.now()}`, text: clean, createdAt: new Date().toISOString() },
      ...privateNotes,
    ];
    setPrivateNotes(next);
    setNoteDraft("");
    try {
      window.localStorage.setItem(PRIVATE_NOTES_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  };

  const addReply = (e: React.FormEvent, promptId: string) => {
    e.preventDefault();
    const body = (replyDrafts[promptId] || "").trim();
    if (!body) return;
    const next: ReplyItem[] = [
      {
        id: `rep-${Date.now()}`,
        promptId,
        author: (replyNames[promptId] || "").trim() || "Reader",
        body,
        isSpoiler: Boolean(replySpoilers[promptId]),
        createdAt: new Date().toISOString(),
      },
      ...replies,
    ];
    setReplies(next);
    setReplyDrafts((d) => ({ ...d, [promptId]: "" }));
    setReplySpoilers((s) => ({ ...s, [promptId]: false }));
    try {
      window.localStorage.setItem(COMMUNITY_REPLIES_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  };

  // Renders left & right pages based on active section
  const renderSpread = (): { left: React.ReactNode; right: React.ReactNode } => {
    switch (section) {
      case "contents":
        return {
          left: (
            <div className="mb-page-inner items-center justify-center gap-4 text-center">
              <img
                src="/cover.png"
                alt="The Summer of Seventeen cover"
                className="mx-auto max-h-[68%] w-auto max-w-[82%] rounded-[3px] object-contain shadow-[0_18px_36px_rgba(32,16,8,0.34)]"
              />
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#8f3d24]">
                  Coming-of-Age Novel
                </p>
                <h2 className="mt-1 font-serif-display text-2xl font-bold text-[#22160f]">
                  The Summer of Seventeen
                </h2>
                <p className="text-sm italic text-[#5e4736]">
                  by Vedant Baviskar
                </p>
              </div>
            </div>
          ),
          right: (
            <div className="mb-page-inner gap-3">
              <div className="flex items-baseline justify-between gap-2 text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">{BRAND_NAME} Edition</span>
                <span className="text-[#5e4736]">Contents</span>
              </div>
              <div className="ed-double-rule" />
              <h2 className="font-serif-display text-3xl font-bold text-[#22160f]">
                Contents
              </h2>
              <nav aria-label="Book contents" className="mt-1 flex-1 space-y-1.5">
                {SECTIONS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSection(s.id)}
                    className="group flex w-full items-baseline gap-3 border-b border-[#3e271a]/15 py-2 text-left transition hover:border-[#8f3d24]/60 hover:bg-[#3e271a]/[0.04]"
                  >
                    <span className="w-8 shrink-0 font-serif-display text-xs font-semibold text-[#8f3d24]">
                      {s.num}.
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-serif-display text-lg font-semibold leading-tight text-[#22160f] group-hover:text-[#6b2230]">
                        {s.title}
                      </span>
                      <span className="block truncate text-xs italic text-[#634833]">
                        {s.sub}
                      </span>
                    </span>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-[#8f3d24]/60 transition group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </nav>
            </div>
          ),
        };

      case "overview":
        return {
          left: (
            <div className="mb-page-inner gap-3">
              <div className="flex items-baseline justify-between gap-2 text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">{BRAND_MASTHEAD}</span>
                <span className="text-[#5e4736]">Coming-of-Age · Young Adult</span>
              </div>
              <div className="ed-double-rule" />
              <header className="text-center">
                <h2 className="font-serif-display text-[clamp(28px,4vh,42px)] font-bold leading-[1.06] text-[#22160f]">
                  The Summer of Seventeen
                </h2>
                <p className="mt-1 text-[15px] italic text-[#5e4736]">
                  by Vedant Baviskar
                </p>
              </header>

              <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-[145px_1fr]">
                <img
                  src="/cover.png"
                  alt="The Summer of Seventeen paperback cover"
                  className="mx-auto w-[140px] rounded-[2px] object-contain shadow-[0_10px_22px_rgba(32,16,8,0.28)] sm:w-full"
                />
                <p className="ed-dropcap text-justify text-[15.5px] leading-[1.6] text-[#261910]">
                  {SUMMER_OVERVIEW_TEXT}
                </p>
              </div>

              <blockquote className="mt-auto border-y border-[#3e271a]/30 py-3 text-center font-serif-display text-[17px] italic leading-snug text-[#4d2618]">
                “Maybe love wasn&apos;t always the person who made you feel like
                you were living in a film.”
              </blockquote>
            </div>
          ),
          right: (
            <div className="mb-page-inner gap-4">
              <div className="flex items-baseline justify-between gap-2 text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">Gallery &amp; Book Facts</span>
                <span className="text-[#5e4736]">ISBN 9789334640229</span>
              </div>
              <div className="ed-double-rule" />

              {/* Polaroid & bonfire memories from the book's site */}
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { src: "/summer/polaroid-friends.jpg", caption: "Camp company" },
                  { src: "/summer/polaroid-trees.jpg", caption: "The pines" },
                  { src: "/summer/camp-bonfire.jpg", caption: "Sparks in the dark" },
                ].map((pic, i) => (
                  <figure
                    key={pic.src}
                    className={`rounded-[2px] border border-[#3e271a]/20 bg-[#fffaf0] p-1.5 pb-3 text-center shadow-md ${
                      i === 0 ? "-rotate-2" : i === 2 ? "rotate-2" : "rotate-1"
                    }`}
                  >
                    <img
                      src={pic.src}
                      alt={pic.caption}
                      className="aspect-square w-full rounded-[1px] object-cover"
                    />
                    <figcaption className="mt-1 font-serif-display text-[11px] italic text-[#4d3523]">
                      {pic.caption}
                    </figcaption>
                  </figure>
                ))}
              </div>

              {/* Ruled Book Facts table */}
              <dl className="divide-y divide-[#3e271a]/20 border-y border-[#3e271a]/35 text-[14.5px]">
                {SUMMER_FACTS.map((f) => (
                  <div
                    key={f.label}
                    className="flex items-baseline justify-between gap-3 py-1.5"
                  >
                    <dt className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8f3d24]">
                      {f.label}
                    </dt>
                    <dd className="text-right font-serif-display font-semibold text-[#22160f]">
                      {f.value}
                    </dd>
                  </div>
                ))}
              </dl>

              {/* Status + external links */}
              <div className="mt-auto flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ["want_to_read", "Want to read"],
                    ["reading", "Reading"],
                    ["finished", "Finished"],
                  ] as const
                ).map(([st, label]) => (
                  <button
                    key={st}
                    type="button"
                    aria-pressed={record.status === st}
                    onClick={() => onUpdateRecord({ status: st, dnf: false })}
                    className={`mb-btn !px-2.5 !py-1 !text-[12px] ${
                      record.status === st ? "mb-btn-active" : ""
                    }`}
                  >
                    {label}
                  </button>
                ))}
                <a
                  href={SUMMER_OF_SEVENTEEN_LINKS.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-auto inline-flex items-center gap-1 text-[12px] font-semibold text-[#8f3d24] underline"
                >
                  Book site <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          ),
        };

      case "characters": {
        const leftCast = SUMMER_CAST.slice(0, 5);
        const rightCast = SUMMER_CAST.slice(5);
        const renderCastCard = (c: (typeof SUMMER_CAST)[number]) => {
          const flipped = Boolean(flippedCast[c.id]);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() =>
                setFlippedCast((prev) => ({ ...prev, [c.id]: !prev[c.id] }))
              }
              aria-pressed={flipped}
              className="group flex min-h-[112px] w-full items-center gap-3 rounded-[3px] border border-[#3e271a]/25 bg-[#fff9ec] p-2.5 text-left shadow-sm transition hover:border-[#8f3d24]/60 hover:shadow-md"
            >
              {!flipped ? (
                <>
                  <div className="flex shrink-0 -space-x-2">
                    <img
                      src={c.image}
                      alt={c.name}
                      className="h-16 w-14 rounded-[2px] border border-[#3e271a]/20 object-cover shadow-sm"
                    />
                    {c.secondaryImage && (
                      <img
                        src={c.secondaryImage}
                        alt=""
                        className="h-16 w-14 rounded-[2px] border border-[#3e271a]/20 object-cover shadow-sm"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8f3d24]">
                      {c.role}
                    </p>
                    <p className="font-serif-display text-lg font-semibold leading-tight text-[#22160f]">
                      {c.name}
                    </p>
                    <p className="mt-0.5 text-xs leading-snug text-[#5e4736]">
                      {c.description}
                    </p>
                    <p className="mt-1 text-[10px] italic text-[#8f3d24]">
                      Tap to flip for line →
                    </p>
                  </div>
                </>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center rounded-[2px] bg-[#2a180f] px-3 py-3 text-center text-[#f7ecd2]">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#e0b868]">
                    {c.name}
                  </p>
                  <p className="mt-1 font-serif-display text-[17px] italic leading-snug">
                    {c.line}
                  </p>
                  <p className="mt-1.5 text-[10px] text-[#cbb691]">
                    Tap to flip back
                  </p>
                </div>
              )}
            </button>
          );
        };
        return {
          left: (
            <div className="mb-page-inner gap-3">
              <div className="flex items-baseline justify-between gap-2 text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">The Cast</span>
                <span className="text-[#5e4736]">Tap any card to flip</span>
              </div>
              <div className="ed-double-rule" />
              <div className="space-y-2">{leftCast.map(renderCastCard)}</div>
            </div>
          ),
          right: (
            <div className="mb-page-inner gap-3">
              <div className="flex items-baseline justify-between gap-2 text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">Meet Veer &amp; Company</span>
                <span className="text-[#5e4736]">Scrapbook cards</span>
              </div>
              <div className="ed-double-rule" />
              <div className="space-y-2">{rightCast.map(renderCastCard)}</div>
            </div>
          ),
        };
      }

      case "quotes":
        return {
          left: (
            <div className="mb-page-inner gap-4">
              <div className="flex items-baseline justify-between text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">Quotes</span>
                <span className="text-[#5e4736]">Torn-paper slips</span>
              </div>
              <div className="ed-double-rule" />
              <div className="space-y-4 pt-1">
                {SUMMER_QUOTES.slice(0, 3).map((q, i) => (
                  <blockquote
                    key={q.text}
                    className={`rounded-[2px] border border-[#3e271a]/25 bg-[#fffaf0] p-4 shadow-[0_6px_16px_rgba(42,24,10,0.14)] ${
                      i % 2 === 0 ? "-rotate-1" : "rotate-1"
                    }`}
                  >
                    <p className="font-serif-display text-[18px] italic leading-snug text-[#22160f]">
                      {q.text}
                    </p>
                    <footer className="mt-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8f3d24]">
                      {q.tag}
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>
          ),
          right: (
            <div className="mb-page-inner gap-4">
              <div className="flex items-baseline justify-between text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">Lines that stay</span>
                <span className="text-[#5e4736]">From the site</span>
              </div>
              <div className="ed-double-rule" />
              <div className="space-y-4 pt-1">
                {SUMMER_QUOTES.slice(3).map((q, i) => (
                  <blockquote
                    key={q.text}
                    className={`rounded-[2px] border border-[#3e271a]/25 bg-[#fffaf0] p-4 shadow-[0_6px_16px_rgba(42,24,10,0.14)] ${
                      i % 2 === 0 ? "rotate-1" : "-rotate-1"
                    }`}
                  >
                    <p className="font-serif-display text-[18px] italic leading-snug text-[#22160f]">
                      {q.text}
                    </p>
                    <footer className="mt-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8f3d24]">
                      {q.tag}
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>
          ),
        };

      case "mementos":
        return {
          left: (
            <div className="mb-page-inner gap-3">
              <div className="flex items-baseline justify-between gap-2 text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">The Handbook Nobody Got</span>
                <button
                  type="button"
                  onClick={() => setShowExtraRules((v) => !v)}
                  className="text-[11px] font-semibold underline"
                >
                  {showExtraRules ? "Show rules 1–4" : "More rules (5–8)"}
                </button>
              </div>
              <div className="ed-double-rule" />
              <div className="space-y-2.5 pt-1">
                {(showExtraRules ? HANDBOOK_RULES_EXTRA : HANDBOOK_RULES_PRIMARY).map(
                  (r, i) => (
                    <article
                      key={r.num}
                      className={`relative rounded-[2px] border border-[#a57c46]/45 bg-[#fff8e6] p-3.5 shadow-md ${
                        i % 2 === 0 ? "-rotate-[0.7deg]" : "rotate-[0.7deg]"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#8f3d24]">
                        <Pin className="h-3 w-3" aria-hidden="true" />
                        Rule #{r.num}
                      </div>
                      <p className="mt-1 font-serif-display text-[15.5px] italic leading-snug text-[#22160f]">
                        {r.text}
                      </p>
                      <p className="mt-1 text-[11px] text-[#6e523a]">
                        Filed under: {r.filedUnder}
                      </p>
                    </article>
                  )
                )}
              </div>
            </div>
          ),
          right: (
            <div className="mb-page-inner gap-3">
              <div className="flex items-baseline justify-between text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">Private Notes</span>
                <span className="text-[#5e4736]">Saved on this device</span>
              </div>
              <div className="ed-double-rule" />
              <form onSubmit={addPrivateNote} className="space-y-2">
                <textarea
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  rows={3}
                  placeholder="Write a rule, line, or private thought from your own summer…"
                  className="w-full rounded-[2px] border border-[#3e271a]/35 bg-[#fffaf0] p-2.5 text-sm text-[#22160f] outline-none focus:border-[#8f3d24]"
                />
                <button
                  type="submit"
                  className="mb-btn mb-btn-active !px-4 !py-1.5 !text-[13px]"
                >
                  Pin private note
                </button>
              </form>
              <div className="mt-2 flex-1 space-y-2">
                {privateNotes.length === 0 ? (
                  <p className="rounded-[2px] border border-dashed border-[#3e271a]/30 p-5 text-center text-sm italic text-[#634833]">
                    Your private notes stay on your own device. Add your first
                    note above.
                  </p>
                ) : (
                  privateNotes.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-[2px] border border-[#3e271a]/20 bg-[#fffaf0] p-3 text-sm text-[#22160f] shadow-sm"
                    >
                      <p>{n.text}</p>
                      <p className="mt-1 text-[10.5px] text-[#7a5d44]">
                        {new Date(n.createdAt).toLocaleDateString()} · Private
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          ),
        };

      case "playlist":
        return {
          left: (
            <div className="mb-page-inner items-center justify-center gap-4 text-center">
              <div className="w-full text-left text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                Soundtrack to the Novel
              </div>
              <div className="ed-double-rule -mt-2" />
              <img
                src={SUMMER_PLAYLIST.vinylImage}
                alt="Vinyl disc"
                className="mx-auto h-48 w-48 rounded-full object-contain drop-shadow-[0_14px_26px_rgba(32,16,8,0.35)] sm:h-56 sm:w-56"
              />
              <div>
                <h2 className="font-serif-display text-2xl font-bold text-[#22160f]">
                  {SUMMER_PLAYLIST.title}
                </h2>
                <p className="mt-1 max-w-xs text-sm italic text-[#5e4736]">
                  {SUMMER_PLAYLIST.subtitle}
                </p>
              </div>
            </div>
          ),
          right: (
            <div className="mb-page-inner justify-center gap-4">
              <div className="flex items-baseline justify-between text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">Track {SUMMER_PLAYLIST.trackNum}</span>
                <span className="text-[#5e4736]">Never autoplays</span>
              </div>
              <div className="ed-double-rule" />

              <div className="rounded-[3px] border border-[#3e271a]/25 bg-[#fffaf0] p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <Disc3 className="h-6 w-6 text-[#8f3d24]" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="font-serif-display text-xl font-bold text-[#22160f]">
                      {SUMMER_PLAYLIST.trackTitle}
                    </p>
                    <p className="text-sm italic text-[#5e4736]">
                      {SUMMER_PLAYLIST.artist}
                    </p>
                  </div>
                </div>

                {!playSpotify ? (
                  <button
                    type="button"
                    onClick={() => setPlaySpotify(true)}
                    className="mb-btn mb-btn-active mt-4 inline-flex w-full items-center justify-center gap-2 !py-2.5"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Play on Spotify
                  </button>
                ) : (
                  <div className="mt-4 overflow-hidden rounded-[6px]">
                    <iframe
                      title={`Spotify player: ${SUMMER_PLAYLIST.trackTitle} by ${SUMMER_PLAYLIST.artist}`}
                      src={SUMMER_PLAYLIST.spotifyEmbedSrc}
                      width="100%"
                      height="152"
                      allow="encrypted-media; clipboard-write"
                      loading="lazy"
                      className="border-0"
                    />
                  </div>
                )}
              </div>
            </div>
          ),
        };

      case "excerpt":
        return {
          left: (
            <div className="mb-page-inner gap-2">
              <div className="flex items-baseline justify-between text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">Chapter IV · 2:57 a.m.</span>
                <span className="text-[#5e4736]">Vedant Baviskar</span>
              </div>
              <div className="ed-double-rule" />
              <div className="space-y-1.5 text-[14.5px] leading-[1.52] text-[#22160f]">
                {(excerptMobilePage === 0 ? EXCERPT_PAGE_40 : EXCERPT_PAGE_41).map(
                  (line, i) => (
                    <p key={i}>{line}</p>
                  )
                )}
              </div>
              <div className="mt-auto flex items-center justify-between pt-2 text-xs text-[#5e4736] md:justify-center">
                <button
                  type="button"
                  onClick={() => setExcerptMobilePage(0)}
                  disabled={excerptMobilePage === 0}
                  className="rounded border border-[#3e271a]/25 px-2 py-0.5 disabled:opacity-40 md:hidden"
                >
                  ← p. 40
                </button>
                <span>{excerptMobilePage === 0 ? "40" : "41"}</span>
                <button
                  type="button"
                  onClick={() => setExcerptMobilePage(1)}
                  disabled={excerptMobilePage === 1}
                  className="rounded border border-[#3e271a]/25 px-2 py-0.5 disabled:opacity-40 md:hidden"
                >
                  p. 41 →
                </button>
              </div>
            </div>
          ),
          right: (
            <div className="mb-page-inner gap-2">
              <div className="flex items-baseline justify-between text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">The Summer of Seventeen</span>
                <span className="text-[#5e4736]">Page 41</span>
              </div>
              <div className="ed-double-rule" />
              <div className="space-y-1.5 text-[14.5px] leading-[1.52] text-[#22160f]">
                {EXCERPT_PAGE_41.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
              <div className="mt-auto flex items-center justify-between border-t border-[#3e271a]/20 pt-2">
                <span className="text-xs italic text-[#5e4736]">
                  What happened to Aneesa?
                </span>
                <a
                  href={SUMMER_AUTHOR.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#8f3d24] underline"
                >
                  Read on full site <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          ),
        };

      case "reviews":
        return {
          left: (
            <div className="mb-page-inner justify-center gap-4">
              <div className="flex items-baseline justify-between text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">Reviews</span>
                <span className="text-[#5e4736]">Layout examples</span>
              </div>
              <div className="ed-double-rule" />
              <div className="space-y-4">
                {[1, 2].map((n) => (
                  <article
                    key={n}
                    className="rounded-[3px] border-2 border-dashed border-[#8f3d24]/45 bg-[#fffaf0] p-6 text-center shadow-sm"
                  >
                    <p className="font-serif-display text-3xl font-bold tracking-[0.18em] text-[#8f3d24]">
                      SAMPLE
                    </p>
                    <p className="mt-2 text-base italic text-[#4f3928]">
                      A reader&apos;s thoughts will appear here.
                    </p>
                  </article>
                ))}
              </div>
            </div>
          ),
          right: (
            <div className="mb-page-inner justify-center gap-4">
              <div className="flex items-baseline justify-between text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">No invented ratings</span>
                <span className="text-[#5e4736]">Real reviews only</span>
              </div>
              <div className="ed-double-rule" />
              <article className="rounded-[3px] border-2 border-dashed border-[#8f3d24]/45 bg-[#fffaf0] p-6 text-center shadow-sm">
                <p className="font-serif-display text-3xl font-bold tracking-[0.18em] text-[#8f3d24]">
                  SAMPLE
                </p>
                <p className="mt-2 text-base italic text-[#4f3928]">
                  A reader&apos;s thoughts will appear here.
                </p>
              </article>
              <p className="text-center text-sm italic text-[#634833]">
                When readers share their real thoughts on{" "}
                <em>The Summer of Seventeen</em>, they will appear in these
                cards.
              </p>
            </div>
          ),
        };

      case "community":
        return {
          left: (
            <div className="mb-page-inner gap-3">
              <div className="flex items-baseline justify-between text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">Community Prompts</span>
                <span className="text-[#5e4736]">Posted as Shelf Mate</span>
              </div>
              <div className="ed-double-rule" />
              <div className="space-y-4">
                {SUMMER_COMMUNITY_PROMPTS.map((p) => {
                  const hidden = p.isSpoiler && !revealedSpoilers[p.id];
                  const pReplies = replies.filter((r) => r.promptId === p.id);
                  return (
                    <article
                      key={p.id}
                      className="space-y-2 rounded-[3px] border border-[#3e271a]/25 bg-[#fffaf0] p-4 shadow-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#8f3d24]">
                          {p.author}
                        </span>
                        {p.isSpoiler && (
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedSpoilers((prev) => ({
                                ...prev,
                                [p.id]: !prev[p.id],
                              }))
                            }
                            className="inline-flex items-center gap-1 rounded-full border border-[#8f3d24]/45 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#8f3d24]"
                          >
                            {hidden ? (
                              <>
                                <Eye className="h-3 w-3" /> Reveal spoiler
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-3 w-3" /> Hide spoiler
                              </>
                            )}
                          </button>
                        )}
                      </div>
                      <h3 className="font-serif-display text-xl font-bold text-[#22160f]">
                        {p.question}
                      </h3>
                      <p
                        className={`text-sm leading-relaxed text-[#4f3928] ${
                          hidden ? "select-none blur-sm" : ""
                        }`}
                      >
                        {p.detail}
                      </p>

                      {pReplies.length > 0 && (
                        <ul className="space-y-1.5 border-t border-[#3e271a]/15 pt-2">
                          {pReplies.map((r) => {
                            const rHidden =
                              r.isSpoiler && !revealedSpoilers[r.id];
                            return (
                              <li
                                key={r.id}
                                className="rounded bg-[#f6ead0] px-2.5 py-1.5 text-xs text-[#22160f]"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-semibold">
                                    {r.author}
                                  </span>
                                  {r.isSpoiler && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setRevealedSpoilers((prev) => ({
                                          ...prev,
                                          [r.id]: !prev[r.id],
                                        }))
                                      }
                                      className="text-[10px] font-semibold text-[#8f3d24] underline"
                                    >
                                      {rHidden ? "Reveal" : "Hide"}
                                    </button>
                                  )}
                                </div>
                                <p className={rHidden ? "blur-sm" : ""}>
                                  {r.body}
                                </p>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          ),
          right: (
            <div className="mb-page-inner gap-3">
              <div className="flex items-baseline justify-between text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">Add Your Thought</span>
                <span className="text-[#5e4736]">Browser storage</span>
              </div>
              <div className="ed-double-rule" />
              <div className="space-y-4">
                {SUMMER_COMMUNITY_PROMPTS.map((p) => (
                  <form
                    key={p.id}
                    onSubmit={(e) => addReply(e, p.id)}
                    className="space-y-2 rounded-[3px] border border-[#3e271a]/20 bg-[#fffaf0] p-3.5"
                  >
                    <p className="font-serif-display text-sm font-semibold text-[#22160f]">
                      Reply to: “{p.question}”
                    </p>
                    <input
                      type="text"
                      value={replyNames[p.id] || ""}
                      onChange={(e) =>
                        setReplyNames((prev) => ({
                          ...prev,
                          [p.id]: e.target.value,
                        }))
                      }
                      placeholder="Your name (optional)"
                      className="w-full rounded-[2px] border border-[#3e271a]/25 bg-white px-2.5 py-1.5 text-xs text-[#22160f]"
                    />
                    <textarea
                      rows={2}
                      value={replyDrafts[p.id] || ""}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [p.id]: e.target.value,
                        }))
                      }
                      placeholder="Share your answer…"
                      className="w-full rounded-[2px] border border-[#3e271a]/25 bg-white px-2.5 py-1.5 text-xs text-[#22160f]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-[#5e4736]">
                        <input
                          type="checkbox"
                          checked={Boolean(replySpoilers[p.id])}
                          onChange={(e) =>
                            setReplySpoilers((prev) => ({
                              ...prev,
                              [p.id]: e.target.checked,
                            }))
                          }
                        />
                        Spoiler
                      </label>
                      <button
                        type="submit"
                        className="mb-btn mb-btn-active !px-3 !py-1 !text-[12px]"
                      >
                        Post reply
                      </button>
                    </div>
                  </form>
                ))}
              </div>
            </div>
          ),
        };

      case "author":
        return {
          left: (
            <div className="mb-page-inner items-center justify-center gap-4 text-center">
              <div className="w-full text-left text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                About the Author
              </div>
              <div className="ed-double-rule -mt-2" />
              <img
                src={SUMMER_AUTHOR.photo}
                alt="Vedant Baviskar author silhouette"
                className="mx-auto h-52 w-52 rounded-full border-4 border-[#d4b168]/70 object-cover shadow-lg sm:h-60 sm:w-60"
              />
              <div>
                <h2 className="font-serif-display text-3xl font-bold text-[#22160f]">
                  {SUMMER_AUTHOR.name}
                </h2>
                <p className="mt-1 max-w-sm text-sm italic text-[#5e4736]">
                  {SUMMER_AUTHOR.tagline}
                </p>
              </div>
            </div>
          ),
          right: (
            <div className="mb-page-inner gap-3">
              <div className="flex items-baseline justify-between text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
                <span className="font-semibold">Author Bio &amp; Links</span>
                <span className="text-[#5e4736]">Pune, India</span>
              </div>
              <div className="ed-double-rule" />
              <div className="space-y-2.5 text-[14.5px] leading-[1.58] text-[#22160f]">
                {SUMMER_AUTHOR.bio.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
              <div className="mt-auto flex flex-wrap gap-2 border-t border-[#3e271a]/25 pt-3">
                <a
                  href={SUMMER_AUTHOR.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mb-btn mb-btn-active inline-flex items-center gap-1 !px-3.5 !py-1.5 !text-[12.5px]"
                >
                  Instagram <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href={SUMMER_AUTHOR.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mb-btn inline-flex items-center gap-1 !px-3.5 !py-1.5 !text-[12.5px]"
                >
                  LinkedIn <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href={SUMMER_AUTHOR.goodreads}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mb-btn inline-flex items-center gap-1 !px-3.5 !py-1.5 !text-[12.5px]"
                >
                  Goodreads <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          ),
        };
    }
  };

  const { left, right } = renderSpread();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Open book: The Summer of Seventeen"
      className="fixed inset-0 z-[180] flex flex-col bg-[#160c07]/92 p-2 backdrop-blur-sm sm:p-4"
    >
      {/* Top Bar */}
      <div className="mx-auto mb-2 flex w-full max-w-[1380px] items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setSection("contents")}
          className="mb-btn !px-3 !py-1 !text-[12.5px]"
        >
          Contents
        </button>
        <p className="truncate font-serif-display text-sm font-semibold text-[#f5e7c8] sm:text-base">
          The Summer of Seventeen
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mb-btn inline-flex items-center gap-1 !px-3 !py-1 !text-[12.5px]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Close
        </button>
      </div>

      {/* Centered Two-Equal-Page Open Book (1 seamless full-width scrollable column on mobile) */}
      <div className="mx-auto flex min-h-0 w-full max-w-[1380px] flex-1 items-center justify-center">
        <div className="mb-rim sos-book-shell flex h-full max-h-[calc(100dvh-112px)] w-full flex-col overflow-y-auto md:grid md:grid-cols-2 md:overflow-hidden">
          <div className="mb-page left shrink-0 md:h-full md:min-h-0 md:overflow-hidden md:border-r md:border-[#3e271a]/20">
            {left}
          </div>
          <div className="mb-page right shrink-0 border-t border-[#3e271a]/20 md:h-full md:min-h-0 md:overflow-hidden md:border-t-0">
            {right}
          </div>
        </div>
      </div>

      {/* Mobile section quick bar so mobile users can reach both pages cleanly */}
      <div className="mx-auto mt-2 flex w-full max-w-[1380px] items-center justify-between gap-2">
        <button
          type="button"
          onClick={goPrev}
          disabled={section === "contents"}
          className="mb-btn inline-flex items-center gap-1 !px-3.5 !py-1 !text-[12.5px] disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Previous
        </button>
        <span className="text-xs italic text-[#d9c5a0]">
          {section === "contents"
            ? "Contents"
            : `${SECTIONS[idx].num}. ${SECTIONS[idx].title}`}
        </span>
        <button
          type="button"
          onClick={goNext}
          disabled={idx === SECTIONS.length - 1}
          className="mb-btn inline-flex items-center gap-1 !px-3.5 !py-1 !text-[12.5px] disabled:opacity-40"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
