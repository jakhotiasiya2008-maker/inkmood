"use client";

import React, { useEffect, useState } from "react";
import { BookOpen, Flame, MessageSquare, Plus, Sparkles } from "lucide-react";
import type { GenreThread } from "@/lib/genre-community-store";
import type { CommunityBookRef } from "./GenreCommunityPanel";

interface RecPair {
  id: string;
  liked: string;
  tryThis: string;
  note?: string;
  author: string;
  isSample?: boolean;
}

const RECS_STORAGE_KEY = "shelf_mate_genre_recs_v1";

type RecsStore = Record<string, RecPair[]>;

function loadRecsStore(): RecsStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(RECS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as RecsStore) : {};
  } catch {
    return {};
  }
}

function saveRecsStore(data: RecsStore) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(RECS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

interface HiddenGem {
  title: string;
  author: string;
  coverUrl: string;
  genreKeys: string[];
  note: string;
}

const HIDDEN_GEMS: HiddenGem[] = [
  {
    title: "The Summer of Seventeen",
    author: "Vedant Baviskar",
    coverUrl: "/cover.png",
    genreKeys: ["young-adult-contemporary-fiction", "romance", "classics"],
    note: "A tender coming-of-age debut about friendship & growing up.",
  },
  {
    title: "Unchase: A Journey Back to You",
    author: "Payal Patnaik",
    coverUrl: "/payal/unchase.jpg",
    genreKeys: ["self-help", "non-fiction", "philosophy"],
    note: "Stepping out of hustle toward calm and clarity.",
  },
  {
    title: "Two Generations Apart",
    author: "Atharv Ram & Payal Patnaik",
    coverUrl: "/payal/two-generations-apart.jpg",
    genreKeys: ["non-fiction", "biography", "young-adult-contemporary-fiction"],
    note: "A Gen X mom and Gen Z son bridged with honesty.",
  },
  {
    title: "The HER in Her Story",
    author: "Ed. Payal Patnaik",
    coverUrl: "/payal/her-in-her-story.jpg",
    genreKeys: ["non-fiction", "biography", "poetry", "self-help"],
    note: "Eleven women sharing eleven real, resilient stories.",
  },
];

const FALLBACK_PODIUM_TITLES: Record<string, string[]> = {
  fantasy: ["The Hobbit", "The Name of the Wind", "The Priory of the Orange Tree"],
  romance: ["Pride and Prejudice", "The Flatshare", "Book Lovers"],
  "mystery-thriller": ["And Then There Were None", "The Silent Patient", "Gone Girl"],
  "young-adult-contemporary-fiction": [
    "The Summer of Seventeen",
    "The Perks of Being a Wallflower",
    "Fangirl",
  ],
};

function getSampleRecs(genreKey: string, genreLabel: string): RecPair[] {
  const map: Record<string, RecPair[]> = {
    fantasy: [
      {
        id: "sample-rec-f1",
        liked: "Cozy fireside quests",
        tryThis: "A slow-paced tavern mystery with found family",
        note: "Same warm lantern glow, zero apocalypse stress.",
        author: "Sample Reader",
        isSample: true,
      },
    ],
    romance: [
      {
        id: "sample-rec-r1",
        liked: "Small-town rivals to lovers",
        tryThis: "A rainy-day bookshop correspondence story",
        note: "Witty banter and handwritten letters.",
        author: "Sample Reader",
        isSample: true,
      },
    ],
  };
  return (
    map[genreKey] || [
      {
        id: `sample-rec-${genreKey}-1`,
        liked: `A favourite ${genreLabel.toLowerCase()} classic`,
        tryThis: "An indie debut in the same mood",
        note: "Add your own pairing below!",
        author: "Sample Reader",
        isSample: true,
      },
    ]
  );
}

export function GenreMostLovedCard({
  genreKey,
  genreLabel,
  availableBooks,
}: {
  genreKey: string;
  genreLabel: string;
  availableBooks: CommunityBookRef[];
}) {
  const withCovers = availableBooks.filter((b) => Boolean(b.coverUrl));
  const pool = withCovers.length >= 3 ? withCovers : availableBooks;
  const fallbackTitles =
    FALLBACK_PODIUM_TITLES[genreKey] || [
      `${genreLabel} Pick 1`,
      `${genreLabel} Pick 2`,
      `${genreLabel} Pick 3`,
    ];

  const first: CommunityBookRef = pool[0] || {
    title: fallbackTitles[0],
    coverUrl: null,
  };
  const second: CommunityBookRef = pool[1] || {
    title: fallbackTitles[1],
    coverUrl: null,
  };
  const third: CommunityBookRef = pool[2] || {
    title: fallbackTitles[2],
    coverUrl: null,
  };

  const slots: Array<{
    rank: "2nd" | "1st" | "3rd";
    book: CommunityBookRef;
    heightClass: string;
  }> = [
    { rank: "2nd", book: second, heightClass: "h-[78px]" },
    { rank: "1st", book: first, heightClass: "h-[98px]" },
    { rank: "3rd", book: third, heightClass: "h-[70px]" },
  ];

  return (
    <div className="gc-rail-card rounded-sm p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#e4c580]">
          Most Loved
        </p>
        <span className="rounded-full border border-[#c9a45c]/45 bg-[#2d1a0f] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#e4c580]">
          Sample
        </span>
      </div>
      <p className="mt-1 font-serif-display text-base font-semibold text-[#f7ecd2]">
        Genre Podium
      </p>

      <div className="mt-3 grid grid-cols-3 items-end gap-2 text-center">
        {slots.map(({ rank, book, heightClass }) => (
          <div key={rank} className="flex flex-col items-center gap-1.5">
            <div
              className={`relative w-full overflow-hidden rounded-[2px] border border-[#c9a45c]/45 bg-[#1a0f08] shadow-md ${heightClass}`}
            >
              {book.coverUrl ? (
                <img
                  src={book.coverUrl}
                  alt={book.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center px-1 pt-1.5 pb-5 text-center">
                  <BookOpen
                    className="h-3.5 w-3.5 shrink-0 text-[#c9a45c]/70"
                    aria-hidden="true"
                  />
                  <span className="mt-1 line-clamp-2 font-serif-display text-[8.5px] leading-tight text-[#eadab8]">
                    {book.title}
                  </span>
                </div>
              )}
              <span
                className={`absolute bottom-1 left-1/2 -translate-x-1/2 rounded-full px-1.5 py-0.5 text-[9px] font-bold leading-none shadow ${
                  rank === "1st"
                    ? "bg-[#e4c580] text-[#24130a]"
                    : "bg-[#22130b]/90 text-[#f3e6cb] border border-[#c9a45c]/50"
                }`}
              >
                {rank}
              </span>
            </div>
            <p className="line-clamp-2 w-full text-[9.5px] leading-tight text-[#d9c5a0]">
              {book.title}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GenreMostTalkedCard({
  threads,
  onSelectThread,
}: {
  threads: GenreThread[];
  onSelectThread: (id: string) => void;
}) {
  const top = threads
    .slice()
    .sort((a, b) => {
      const scoreA = a.replies.length * 3 + (a.candles || 0);
      const scoreB = b.replies.length * 3 + (b.candles || 0);
      return scoreB - scoreA;
    })
    .slice(0, 3);

  const hasSample = top.some((t) => t.isSample);

  return (
    <div className="gc-rail-card rounded-sm p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#e4c580]">
          Most Talked About
        </p>
        {hasSample && (
          <span className="rounded-full border border-[#c9a45c]/45 bg-[#2d1a0f] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#e4c580]">
            Sample
          </span>
        )}
      </div>
      <p className="mt-0.5 text-[11px] text-[#cbb691]">This week on the board</p>

      {top.length === 0 ? (
        <p className="mt-3 text-xs italic text-[#cbb691]">
          No threads yet — start the conversation.
        </p>
      ) : (
        <ol className="mt-3 space-y-2.5">
          {top.map((t, idx) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => onSelectThread(t.id)}
                className="group flex w-full items-start gap-2 rounded-[2px] border border-[#b58b42]/20 bg-[#170d07]/70 p-2 text-left transition hover:border-[#c9a45c]/55 hover:bg-[#23140b]"
              >
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#3a2013] font-serif-display text-[10px] font-bold text-[#e4c580]">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[11.5px] font-semibold leading-snug text-[#f2dfb6] group-hover:text-[#fce7ad]">
                    {t.title}
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-[10px] text-[#cbb691]">
                    <span className="inline-flex items-center gap-0.5">
                      <Flame className="h-2.5 w-2.5 text-[#e4c580]" aria-hidden="true" />
                      {t.candles || 0}
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      <MessageSquare className="h-2.5 w-2.5" aria-hidden="true" />
                      {t.replies.length}
                    </span>
                  </p>
                </div>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function GenreHiddenGemsCard({ genreKey }: { genreKey: string }) {
  const ordered = HIDDEN_GEMS.slice().sort((a, b) => {
    const aHit = a.genreKeys.includes(genreKey) ? 1 : 0;
    const bHit = b.genreKeys.includes(genreKey) ? 1 : 0;
    return bHit - aHit;
  });
  const featured = ordered.slice(0, 2);

  return (
    <div className="gc-rail-card rounded-sm p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#e4c580]">
          Hidden Gems
        </p>
        <Sparkles className="h-3.5 w-3.5 text-[#e4c580]" aria-hidden="true" />
      </div>
      <p className="mt-0.5 text-[11px] text-[#cbb691]">
        Small &amp; independent authors
      </p>

      <ul className="mt-3 space-y-2.5">
        {featured.map((gem) => (
          <li
            key={gem.title}
            className="flex items-start gap-2.5 rounded-[2px] border border-[#b58b42]/25 bg-[#170d07]/75 p-2"
          >
            <img
              src={gem.coverUrl}
              alt={gem.title}
              className="aspect-[2/3] w-9 shrink-0 rounded-[2px] border border-[#c9a45c]/35 object-cover shadow"
            />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 font-serif-display text-xs font-semibold leading-tight text-[#f7ecd2]">
                {gem.title}
              </p>
              <p className="mt-0.5 text-[10px] text-[#e4c580]">{gem.author}</p>
              <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-[#cbb691]">
                {gem.note}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function GenreTryThisCard({
  genreKey,
  genreLabel,
}: {
  genreKey: string;
  genreLabel: string;
}) {
  const [store, setStore] = useState<RecsStore>({});
  const [showForm, setShowForm] = useState(false);
  const [liked, setLiked] = useState("");
  const [tryThis, setTryThis] = useState("");
  const [note, setNote] = useState("");
  const [author, setAuthor] = useState("");

  useEffect(() => {
    setStore(loadRecsStore());
    setShowForm(false);
  }, [genreKey]);

  const saved = store[genreKey] || [];
  const items = saved.length > 0 ? saved : getSampleRecs(genreKey, genreLabel);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!liked.trim() || !tryThis.trim()) return;
    const nextItem: RecPair = {
      id: `rec-${Date.now()}`,
      liked: liked.trim(),
      tryThis: tryThis.trim(),
      note: note.trim() || undefined,
      author: author.trim() || "Reader",
    };
    const nextList = [nextItem, ...saved];
    const nextStore: RecsStore = { ...store, [genreKey]: nextList };
    setStore(nextStore);
    saveRecsStore(nextStore);
    setLiked("");
    setTryThis("");
    setNote("");
    setAuthor("");
    setShowForm(false);
  };

  return (
    <div className="gc-rail-card space-y-3 rounded-sm p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#e4c580]">
            If you liked this, try this
          </p>
          <p className="mt-0.5 text-[11px] text-[#cbb691]">
            Reader-added pairings
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex min-h-[28px] shrink-0 items-center gap-1 rounded-[2px] border border-[#c9a45c]/55 bg-[#2d1a0f] px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#f3e6cb] hover:bg-[#3f2515]"
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
          {showForm ? "Close" : "Add"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-2 rounded-[2px] border border-[#b58b42]/35 bg-[#170d07]/90 p-3"
        >
          <input
            type="text"
            required
            value={liked}
            onChange={(e) => setLiked(e.target.value)}
            placeholder="If you liked…"
            className="w-full rounded-[2px] border border-[#b58b42]/45 bg-[#120a05] px-2.5 py-1.5 text-xs text-[#f3e6cb] placeholder-[#9c8460] outline-none focus:border-[#ebd093]"
          />
          <input
            type="text"
            required
            value={tryThis}
            onChange={(e) => setTryThis(e.target.value)}
            placeholder="Try this…"
            className="w-full rounded-[2px] border border-[#b58b42]/45 bg-[#120a05] px-2.5 py-1.5 text-xs text-[#f3e6cb] placeholder-[#9c8460] outline-none focus:border-[#ebd093]"
          />
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Short reason (optional)"
            className="w-full rounded-[2px] border border-[#b58b42]/45 bg-[#120a05] px-2.5 py-1.5 text-xs text-[#f3e6cb] placeholder-[#9c8460] outline-none focus:border-[#ebd093]"
          />
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Your name (optional)"
            className="w-full rounded-[2px] border border-[#b58b42]/45 bg-[#120a05] px-2.5 py-1.5 text-xs text-[#f3e6cb] placeholder-[#9c8460] outline-none focus:border-[#ebd093]"
          />
          <button
            type="submit"
            className="brass-plate w-full min-h-[34px] rounded-[2px] px-3 py-1 text-[10.5px] font-bold uppercase tracking-wider"
          >
            Save pairing
          </button>
        </form>
      )}

      <ul className="space-y-2.5">
        {items.map((item) => (
          <li
            key={item.id}
            className="rounded-[2px] border border-[#b58b42]/25 bg-[#170d07]/75 p-2.5 text-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold text-[#cbb691]">
                Liked:{" "}
                <span className="font-normal text-[#f2dfb6]">{item.liked}</span>
              </p>
              {item.isSample && (
                <span className="shrink-0 rounded-full border border-[#c9a45c]/45 bg-[#2d1a0f] px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-wider text-[#e4c580]">
                  Sample
                </span>
              )}
            </div>
            <p className="mt-1 font-semibold text-[#e4c580]">
              Try:{" "}
              <span className="font-normal text-[#fdf2da]">{item.tryThis}</span>
            </p>
            {item.note && (
              <p className="mt-1 text-[11px] italic text-[#cbb691]">
                “{item.note}”
              </p>
            )}
            <p className="mt-1 text-[10px] text-[#a9906c]">— {item.author}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
