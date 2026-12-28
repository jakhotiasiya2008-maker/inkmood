export interface FeaturedListing {
  id: string;
  title: string;
  author: string;
  genre?: string;
  coverUrl?: string;
  note?: string;
  startDate: string; // YYYY-MM-DD
  approved: boolean;
  isDemo?: boolean;
  createdAt: string;
}

export interface FeaturedStoreData {
  listings: FeaturedListing[];
}

export const FEATURED_STORE_KEY = "shelf_mate_featured_demo_v1";
export const FEATURED_DURATION_DAYS = 30;

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getTodayIso(): string {
  return toIsoDate(new Date());
}

export function getFeaturedExpiryDate(startDate: string): string {
  const parsed = new Date(`${startDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return startDate;
  parsed.setDate(parsed.getDate() + FEATURED_DURATION_DAYS);
  return toIsoDate(parsed);
}

/** Returns true only when approved and within [startDate, startDate + 30 days). */
export function isFeaturedActive(
  listing: FeaturedListing,
  now: Date = new Date()
): boolean {
  if (!listing.approved) return false;
  const start = new Date(`${listing.startDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) return false;
  const end = new Date(start);
  end.setDate(end.getDate() + FEATURED_DURATION_DAYS);
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  return todayStart >= start && todayStart < end;
}

export function isFeaturedExpired(
  listing: FeaturedListing,
  now: Date = new Date()
): boolean {
  const start = new Date(`${listing.startDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) return false;
  const end = new Date(start);
  end.setDate(end.getDate() + FEATURED_DURATION_DAYS);
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  return todayStart >= end;
}

function getDefaultFeatured(): FeaturedStoreData {
  return {
    listings: [
      {
        id: "demo-featured-1",
        title: "The Lantern Keeper's Ledger",
        author: "Clara Bennett",
        genre: "Mystery & Thriller",
        note: "Demo featured listing — automatically expires 30 days after its start date.",
        startDate: getTodayIso(),
        approved: true,
        isDemo: true,
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

export function loadFeaturedStore(): FeaturedStoreData {
  if (typeof window === "undefined") {
    return { listings: [] };
  }
  try {
    const raw = window.localStorage.getItem(FEATURED_STORE_KEY);
    if (!raw) {
      return getDefaultFeatured();
    }
    const parsed = JSON.parse(raw) as FeaturedStoreData;
    if (!parsed || !Array.isArray(parsed.listings)) {
      return getDefaultFeatured();
    }
    return parsed;
  } catch {
    return getDefaultFeatured();
  }
}

export function saveFeaturedStore(data: FeaturedStoreData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FEATURED_STORE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
}
