import type { Book } from "./types";
import { SAMPLE_BOOKS } from "./sample-data";

export type ReadingShelfStatus = "want_to_read" | "reading" | "paused" | "finished";

export interface BookColorTheme {
  id: string;
  name: string;
  bg: string;
  surface: string;
  text: string;
  accent: string;
}

export interface BookProgress {
  currentPage: number;
  totalPages: number;
  updatedAt: string;
}

export interface DiscussionReply {
  id: string;
  author: string;
  body: string;
  upvotes: number;
  spoiler: boolean;
  isSample?: boolean;
  createdAt: string;
  replies: DiscussionReply[];
}

export type SpoilerMode = "safe" | "peek" | "all";

export interface DiscussionThread {
  id: string;
  title: string;
  author: string;
  body: string;
  upvotes: number;
  spoiler: boolean;
  spoilerPct?: number; // % through book where safe to read
  isSample?: boolean;
  createdAt: string;
  replies: DiscussionReply[];
}

export interface BookReviewCraftRatings {
  plot?: number;
  characters?: number;
  writing?: number;
  ending?: number;
}

export interface BookReview {
  id: string;
  author: string;
  rating: number; // 0..5 (supports half stars: 0.5, 1.5, ...)
  craftRatings?: BookReviewCraftRatings;
  reactions?: string[];
  body: string;
  spoiler: boolean;
  spoilerPct?: number;
  tagKind?: "chapter" | "page";
  tagValue?: number;
  isEnding?: boolean;
  isSample?: boolean;
  createdAt: string;
}

export interface BookBoardItem {
  id: string;
  type: "image" | "quote" | "note";
  content: string;
  label?: string;
}

export interface BookChatMessage {
  id: string;
  author: string;
  body: string;
  isSample?: boolean;
  createdAt: string;
}

export interface BookClub {
  id: string;
  name: string;
  description: string;
  schedule: string;
  isSample?: boolean;
  createdAt: string;
}

export type CharacterVerdict = "hero" | "villain" | "misunderstood";

export interface CaseArgument {
  id: string;
  side: "for" | "against";
  author: string;
  body: string;
  upvotes: number;
  isSample?: boolean;
  replies: Array<{ id: string; author: string; body: string }>;
}

export interface CharacterOpinion {
  id: string;
  kind: "theory" | "what_if" | "letter";
  author: string;
  body: string;
  isSample?: boolean;
  createdAt: string;
}

export interface CharacterMeters {
  loyalty: number; // 0..5
  courage: number; // 0..5
  charm: number; // 0..5
  chaos: number; // 0..5
  redFlags: number; // 0..5
}

export type AestheticFilter =
  | "none"
  | "dark_red"
  | "sepia"
  | "bw"
  | "candlelight";

export interface AestheticTile {
  imageKey: string; // IndexedDB key OR static /public path
  isStatic?: boolean;
  sourceLabel?: string;
  zoom: number; // 1..2.5
  offsetX: number; // -50..50 (%)
  offsetY: number; // -50..50 (%)
}

export interface CharacterAesthetic {
  id: string;
  creatorName: string;
  centreText: string;
  centreTheme: "cream" | "dark_red";
  filter: AestheticFilter;
  tiles: Array<AestheticTile | null>; // length 8 (outer tiles around centre)
  createdAt: string;
}

export interface CharacterRecord {
  id: string;
  name: string;
  roleNote: string;
  spoilerPct: number; // hides name/content when reader is behind in Safe/Peek mode
  alignment?: "good" | "bad" | "complex";
  aesthetics?: CharacterAesthetic[];
  isSample?: boolean;
  sampleVotes: { hero: number; villain: number; misunderstood: number };
  myInitialVote: CharacterVerdict | null;
  myFinalVote: CharacterVerdict | null; // Change of heart after finishing
  meters?: CharacterMeters;
  impressions?: string[];
  traits: string[];
  quotes: string[];
  songLinks: Array<{ title: string; url: string }>;
  images: Array<{ id: string; src: string; label?: string }>;
  caseFile: CaseArgument[];
  opinions: CharacterOpinion[];
}

export type CapsuleOutcome = "right" | "wrong" | "partly_right";

