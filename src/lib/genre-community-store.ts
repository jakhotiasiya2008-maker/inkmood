export type PosterRole = "Author" | "Writing coach";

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
  spoiler: boolean;
  reported?: boolean;
  createdAt: string;
  latestActivityAt: string;
  replies: GenreReply[];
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
