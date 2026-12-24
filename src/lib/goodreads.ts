import type { Book, JournalEntry, Sentiment } from "./types";

const SPINE_COLORS = [
  "#4A3347", // deep plum
  "#687A60", // sage
  "#A85844", // terracotta
  "#3A2B24", // walnut
  "#2F4152", // twilight slate
  "#8C6A4A", // warm ochre
];

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      current += '"';
      i++;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export interface ImportedGoodreadsRow {
  book: Book;
  entry: Omit<JournalEntry, "id" | "user_id" | "updated_at">;
}

/**
 * Parses a standard Goodreads library export CSV client-side.
 * Expects columns like Title, Author, My Rating, Date Read, Date Added,
 * Exclusive Shelf, Number of Pages, ISBN13.
 */
export function parseGoodreadsCsv(csvText: string): ImportedGoodreadsRow[] {
  const lines = csvText
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (name: string) => headers.findIndex((h) => h === name);

  const titleIdx = idx("title");
  const authorIdx = idx("author");
  const ratingIdx = idx("my rating");
  const dateReadIdx = idx("date read");
  const dateAddedIdx = idx("date added");
  const shelfIdx = idx("exclusive shelf");
  const pagesIdx = idx("number of pages");
  const isbnIdx = idx("isbn13");

  if (titleIdx === -1) return [];

  const rows: ImportedGoodreadsRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const rawTitle = cols[titleIdx]?.trim();
    if (!rawTitle) continue;

    const author = (cols[authorIdx] || "Unknown Author").trim();
    const ratingNum = Number(cols[ratingIdx] || 0);
    const rating = ratingNum >= 1 && ratingNum <= 5 ? ratingNum : null;
    const rawShelf = (cols[shelfIdx] || "read").toLowerCase();
    const shelf: JournalEntry["shelf"] =
      rawShelf === "currently-reading"
        ? "reading"
        : rawShelf === "to-read"
        ? "want_to_read"
        : "read";

    const sentiment: Sentiment | null =
      rating === null
        ? null
        : rating >= 5
        ? "loved"
        : rating >= 3
        ? "liked"
        : "not_for_me";

    const cleanDate = (val?: string | null) => {
      if (!val) return null;
      const normalized = val.replace(/\//g, "-").trim();
      return /^\d{4}-\d{2}-\d{2}$/.test(normalized) ? normalized : null;
    };

    const slug = rawTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 32);
    const bookId = `gr-${slug}-${i}`;
    const pages = Number(cols[pagesIdx] || 0) || null;
    const isbn = (cols[isbnIdx] || "").replace(/[="]/g, "").trim() || undefined;

    const book: Book = {
      id: bookId,
      open_library_key: bookId,
      title: rawTitle,
      author,
      cover_url: isbn
        ? `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`
        : null,
      total_pages: pages,
      first_publish_year: null,
      metadata: {
        genre: "Imported",
        isbn,
        buy_url: getBuyBookUrl({ title: rawTitle, author, isbn }),
      },
    };

    rows.push({
      book,
      entry: {
        book_id: bookId,
        shelf,
        date_started: cleanDate(cols[dateAddedIdx]),
        date_finished: cleanDate(cols[dateReadIdx]),
        rating,
        sentiment,
        spine_color: SPINE_COLORS[i % SPINE_COLORS.length],
      },
    });
  }

  return rows;
}

export function getBuyBookUrl(info: {
  title: string;
  author: string;
  isbn?: string;
}): string {
  if (info.isbn) {
    return `https://bookshop.org/book/${encodeURIComponent(info.isbn)}`;
  }
  return `https://bookshop.org/search?keywords=${encodeURIComponent(
    `${info.title} ${info.author}`
  )}`;
}
