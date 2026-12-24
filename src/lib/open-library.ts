import type { Book } from "./types";

interface OpenLibraryDoc {
  key: string;
  title: string;
  author_name?: string[];
  cover_i?: number;
  number_of_pages_median?: number;
  first_publish_year?: number;
  subject?: string[];
}

export async function searchOpenLibraryBooks(query: string): Promise<Book[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(
    trimmed
  )}&limit=12&fields=key,title,author_name,cover_i,number_of_pages_median,first_publish_year,subject`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error("Could not search Open Library right now.");
  }

  const data = (await res.json()) as { docs: OpenLibraryDoc[] };
  return (data.docs || []).map((doc) => {
    const cleanKey = doc.key.replace(/^\/works\//, "");
    return {
      id: `ol-${cleanKey}`,
      open_library_key: cleanKey,
      title: doc.title,
      author: doc.author_name?.[0] || "Unknown Author",
      cover_url: doc.cover_i
        ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`
        : null,
      total_pages: doc.number_of_pages_median || 320,
      first_publish_year: doc.first_publish_year || null,
      metadata: {
        genre: doc.subject?.[0] || "Fiction",
        tags: (doc.subject || []).slice(0, 3),
      },
    };
  });
}

export function formatProgress(
  pct: number,
  currentPage?: number | null,
  totalPages?: number | null
): string {
  const rounded = Math.round(pct);
  if (currentPage && totalPages) {
    return `p. ${currentPage}/${totalPages} · ${rounded}%`;
  }
  return `${rounded}%`;
}
