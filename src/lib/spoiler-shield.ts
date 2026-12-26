import type { BookRecord, SpoilerMode } from "./library-store";

export interface SpoilerTagInfo {
  tagKind?: "chapter" | "page";
  tagValue?: number;
  isEnding?: boolean;
  spoiler?: boolean;
}

/**
 * Returns the reader's active tracking unit ("chapter" by default).
 */
export function getTrackUnit(record: BookRecord): "chapter" | "page" {
  return record.trackBy === "page" ? "page" : "chapter";
}

export function getReaderPosition(record: BookRecord): number {
  return getTrackUnit(record) === "page"
    ? record.progress.currentPage || 0
    : record.currentChapter || 0;
}

export function formatSpoilerTag(
  item: SpoilerTagInfo,
  fallbackUnit: "chapter" | "page" = "chapter"
): string {
  if (item.isEnding) return "Ending";
  if (typeof item.tagValue === "number" && item.tagValue > 0) {
    const unit = item.tagKind || fallbackUnit;
    return unit === "page" ? `Page ${item.tagValue}` : `Chapter ${item.tagValue}`;
  }
  if (item.spoiler) return "Spoiler";
  return "";
}

/**
 * Determines whether a tagged item must stay hidden under the reader's
 * current Spoiler Shield mode ("safe" | "peek" | "all") and position.
 *
 * - ALL: nothing hidden.
 * - SAFE / PEEK:
 *   - Items marked `isEnding` stay hidden unless reader finished the book.
 *   - Items with a tag ahead of reader's position (in the matching unit) stay hidden.
 *   - Items with legacy `spoiler: true` and no numeric tag stay hidden until revealed/finished.
 */
export function isHiddenByShield(
  item: SpoilerTagInfo,
  record: BookRecord,
  mode: SpoilerMode
): boolean {
  if (mode === "all") return false;
  const isFinished = record.status === "finished";
  if (item.isEnding) return !isFinished;

  const unit = getTrackUnit(record);
  const myPos = getReaderPosition(record);

  if (typeof item.tagValue === "number" && item.tagValue > 0) {
    const itemUnit = item.tagKind || unit;
    if (itemUnit === unit) {
      return myPos < item.tagValue;
    }
    // Cross-unit fallback: estimate using chapterCount / totalPages when available
    const totalCh = record.chapterCount || 0;
    const totalPg = record.progress.totalPages || 0;
    if (totalCh > 0 && totalPg > 0) {
      const myPct = unit === "page" ? myPos / totalPg : myPos / totalCh;
      const itemPct = itemUnit === "page" ? item.tagValue / totalPg : item.tagValue / totalCh;
      return myPct < itemPct;
    }
    return myPos <= 0;
  }

  return Boolean(item.spoiler && !isFinished);
}
