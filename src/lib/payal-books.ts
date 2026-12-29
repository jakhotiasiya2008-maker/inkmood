import type { Book } from "./types";
import type { AuthorProfile } from "./author-store";

export const PAYAL_AUTHOR_ID = "payal-patnaik";
export const PAYAL_WEBSITE_URL = "https://authorpayal.app/";
export const PAYAL_BIO =
  "Book coach and author with over two decades in corporate Learning and Development.";

/** Single shared book size setting used across the Featured shelf (matches The Summer of Seventeen). */
export const FEATURED_BOOK_SIZE = {
  width: 88,
  height: 282,
} as const;

export interface PayalBookDetails {
  key: string;
  title: string;
  subtitle?: string;
  authorLabel: string;
  about: string;
  themes: string[];
  whoItsFor: string;
  amazonUrl: string;
  coverUrl: string;
  spineColor: string;
  spineTitle: string;
}

export const PAYAL_BOOK_DETAILS: Record<string, PayalBookDetails> = {
  "payal-unchase": {
    key: "payal-unchase",
    title: "Unchase: A Journey Back to You",
    authorLabel: "Payal Patnaik",
    about:
      "What if the life you're chasing is wearing you out? Payal Patnaik invites readers to step away from hustle and burnout. Drawing on her corporate leadership experience, yoga and meditation, she explores a way back from exhaustion towards energy, calm and presence. It is for working women, busy professionals and anyone ready to pause and find clarity.",
    themes: ["burnout", "clarity", "authenticity", "peace"],
    whoItsFor:
      "Working women, busy professionals, anyone who feels stuck in the chase.",
    amazonUrl: "https://amzn.in/d/ecHyEFN",
    coverUrl: "/payal/unchase.jpg",
    spineColor: "#5e2a34",
    spineTitle: "Unchase",
  },
  "payal-two-generations-apart": {
    key: "payal-two-generations-apart",
    title: "Two Generations Apart",
    subtitle: "A Gen X Mom, A Gen Z Son and a Lot of Downloading Issues",
    authorLabel: "Atharv Ram and Payal Patnaik",
    about:
      "One family, two generations and plenty lost in translation. Atharv Ram and Payal Patnaik look at the gap between a Gen X mom and her Gen Z son. It is a book for parents and young people who want to understand each other a little better.",
    themes: ["family", "communication", "the generation gap"],
    whoItsFor: "Parents, teenagers and young adults.",
    amazonUrl: "https://amzn.in/d/0f6wPh80",
    coverUrl: "/payal/two-generations-apart.jpg",
    spineColor: "#1f3a47",
    spineTitle: "Two Generations Apart",
  },
  "payal-her-in-her-story": {
    key: "payal-her-in-her-story",
    title: "The HER in Her Story",
    authorLabel: "Anthology edited by Payal Patnaik",
    about:
      "Every woman has a story that deserves to be heard. Edited by Payal Patnaik, this anthology brings together 11 women and their 11 stories, giving each voice its own space.",
    themes: ["resilience", "identity", "women's voices"],
    whoItsFor: "Readers who love true, personal stories.",
    amazonUrl: "https://www.amazon.in/dp/8167445828",
    coverUrl: "/payal/her-in-her-story.jpg",
    spineColor: "#4f3220",
    spineTitle: "The HER in Her Story",
  },
};

export const PAYAL_BOOKS: Book[] = [
  {
    id: "payal-unchase",
    open_library_key: "payal-unchase",
    title: "Unchase: A Journey Back to You",
    author: "Payal Patnaik",
    cover_url: "/payal/unchase.jpg",
    total_pages: null,
    first_publish_year: null,
    metadata: {
      genre: "Featured",
      author_slug: PAYAL_AUTHOR_ID,
      description: PAYAL_BOOK_DETAILS["payal-unchase"].about,
      amazon_url: "https://amzn.in/d/ecHyEFN",
      tags: ["featured", ...PAYAL_BOOK_DETAILS["payal-unchase"].themes],
    },
  },
  {
    id: "payal-two-generations-apart",
    open_library_key: "payal-two-generations-apart",
    title: "Two Generations Apart",
    author: "Atharv Ram and Payal Patnaik",
    cover_url: "/payal/two-generations-apart.jpg",
    total_pages: null,
    first_publish_year: null,
    metadata: {
      genre: "Featured",
      author_slug: PAYAL_AUTHOR_ID,
      description: PAYAL_BOOK_DETAILS["payal-two-generations-apart"].about,
      amazon_url: "https://amzn.in/d/0f6wPh80",
      tags: [
        "featured",
        ...PAYAL_BOOK_DETAILS["payal-two-generations-apart"].themes,
      ],
    },
  },
  {
    id: "payal-her-in-her-story",
    open_library_key: "payal-her-in-her-story",
    title: "The HER in Her Story",
    author: "Edited by Payal Patnaik",
    cover_url: "/payal/her-in-her-story.jpg",
    total_pages: null,
    first_publish_year: null,
    metadata: {
      genre: "Anthology",
      author_slug: PAYAL_AUTHOR_ID,
      description: PAYAL_BOOK_DETAILS["payal-her-in-her-story"].about,
      amazon_url: "https://www.amazon.in/dp/8167445828",
      tags: [
        "featured",
        "anthology",
        ...PAYAL_BOOK_DETAILS["payal-her-in-her-story"].themes,
      ],
    },
  },
];

export const PAYAL_AUTHOR_PROFILE: AuthorProfile = {
  id: PAYAL_AUTHOR_ID,
  name: "Payal Patnaik",
  tagline: "Book Coach and Author",
  bio: PAYAL_BIO,
  websiteUrl: PAYAL_WEBSITE_URL,
  isDemo: false,
  books: [
    {
      id: "payal-unchase",
      title: "Unchase: A Journey Back to You",
      genre: "Personal Growth",
      description: PAYAL_BOOK_DETAILS["payal-unchase"].about,
      coverUrl: "/payal/unchase.jpg",
      amazonUrl: "https://amzn.in/d/ecHyEFN",
      reviewStatus: "approved",
      isDemo: false,
      createdAt: "2026-12-29T00:00:00.000Z",
    },
    {
      id: "payal-two-generations-apart",
      title: "Two Generations Apart",
      genre: "Family & Relationships",
      description: `${PAYAL_BOOK_DETAILS["payal-two-generations-apart"].subtitle} — ${PAYAL_BOOK_DETAILS["payal-two-generations-apart"].about}`,
      coverUrl: "/payal/two-generations-apart.jpg",
      amazonUrl: "https://amzn.in/d/0f6wPh80",
      reviewStatus: "approved",
      isDemo: false,
      createdAt: "2026-12-29T00:00:00.000Z",
    },
    {
      id: "payal-her-in-her-story",
      title: "The HER in Her Story",
      genre: "Anthology",
      description: PAYAL_BOOK_DETAILS["payal-her-in-her-story"].about,
      coverUrl: "/payal/her-in-her-story.jpg",
      amazonUrl: "https://www.amazon.in/dp/8167445828",
      reviewStatus: "approved",
      isDemo: false,
      createdAt: "2026-12-29T00:00:00.000Z",
    },
  ],
  posts: [],
  announcements: [],
};

export const PAYAL_SPINE_COLORS: Record<string, string> = {
  "payal-unchase": "#5e2a34",
  "payal-two-generations-apart": "#1f3a47",
  "payal-her-in-her-story": "#4f3220",
};
