export type AuthorHubSection = "meet" | "ama" | "corner";

export type AuthorHubFlair =
  | "New Release"
  | "Introduction"
  | "AMA"
  | "Writing Craft"
  | "Book Chat";

export const AUTHOR_HUB_FLAIRS: AuthorHubFlair[] = [
  "New Release",
  "Introduction",
  "AMA",
  "Writing Craft",
  "Book Chat",
];

export const AUTHOR_HUB_SECTIONS: Array<{
  id: AuthorHubSection;
  label: string;
  subtitle: string;
  emptyTitle: string;
  prompts: string[];
}> = [
  {
    id: "meet",
    label: "Meet the Author",
    subtitle: "Introductions, debut journeys, and the stories behind the books.",
    emptyTitle: "Welcome the first new voice",
    prompts: [
      "What inspired your debut story?",
      "Share one line about what you're currently writing.",
      "Introduce yourself and the book you just released!",
    ],
  },
  {
    id: "ama",
    label: "Ask Me Anything",
    subtitle: "Curious readers ask authors about characters, worlds, and publishing.",
    emptyTitle: "Pull up a chair for the first Q&A",
    prompts: [
      "Which character surprised you the most while writing?",
      "What does your ideal writing setup look like?",
      "How did you choose your book's title?",
    ],
  },
  {
    id: "corner",
    label: "Author's Corner",
    subtitle: "Writers talking about writing — craft, routines, and gentle encouragement.",
    emptyTitle: "Start the conversation at the writers' table",
    prompts: [
      "What helped you get past a tough chapter this week?",
      "Share your favourite editing trick or word-count habit.",
      "How do you stay motivated between drafts?",
    ],
  },
];

export interface AuthorHubThread {
  id: string;
  section: AuthorHubSection;
  title: string;
  authorName: string;
  authorId?: string;
  flair: AuthorHubFlair;
  body: string;
  createdAt: string;
  isSample?: boolean;
  replies: Array<{
    id: string;
    author: string;
    body: string;
    createdAt: string;
  }>;
}

export interface AuthorHubData {
  featuredAuthorId: string | null;
  threads: AuthorHubThread[];
}

const HUB_STORAGE_KEY = "shelf_mate_authors_hub_v1";

export function loadAuthorHubData(): AuthorHubData {
  if (typeof window === "undefined") {
    return { featuredAuthorId: null, threads: [] };
  }
  try {
    const raw = window.localStorage.getItem(HUB_STORAGE_KEY);
    if (!raw) return { featuredAuthorId: null, threads: [] };
    const parsed = JSON.parse(raw) as Partial<AuthorHubData>;
    return {
      featuredAuthorId:
        typeof parsed.featuredAuthorId === "string"
          ? parsed.featuredAuthorId
          : null,
      threads: Array.isArray(parsed.threads) ? parsed.threads : [],
    };
  } catch {
    return { featuredAuthorId: null, threads: [] };
  }
}

export function saveAuthorHubData(data: AuthorHubData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HUB_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export function formatHubTime(iso: string): string {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
