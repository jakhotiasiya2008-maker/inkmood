import type { Book } from "@/lib/types";

export interface EditorialOverview {
  genreLabel: string;
  intro: string; // Original spoiler-free introduction
  wideImage?: {
    src: string;
    alt: string;
    caption: string;
    source: string;
    hasCandleOrWindow?: boolean;
  };
  likeIf: [string, string, string];
  sampleQuote: {
    text: string;
    author: string;
  };
  sealedNotePage: number;
}

const EDITORIAL_BY_KEY: Record<string, EditorialOverview> = {
  OL32466W: {
    genreLabel: "Classics · 1843",
    intro:
      "On a bitter, fog-choked Christmas Eve in London, a tight-fisted old clerk locks his door against carollers, charity, and warmth alike. Before the bells strike dawn, a night of unexpected company opens the shutters on his own past, the quiet struggles right outside his window, and the kind of life he might still choose to live. Short enough to finish in a single winter evening, yet generous enough to echo long after the last page turns.",
    wideImage: {
      src: "/editorial/christmas-carol-fezziwig.jpg",
      alt: "Mr. Fezziwig's Ball, 1843 hand-coloured etching by John Leech",
      caption: "Mr. Fezziwig’s Ball",
      source: "Illustration by John Leech (1843) · Public Domain · Wikimedia Commons",
      hasCandleOrWindow: true,
    },
    likeIf: [
      "You love winter stories that feel bright beside a candle.",
      "You want a classic you can read in one unhurried evening.",
      "You believe it is never too late to soften a hardened heart.",
    ],
    sampleQuote: {
      text: "I came for the ghosts and stayed for the warmth of a single lit room on a cold street.",
      author: "Eleanor W.",
    },
    sealedNotePage: 40,
  },
};

export function getEditorialOverview(
  book: Book,
  fallbackDescription?: string | null
): EditorialOverview {
  const byKey = EDITORIAL_BY_KEY[book.open_library_key];
  if (byKey) return byKey;

  const t = book.title.toLowerCase();
  if (t.includes("christmas carol")) {
    return EDITORIAL_BY_KEY.OL32466W;
  }

  const genre = book.metadata?.genre || "Fiction";
  const year = book.first_publish_year ? ` · ${book.first_publish_year}` : "";
  const cleanIntro =
    fallbackDescription?.trim() ||
    `${book.title} by ${book.author} invites you into a world of quiet atmosphere, vivid voices, and turning points best discovered one chapter at a time.`;

  return {
    genreLabel: `${genre}${year}`,
    intro: cleanIntro,
    likeIf: [
      `You are in the mood for ${genre.toLowerCase()} with lingering atmosphere.`,
      `You enjoy discovering ${book.author}’s voice at your own pace.`,
      "You like stories that invite quiet reflection after the chapter ends.",
    ],
    sampleQuote: {
      text: "A book that rewards slowing down and noticing the smallest details along the way.",
      author: "Clara M.",
    },
    sealedNotePage: 40,
  };
}