export interface TimeCapsuleEntry {
  id: string;
  prediction: string;
  sealedAtPage: number;
  openAtPage: number;
  outcome: CapsuleOutcome | null;
  isSample?: boolean;
  createdAt: string;
}

export interface BookSoundtrackItem {
  id: string;
  title: string;
  spotifyUrl: string;
  chapter?: number; // optional: link song to a specific chapter
  officialSource?: string; // only label as official when a source URL/note is given
  upvotes: number;
  createdAt: string;
}

export interface BookBlogPost {
  id: string;
  title: string;
  author: string;
  body: string;
  likes: number;
  createdAt: string;
}

export type PageNoteFeeling =
  | "Changed me"
  | "This is the title"
  | "I cried"
  | "I smiled"
  | "I'm furious";

export interface PageNoteReply {
  id: string;
  author: string;
  body: string;
  createdAt: string;
}

export interface PageNote {
  id: string;
  pageNumber: number;
  feeling: PageNoteFeeling;
  note: string;
  author: string;
  meTooCount: number;
  meTooByMe?: boolean;
  replies: PageNoteReply[];
  isSample?: boolean;
  createdAt: string;
}

export interface ChapterCommentReply {
  id: string;
  author: string;
  body: string;
  tagKind?: "chapter" | "page";
  tagValue?: number;
  isEnding?: boolean;
  createdAt: string;
}

export interface ChapterComment {
  id: string;
  author: string;
  body: string;
  spoiler: boolean;
  pageNumber?: number;
  tagKind?: "chapter" | "page";
  tagValue?: number;
  isEnding?: boolean;
  isSample?: boolean;
  createdAt: string;
  replies: ChapterCommentReply[];
}

export interface BookDebateSide {
  id: string;
  label: string;
  votes: number;
}

export interface BookDebate {
  id: string;
  prompt: string;
  sides: BookDebateSide[];
  myVoteSideId: string | null;
  isSample?: boolean;
  createdAt: string;
}

export type MementoKind = "quote" | "note" | "thought" | "keepsake";

export interface MementoEntry {
  id: string;
  kind: MementoKind;
  body: string;
  page?: number;
  isPrivate: boolean;
  createdAt: string;
}

export interface InlineComment {
  id: string;
  author: string;
  body: string;
  tagKind?: "chapter" | "page";
  tagValue?: number;
  isEnding?: boolean;
  createdAt: string;
}

export interface BeforeYouReadQuestionState {
  counts: Record<string, number>;
  myAnswer: string | null;
  source?: string;
}

export interface BeforeYouReadData {
  happyEnding: BeforeYouReadQuestionState;
  thirdPartyRift: BeforeYouReadQuestionState;
  cliffhanger: BeforeYouReadQuestionState;
}

export interface BookReflection {
  feeling?: string;
  happyEnding?: string;
  thirdPartyRift?: string;
  cliffhanger?: string;
  skipped?: boolean;
  savedAt: string;
}

export interface BookRecord {
  status: ReadingShelfStatus;
  theme: BookColorTheme;
  progress: BookProgress;
  vibeTags: string[];
  notes: string;
  boardItems: BookBoardItem[];
  threads: DiscussionThread[];
  reviews: BookReview[];
  clubs: BookClub[];
  chat: BookChatMessage[];
  characters?: CharacterRecord[];
  timeCapsules?: TimeCapsuleEntry[];
  soundtrack?: BookSoundtrackItem[];
  blogs?: BookBlogPost[];
  pageNotes?: PageNote[];
  chapterCount?: number;
  currentChapter?: number;
  trackBy?: "chapter" | "page";
  chapterComments?: Record<number, ChapterComment[]>;
  debates?: BookDebate[];
  mementos?: MementoEntry[];
  readerSummary?: string;
  beforeYouRead?: BeforeYouReadData;
  reflection?: BookReflection;
  inlineComments?: Record<string, InlineComment[]>;
  journeyImages?: Record<string, string>;
  journeyMusicUrl?: string;
  dateStarted?: string;
  dateFinished?: string;
  dnf?: boolean;
  seriesOrder?: string;
  moodTag?: string;
  pace?: "slow" | "medium" | "fast";
  favoriteQuote?: string;
  contentWarnings?: {
    graphic?: string;
    moderate?: string;
    minor?: string;
  };
  rating?: number | null;
  sentiment?: "loved" | "liked" | "not_for_me" | null;
  paper?: "ivory" | "grain" | "dots" | "grid";
  headingFont?: "fraunces" | "cormorant" | "playfair" | "lora";
  decoration?: "none" | "flourish" | "botanical" | "stars";
  ambient?: "off" | "rain" | "fireplace";
  spoilerMode?: SpoilerMode;
  hasSetProgress?: boolean;
  reportedSpoilers?: string[];
  goodreadsUrl?: string;
  amazonUrl?: string;
}

