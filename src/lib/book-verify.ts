export type IdentifierKind = "isbn10" | "isbn13" | "asin";

export type IdentifierValidation =
  | { ok: true; kind: IdentifierKind; normalized: string }
  | { ok: false; error: string };

/** Strip hyphens, spaces, and uppercase for validation. */
export function normalizeIdentifier(raw: string): string {
  return raw.replace(/[\s-]+/g, "").toUpperCase();
}

function isValidIsbn10(code: string): boolean {
  if (!/^\d{9}[\dX]$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const ch = code[i];
    const val = ch === "X" ? 10 : Number(ch);
    sum += val * (10 - i);
  }
  return sum % 11 === 0;
}

function isValidIsbn13(code: string): boolean {
  if (!/^\d{13}$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(code[i]) * (i % 2 === 0 ? 1 : 3);
  }
  const check = (10 - (sum % 10)) % 10;
  return check === Number(code[12]);
}

export function validateBookIdentifier(raw: string): IdentifierValidation {
  const normalized = normalizeIdentifier(raw);
  if (!normalized) {
    return { ok: false, error: "Enter an ISBN-10, ISBN-13, or ASIN." };
  }

  // ISBN-13
  if (/^\d{13}$/.test(normalized)) {
    if (!isValidIsbn13(normalized)) {
      return {
        ok: false,
        error: "That 13-digit number failed the ISBN-13 check digit.",
      };
    }
    return { ok: true, kind: "isbn13", normalized };
  }

  // ISBN-10
  if (/^\d{9}[\dX]$/.test(normalized)) {
    if (!isValidIsbn10(normalized)) {
      return {
        ok: false,
        error: "That 10-character code failed the ISBN-10 checksum.",
      };
    }
    return { ok: true, kind: "isbn10", normalized };
  }

  // ASIN (10 alphanumeric characters, e.g. B08XYZ1234)
  if (/^[A-Z0-9]{10}$/.test(normalized)) {
    return { ok: true, kind: "asin", normalized };
  }

  return {
    ok: false,
    error:
      "Unrecognised format. Use a valid 10-digit ISBN-10, 13-digit ISBN-13, or 10-character ASIN.",
  };
}

export interface IsbnLookupResult {
  found: boolean;
  title?: string;
  publishYear?: number;
  coverUrl?: string;
  note: string;
}

/**
 * Queries Open Library for catalogue metadata matching an ISBN.
 * Note: An ISBN match confirms metadata only and is NEVER proof of authorship.
 */
export async function lookupIsbnOpenLibrary(
  isbn: string
): Promise<IsbnLookupResult> {
  try {
    const res = await fetch(
      `https://openlibrary.org/isbn/${encodeURIComponent(isbn)}.json`
    );
    if (!res.ok) {
      return {
        found: false,
        note: "No Open Library edition record found for this ISBN.",
      };
    }
    const data = (await res.json()) as {
      title?: string;
      publish_date?: string;
      covers?: number[];
    };
    const yearMatch = data.publish_date?.match(/\b(1[5-9]\d{2}|20\d{2})\b/);
    const coverId = Array.isArray(data.covers) ? data.covers[0] : undefined;
    return {
      found: true,
      title: data.title,
      publishYear: yearMatch ? Number(yearMatch[1]) : undefined,
      coverUrl: coverId
        ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`
        : undefined,
      note: "Catalogue metadata found on Open Library. An ISBN match is not proof of authorship.",
    };
  } catch {
    return {
      found: false,
      note: "Could not reach Open Library right now. You can still submit the book for review.",
    };
  }
}

export function formatIdentifierLabel(
  kind?: IdentifierKind,
  value?: string
): string | null {
  if (!value) return null;
  if (kind === "isbn13") return `ISBN-13: ${value}`;
  if (kind === "isbn10") return `ISBN-10: ${value}`;
  if (kind === "asin") return `ASIN: ${value}`;
  return value;
}
