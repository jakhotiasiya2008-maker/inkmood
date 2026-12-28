import React from "react";
import type { Book } from "./types";
import type { AuthorProfile } from "./author-store";

export const SUMMER_OF_SEVENTEEN_KEY = "isbn-9789334640229";
export const VEDANT_AUTHOR_ID = "vedant-baviskar";

export const SUMMER_OF_SEVENTEEN_DESCRIPTION = [
  "Seventeen. An age caught somewhere between childhood and adulthood, where every feeling seems deeper, every mistake feels bigger, and every moment has the potential to change your life.",
  "*The Summer of Seventeen* is a journey through teenage life, loneliness, friendship, love, heartbreak, adventure, and self-discovery. It follows the experiences of growing up, navigating unexpected emotions, facing difficult truths, and discovering parts of yourself you never knew existed.",
  "From the innocence of first feelings to the chaos of unexpected circumstances, this story captures the beautiful yet complicated reality of being seventeen.",
  "Because sometimes, the summers that change us the most are the ones we never see coming.",
  "A story about growing up, falling in love, getting lost, and finding yourself.",
].join("\n\n");

export const VEDANT_BIO = [
  "Vedant Baviskar is an emerging young author with a passion for storytelling, creativity, and exploring the complexities of human emotions. Through his writing, he seeks to capture experiences that often remain unspoken — loneliness, love, identity, growing up, and the little moments that leave lasting impressions.",
  "*The Summer of Seventeen* is a reflection of his interest in teenage experiences and the journey of discovering oneself. He believes that every individual has a story worth telling, and sometimes, the most meaningful stories are found in the simplest moments of life.",
].join("\n\n");

export const SUMMER_OF_SEVENTEEN_LINKS = {
  websiteUrl: "https://the-summer-of-seventeen.vercel.app/",
  amazonUrl:
    "https://www.amazon.in/SUMMER-SEVENTEEN-VEDANT-BAVISKAR/dp/9334640227",
  goodreadsUrl:
    "https://www.goodreads.com/book/show/259356141-the-summer-of-seventeen",
  namyaSetuUrl:
    "https://namyasetu.com/nbl/p/the-summer-of-seventeen/9789334640229",
} as const;

export const SUMMER_OF_SEVENTEEN_BOOK: Book = {
  id: "book-9789334640229",
  open_library_key: SUMMER_OF_SEVENTEEN_KEY,
  title: "The Summer of Seventeen",
  author: "Vedant Baviskar",
  cover_url: "/cover.png",
  total_pages: null,
  first_publish_year: null,
  metadata: {
    genre: "Young Adult Contemporary Fiction",
    format: "Paperback, English",
    author_slug: VEDANT_AUTHOR_ID,
    isbn: "9789334640229",
    tags: [
      "young adult",
      "contemporary fiction",
      "coming of age",
      "friendship",
      "love",
    ],
    description: SUMMER_OF_SEVENTEEN_DESCRIPTION,
    website_url: SUMMER_OF_SEVENTEEN_LINKS.websiteUrl,
    amazon_url: SUMMER_OF_SEVENTEEN_LINKS.amazonUrl,
    goodreads_url: SUMMER_OF_SEVENTEEN_LINKS.goodreadsUrl,
    namya_setu_url: SUMMER_OF_SEVENTEEN_LINKS.namyaSetuUrl,
  },
};

export const VEDANT_AUTHOR_PROFILE: AuthorProfile = {
  id: VEDANT_AUTHOR_ID,
  name: "Vedant Baviskar",
  tagline: "Author of The Summer of Seventeen",
  photoUrl: "/summer/author-silhouette.jpg",
  bio: VEDANT_BIO,
  isDemo: false,
  books: [
    {
      id: "book-9789334640229",
      title: "The Summer of Seventeen",
      genre: "Young Adult Contemporary Fiction",
      description: SUMMER_OF_SEVENTEEN_DESCRIPTION,
      coverUrl: "/cover.png",
      websiteUrl: SUMMER_OF_SEVENTEEN_LINKS.websiteUrl,
      amazonUrl: SUMMER_OF_SEVENTEEN_LINKS.amazonUrl,
      goodreadsUrl: SUMMER_OF_SEVENTEEN_LINKS.goodreadsUrl,
      namyaSetuUrl: SUMMER_OF_SEVENTEEN_LINKS.namyaSetuUrl,
      identifier: "9789334640229",
      identifierKind: "isbn13",
      reviewStatus: "approved",
      isDemo: false,
      createdAt: "2026-12-28T00:00:00.000Z",
    },
  ],
  posts: [],
  announcements: [],
};

/**
 * Renders *text between asterisks* as <em> italics without using dangerouslySetInnerHTML.
 */
export function renderAsteriskItalics(text: string): React.ReactNode {
  const parts = text.split(/(\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.length >= 3 && part.startsWith("*") && part.endsWith("*")) {
      return (
        <em key={idx} className="italic pr-[0.08em]">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/** Allows either valid http(s) URLs or safe local root-relative asset paths like /cover.jpg */
export function safeAssetOrHttpUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