/** Validates an author-supplied external URL (http/https only). Returns null if empty or invalid. */
export function safeExternalHttpUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export interface LibraryStoreData {
  books: Book[];
  records: Record<string, BookRecord>; // keyed by open_library_key
}

export const BOOK_COLOR_THEMES: BookColorTheme[] = [
  {
    id: "ivory",
    name: "Ivory Study",
    bg: "#FAF7F1",
    surface: "#F1EAE0",
    text: "#241D18",
    accent: "#6B2D38",
  },
  {
    id: "walnut",
    name: "Walnut Evening",
    bg: "#261C15",
    surface: "#34271D",
    text: "#F2E9DD",
    accent: "#C6955E",
  },
  {
    id: "sage",
    name: "Sage Conservatory",
    bg: "#EEF1EA",
    surface: "#E0E6D9",
    text: "#263024",
    accent: "#5D7353",
  },
  {
    id: "burgundy",
    name: "Burgundy Library",
    bg: "#341B22",
    surface: "#44242D",
    text: "#F7ECEE",
    accent: "#C98994",
  },
  {
    id: "starlit",
    name: "Starlit Parchment",
    bg: "#171D29",
    surface: "#212A3A",
    text: "#EDE8DF",
    accent: "#C9A96E",
  },
  {
    id: "linen",
    name: "Quiet Linen",
    bg: "#F3EFE8",
    surface: "#E8E1D6",
    text: "#2A2521",
    accent: "#7D6A57",
  },
];

const STORAGE_KEY = "inkmood_nologin_v3";

function createDefaultRecord(book: Book): BookRecord {
  return {
    status: "want_to_read",
    theme: BOOK_COLOR_THEMES[0],
    progress: {
      currentPage: 0,
      totalPages: book.total_pages || 300,
      updatedAt: new Date().toISOString(),
    },
    vibeTags: book.metadata?.tags?.slice(0, 3) || [],
    notes: "",
    boardItems: [],
    threads: [],
    reviews: [],
    clubs: [],
    chat: [],
    characters: [],
    timeCapsules: [],
    rating: null,
    sentiment: null,
    paper: "ivory",
    headingFont: "fraunces",
    decoration: "flourish",
    ambient: "off",
    spoilerMode: "safe",
    hasSetProgress: false,
    reportedSpoilers: [],
  };
}

