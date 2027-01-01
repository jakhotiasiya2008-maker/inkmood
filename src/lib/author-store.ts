export interface AuthorBook {
  id: string;
  title: string;
  genre: string;
  releaseYear?: number;
  description: string;
  coverUrl?: string;
  websiteUrl?: string;
  goodreadsUrl?: string;
  amazonUrl?: string;
  namyaSetuUrl?: string;
  identifier?: string;
  identifierKind?: "isbn10" | "isbn13" | "asin";
  reviewStatus?: "approved" | "pending_review";
  isDemo?: boolean;
  createdAt: string;
}

export interface AuthorPost {
  id: string;
  body: string;
  createdAt: string;
  isDemo?: boolean;
}

export interface ReleaseAnnouncement {
  id: string;
  title: string;
  releaseDate: string; // YYYY-MM-DD
  note: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface AuthorProfile {
  id: string;
  name: string;
  tagline: string;
  photoUrl?: string;
  bio: string;
  currentlyWriting?: string;
  manuallyVerified?: boolean;
  websiteUrl?: string;
  isDemo?: boolean;
  books: AuthorBook[];
  posts: AuthorPost[];
  announcements: ReleaseAnnouncement[];
}

export interface AuthorStoreData {
  authors: AuthorProfile[];
}

export const AUTHOR_STORE_KEY = "shelf_mate_authors_demo_v1";

const DEFAULT_AUTHORS: AuthorProfile[] = [
  {
    id: "clara-bennett",
    name: "Clara Bennett",
    tagline: "Gothic mysteries & rain-soaked bookshops",
    bio: "Clara writes atmospheric slow-burn mysteries set in coastal towns and forgotten libraries. She collects pressed ferns, antique keys, and annotated paperbacks. (Demo author profile.)",
    isDemo: true,
    books: [
      {
        id: "demo-book-clara-1",
        title: "The Lantern Keeper's Ledger",
        genre: "Mystery & Thriller",
        releaseYear: 2024,
        description:
          "When an archivist inherits a locked boathouse diary, every missing page points back to a storm nobody in the village will talk about.",
        goodreadsUrl: "",
        amazonUrl: "",
        reviewStatus: "approved",
        isDemo: true,
        createdAt: "2024-10-12T10:00:00.000Z",
      },
      {
        id: "demo-book-clara-2",
        title: "Letters from Saltmarsh",
        genre: "Historical Fiction",
        releaseYear: 2022,
        description:
          "Two correspondents separated by a century exchange margin notes inside the same travelling anthology.",
        goodreadsUrl: "",
        amazonUrl: "",
        reviewStatus: "approved",
        isDemo: true,
        createdAt: "2022-05-03T10:00:00.000Z",
      },
    ],
    posts: [
      {
        id: "demo-post-clara-1",
        body: "Drafting chapter twelve with chamomile tea and way too many sticky notes. What's your favourite rainy-day read this week?",
        createdAt: "2026-12-20T14:30:00.000Z",
        isDemo: true,
      },
    ],
    announcements: [
      {
        id: "demo-ann-clara-1",
        title: "The Winter Conservatory (Paperback Release)",
        releaseDate: "2027-02-14",
        note: "Includes a new reader discussion guide and a spoiler-free map of the conservatory grounds.",
        isDemo: true,
        createdAt: "2026-12-18T09:00:00.000Z",
      },
    ],
  },
  {
    id: "rohan-mehra",
    name: "Rohan Mehra",
    tagline: "Cosy contemporary romance & late-night chai",
    bio: "Rohan writes warm, character-driven stories about second chances, family kitchens, and awkward first meetings in crowded train stations. (Demo author profile.)",
    isDemo: true,
    books: [
      {
        id: "demo-book-rohan-1",
        title: "Monsoon on Platform Four",
        genre: "Romance",
        releaseYear: 2025,
        description:
          "Stranded during an unexpected downpour, a reluctant florist and a sleepless sound engineer trade playlists until the last train arrives.",
        goodreadsUrl: "",
        amazonUrl: "",
        reviewStatus: "approved",
        isDemo: true,
        createdAt: "2025-07-19T10:00:00.000Z",
      },
    ],
    posts: [
      {
        id: "demo-post-rohan-1",
        body: "Thank you to everyone leaving spoiler-free page notes in the café — reading your reactions at chapter 8 made my whole week.",
        createdAt: "2026-12-22T18:10:00.000Z",
        isDemo: true,
      },
    ],
    announcements: [
      {
        id: "demo-ann-rohan-1",
        title: "Postcards from Jaipur — Cover Reveal",
        releaseDate: "2027-04-06",
        note: "Full cover artwork and pre-order links will be shared here directly once finalised.",
        isDemo: true,
        createdAt: "2026-12-21T11:00:00.000Z",
      },
    ],
  },
];

import {
  VEDANT_AUTHOR_ID,
  VEDANT_AUTHOR_PROFILE,
} from "./summer-of-seventeen";
import {
  PAYAL_AUTHOR_ID,
  PAYAL_AUTHOR_PROFILE,
} from "./payal-books";

function withFeaturedAuthors(authors: AuthorProfile[]): AuthorProfile[] {
  let next = [...authors];
  const existingVedant = next.find((a) => a.id === VEDANT_AUTHOR_ID);
  if (!existingVedant) {
    next = [VEDANT_AUTHOR_PROFILE, ...next];
  } else if (existingVedant.photoUrl === "/vedant.jpg") {
    next = next.map((a) =>
      a.id === VEDANT_AUTHOR_ID
        ? { ...a, photoUrl: VEDANT_AUTHOR_PROFILE.photoUrl }
        : a
    );
  }
  const existingPayal = next.find((a) => a.id === PAYAL_AUTHOR_ID);
  if (!existingPayal) {
    next = [PAYAL_AUTHOR_PROFILE, ...next];
  } else if (
    existingPayal.bio === "Book Coach and Author." ||
    existingPayal.books.some((b) => b.description.includes("Coming soon"))
  ) {
    next = next.map((a) =>
      a.id === PAYAL_AUTHOR_ID ? { ...PAYAL_AUTHOR_PROFILE, posts: a.posts, announcements: a.announcements } : a
    );
  }
  return next;
}

export function loadAuthorStore(): AuthorStoreData {
  if (typeof window === "undefined") {
    return { authors: withFeaturedAuthors(DEFAULT_AUTHORS) };
  }
  try {
    const raw = window.localStorage.getItem(AUTHOR_STORE_KEY);
    if (!raw) {
      return { authors: withFeaturedAuthors(DEFAULT_AUTHORS) };
    }
    const parsed = JSON.parse(raw) as AuthorStoreData;
    if (!parsed || !Array.isArray(parsed.authors)) {
      return { authors: withFeaturedAuthors(DEFAULT_AUTHORS) };
    }
    return { authors: withFeaturedAuthors(parsed.authors) };
  } catch {
    return { authors: withFeaturedAuthors(DEFAULT_AUTHORS) };
  }
}

export function saveAuthorStore(data: AuthorStoreData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AUTHOR_STORE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function slugifyAuthorName(name: string): string {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || `author-${Date.now()}`
  );
}

export function getAuthorInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
