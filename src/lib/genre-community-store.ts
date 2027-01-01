export type PosterRole = "Author" | "Writing coach";

export type ThreadFlair =
  | "Theory"
  | "Rant"
  | "Recommend Me"
  | "Swooning"
  | "Spoiler";

export const THREAD_FLAIRS: ThreadFlair[] = [
  "Theory",
  "Rant",
  "Recommend Me",
  "Swooning",
  "Spoiler",
];

export type ReactionKey = "cried" | "screamed" | "threw";

export const THREAD_REACTIONS: Array<{ key: ReactionKey; label: string }> = [
  { key: "cried", label: "I cried" },
  { key: "screamed", label: "I screamed" },
  { key: "threw", label: "Threw the book" },
];

export interface GenreReply {
  id: string;
  author: string;
  role?: PosterRole;
  body: string;
  spoiler: boolean;
  reported?: boolean;
  createdAt: string;
}

export interface GenreThread {
  id: string;
  genreKey: string;
  title: string;
  author: string;
  role?: PosterRole;
  body: string;
  bookTag?: string;
  flair?: ThreadFlair;
  spoiler: boolean;
  spoilerUpToChapter?: string;
  candles?: number;
  myCandle?: boolean;
  reactions?: Partial<Record<ReactionKey, number>>;
  myReactions?: ReactionKey[];
  isSample?: boolean;
  reported?: boolean;
  createdAt: string;
  latestActivityAt: string;
  replies: GenreReply[];
}

export function getSampleThreadsForGenre(
  genreKey: string,
  genreLabel: string
): GenreThread[] {
  const now = Date.now();
  return [
    {
      id: `sample-${genreKey}-1`,
      genreKey,
      title: `What is your favourite cosy ${genreLabel.toLowerCase()} read for a rainy evening?`,
      author: "Shelf Mate (Sample)",
      body: `Sample prompt: share the ${genreLabel.toLowerCase()} book that felt like lighting a candle on a stormy night — no spoilers please!`,
      flair: "Recommend Me",
      spoiler: false,
      candles: 4,
      myCandle: false,
      reactions: { cried: 1, screamed: 2, threw: 0 },
      myReactions: [],
      isSample: true,
      createdAt: new Date(now - 1000 * 60 * 60 * 5).toISOString(),
      latestActivityAt: new Date(now - 1000 * 60 * 90).toISOString(),
      replies: [
        {
          id: `sample-rep-${genreKey}-1`,
          author: "Clara (Sample)",
          body: "Anything with a warm atmosphere, slow pacing, and found family always pulls me straight in.",
          spoiler: false,
          createdAt: new Date(now - 1000 * 60 * 90).toISOString(),
        },
      ],
    },
    {
      id: `sample-${genreKey}-2`,
      genreKey,
      title: `That one twist that completely rewired my brain`,
      author: "Julian (Sample)",
      body: "Sample spoiler note: when the mentor's quiet warning turned out to be the exact clue we missed all along, I had to close the book and stare at the ceiling.",
      flair: "Theory",
      spoiler: true,
      spoilerUpToChapter: "12",
      candles: 7,
      myCandle: false,
      reactions: { cried: 2, screamed: 4, threw: 3 },
      myReactions: [],
      isSample: true,
      createdAt: new Date(now - 1000 * 60 * 60 * 18).toISOString(),
      latestActivityAt: new Date(now - 1000 * 60 * 60 * 6).toISOString(),
      replies: [],
    },
  ];
}

export type GenreCommunityStoreData = Record<string, GenreThread[]>;

export const GENRE_COMMUNITY_STORE_KEY = "shelf_mate_genre_communities_v1";

export function normalizeGenreKey(label: string): string {
  return (
    label
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "general"
  );
}

export function loadGenreCommunityStore(): GenreCommunityStoreData {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(GENRE_COMMUNITY_STORE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as GenreCommunityStoreData;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveGenreCommunityStore(data: GenreCommunityStoreData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      GENRE_COMMUNITY_STORE_KEY,
      JSON.stringify(data)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function formatRelativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString();
}