export function createSeedStore(): LibraryStoreData {
  const records: Record<string, BookRecord> = {};
  for (const book of SAMPLE_BOOKS) {
    records[book.open_library_key] = createDefaultRecord(book);
  }

  // Clearly labelled sample states & sample posts
  records["OL20007919W"] = {
    ...records["OL20007919W"],
    status: "reading",
    theme: BOOK_COLOR_THEMES[1], // Walnut Evening
    progress: {
      currentPage: 168,
      totalPages: 272,
      updatedAt: "2026-12-23T18:00:00Z",
    },
    vibeTags: ["Labyrinth", "Dreamlike", "Quiet wonder"],
    notes: "Sample note: Read the opening journal entries beside a rainy window.",
    boardItems: [
      {
        id: "sb-1",
        type: "quote",
        content: "The Beauty of the House is immeasurable; its Kindness infinite.",
        label: "Sample quote · p. 32",
      },
    ],
    threads: [
      {
        id: "st-1",
        title: "The tides and the marble statues",
        author: "Sample Reader",
        body: "Sample post: Did anyone else feel like the House itself is the most comforting character in the opening chapters?",
        upvotes: 14,
        spoiler: false,
        spoilerPct: 0,
        isSample: true,
        createdAt: "2026-12-21T10:00:00Z",
        replies: [
          {
            id: "sr-1",
            author: "Sample Reader",
            body: "Sample reply: Yes! The way he records every tide made it feel peaceful rather than eerie.",
            upvotes: 6,
            spoiler: false,
            isSample: true,
            createdAt: "2026-12-21T11:30:00Z",
            replies: [],
          },
        ],
      },
      {
        id: "st-2",
        title: "About the missing index pages",
        author: "Sample Reader",
        body: "Sample spoiler post: Realizing the torn pages were his own older handwriting completely reshaped the mystery.",
        upvotes: 9,
        spoiler: true,
        spoilerPct: 75,
        isSample: true,
        createdAt: "2026-12-22T14:00:00Z",
        replies: [],
      },
    ],
    reviews: [
      {
        id: "rev-1",
        author: "Sample Reviewer",
        rating: 5,
        body: "Sample review: Luminous, gentle, and completely unforgettable. A quiet labyrinth you never want to leave.",
        spoiler: false,
        isSample: true,
        createdAt: "2026-12-20T19:00:00Z",
      },
    ],
    clubs: [
      {
        id: "club-1",
        name: "Tidal Halls Slow Read",
        description: "Sample club: One relaxed journal section every Sunday evening with tea.",
        schedule: "Sundays · 15–20 pages a week",
        isSample: true,
        createdAt: "2026-12-18T12:00:00Z",
      },
    ],
    chat: [
      {
        id: "ch-1",
        author: "Sample Reader (Clara)",
        body: "Just finished Part I — the atmosphere of the marble halls is so calm.",
        isSample: true,
        createdAt: "2026-12-23T18:10:00Z",
      },
      {
        id: "ch-2",
        author: "Sample Reader (Julian)",
        body: "Wait until the tides rise in the lower vestibules — one of my favorite scenes.",
        isSample: true,
        createdAt: "2026-12-23T18:14:00Z",
      },
    ],
    characters: [
      {
        id: "char-piranesi",
        name: "Piranesi",
        roleNote: "Keeper of the Journals",
        spoilerPct: 0,
        isSample: true,
        sampleVotes: { hero: 19, villain: 0, misunderstood: 6 },
        myInitialVote: null,
        myFinalVote: null,
        meters: { loyalty: 5, courage: 4, charm: 4, chaos: 1, redFlags: 0 },
        impressions: ["Gentle", "Observant", "Luminous"],
        traits: ["Gentle", "Observant", "Devoted", "Curious"],
        quotes: ["I am determined to explore as far as the Hundredth Hall."],
        songLinks: [
          {
            title: "Nuvole Bianche — Ludovico Einaudi",
            url: "https://open.spotify.com/search/Nuvole%20Bianche%20Ludovico%20Einaudi",
          },
        ],
        images: [],
        caseFile: [
          {
            id: "cf-1",
            side: "for",
            author: "Sample Reader",
            body: "He tends to the statues, honors the dead, and meets every lonely day with gratitude.",
            upvotes: 11,
            isSample: true,
            replies: [
              { id: "cfr-1", author: "Sample Reader", body: "Agreed — his kindness is the heart of the book." },
            ],
          },
          {
            id: "cf-2",
            side: "against",
            author: "Sample Reader",
            body: "He sometimes overlooks red flags out of sheer trust in the Other.",
            upvotes: 4,
            isSample: true,
            replies: [],
          },
        ],
        opinions: [
          {
            id: "op-1",
            kind: "letter",
            author: "Sample Reader",
            body: "Dear Piranesi, thank you for showing us how to notice quiet beauty wherever we are.",
            isSample: true,
            createdAt: "2026-12-21T16:00:00Z",
          },
        ],
      },
      {
        id: "char-other",
        name: "The Other",
        roleNote: "Neat coat, patient smiles, twice-weekly meetings",
        spoilerPct: 0,
        isSample: true,
        sampleVotes: { hero: 1, villain: 17, misunderstood: 5 },
        myInitialVote: null,
        myFinalVote: null,
        meters: { loyalty: 1, courage: 2, charm: 4, chaos: 3, redFlags: 5 },
        impressions: ["Guarded", "Polished", "Elusive"],
        traits: ["Methodical", "Distant", "Ambitious"],
        quotes: ["We have a great deal to discuss, Piranesi."],
        songLinks: [],
        images: [],
        caseFile: [
          {
            id: "cf-other-1",
            side: "against",
            author: "Sample Reader",
            body: "He arrives with crisp boots and careful questions while keeping everything vital to himself.",
            upvotes: 14,
            isSample: true,
            replies: [],
          },
          {
            id: "cf-other-2",
            side: "for",
            author: "Sample Reader",
            body: "At first glance he appears attentive and brings practical supplies when the halls grow cold.",
            upvotes: 3,
            isSample: true,
            replies: [],
          },
        ],
        opinions: [],
      },
      {
        id: "char-albatross",
        name: "The Albatross",
        roleNote: "Quiet white wings nesting in the upper halls",
        spoilerPct: 0,
        isSample: true,
        sampleVotes: { hero: 12, villain: 0, misunderstood: 1 },
        myInitialVote: null,
        myFinalVote: null,
        meters: { loyalty: 4, courage: 5, charm: 5, chaos: 2, redFlags: 0 },
        impressions: ["Free", "Peaceful", "Graceful"],
        traits: ["Serene", "Unbound", "Loyal"],
        quotes: ["She looks down from the plinths as though blessing the tides."],
        songLinks: [],
        images: [],
        caseFile: [
          {
            id: "cf-alb-1",
            side: "for",
            author: "Sample Reader",
            body: "Brings warmth and a living heartbeat to the endless marble silence.",
            upvotes: 9,
            isSample: true,
            replies: [],
          },
        ],
        opinions: [],
      },
    ],
    timeCapsules: [
      {
        id: "tc-sample-1",
        prediction:
          "Sample prediction: The missing pages in the index were deliberately hidden by someone close to Piranesi.",
        sealedAtPage: 80,
        openAtPage: 210,
        outcome: null,
        isSample: true,
        createdAt: "2026-12-20T18:00:00Z",
      },
    ],
  };

  records["OL45883W"] = {
    ...records["OL45883W"],
    status: "reading",
    theme: BOOK_COLOR_THEMES[3], // Burgundy Library
    progress: {
      currentPage: 196,
      totalPages: 559,
      updatedAt: "2026-12-22T20:00:00Z",
    },
    vibeTags: ["Autumn", "Dark Academia", "Classics"],
  };

  records["OL21192732W"] = {
    ...records["OL21192732W"],
    status: "finished",
    theme: BOOK_COLOR_THEMES[2], // Sage Conservatory
    progress: {
      currentPage: 304,
      totalPages: 304,
      updatedAt: "2026-12-12T17:00:00Z",
    },
    vibeTags: ["Cozy", "Coffeehouse", "Found family"],
  };

  return {
    books: SAMPLE_BOOKS,
    records,
  };
}

/**
 * Separated localStorage repository.
 * Later, replace only these functions to connect Supabase/Postgres.
 */
export function loadLibraryStore(): LibraryStoreData {
  if (typeof window === "undefined") return createSeedStore();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedStore();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as LibraryStoreData;
    if (!parsed.books?.length) return createSeedStore();
    return parsed;
  } catch {
    return createSeedStore();
  }
}

export function saveLibraryStore(data: LibraryStoreData): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function ensureBookRecord(
  data: LibraryStoreData,
  book: Book
): LibraryStoreData {
  const existsBook = data.books.some(
    (b) => b.open_library_key === book.open_library_key
  );
  const nextBooks = existsBook ? data.books : [book, ...data.books];
  const nextRecords = data.records[book.open_library_key]
    ? data.records
    : {
        ...data.records,
        [book.open_library_key]: createDefaultRecord(book),
      };
  return { books: nextBooks, records: nextRecords };
}

export function getBookRecord(
  data: LibraryStoreData,
  book: Book
): BookRecord {
  return data.records[book.open_library_key] || createDefaultRecord(book);
}
