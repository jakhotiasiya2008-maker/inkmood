import type { Book } from "@/lib/types";
import { HARRY_POTTER_OVERVIEW } from "./harry-potter-philosophers-stone";
import type { BookJourneyOverview } from "./types";

const ALL_OVERVIEWS: BookJourneyOverview[] = [HARRY_POTTER_OVERVIEW];

function normalizeApostrophes(s: string): string {
  return s.toLowerCase().replace(/[\u2018\u2019]/g, "'");
}

export function getBookJourneyOverview(book: Book): BookJourneyOverview | null {
  const key = book.open_library_key.toLowerCase();
  const title = normalizeApostrophes(book.title);

  return (
    ALL_OVERVIEWS.find((ov) =>
      ov.bookKeyMatch.some(
        (m) =>
          key === m.toLowerCase() ||
          title.includes(normalizeApostrophes(m))
      )
    ) || null
  );
}

export type { BookJourneyOverview, JourneyCharacter, JourneyStoryStop } from "./types";
