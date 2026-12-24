export interface BookWorldTheme {
  id: string;
  name: string;
  vibe: string;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  line: string;
  headingFont: "fraunces" | "cormorant" | "playfair" | "lora";
  paper: "ivory" | "dots" | "grain" | "grid";
  coverStyle: "classic" | "linen" | "midnight";
  decoration: "none" | "flourish" | "botanical" | "stars";
  ambient: "off" | "rain" | "fireplace";
}

export const BOOK_THEMES: BookWorldTheme[] = [
  {
    id: "ivory",
    name: "Ivory Study",
    vibe: "Morning window light & burgundy ribbon",
    bg: "#FAF7F1",
    surface: "#F1EAE0",
    text: "#241D18",
    muted: "#6A5F55",
    accent: "#6B2D38",
    line: "rgba(36, 29, 24, 0.14)",
    headingFont: "fraunces",
    paper: "ivory",
    coverStyle: "classic",
    decoration: "flourish",
    ambient: "off",
  },
  {
    id: "walnut",
    name: "Walnut Evening",
    vibe: "Warm walnut & brass reading lamp",
    bg: "#261C15",
    surface: "#33261D",
    text: "#F2E9DD",
    muted: "#BFA993",
    accent: "#C6955E",
    line: "rgba(242, 233, 221, 0.15)",
    headingFont: "cormorant",
    paper: "grain",
    coverStyle: "midnight",
    decoration: "flourish",
    ambient: "off",
  },
  {
    id: "sage",
    name: "Sage Conservatory",
    vibe: "Botanical vellum & soft garden sage",
    bg: "#EEF1EA",
    surface: "#E1E6DA",
    text: "#263024",
    muted: "#5A6756",
    accent: "#5D7353",
    line: "rgba(38, 48, 36, 0.14)",
    headingFont: "lora",
    paper: "dots",
    coverStyle: "linen",
    decoration: "botanical",
    ambient: "off",
  },
  {
    id: "burgundy",
    name: "Burgundy Library",
    vibe: "Velvet dusk & rose-gold margins",
    bg: "#341B22",
    surface: "#44242D",
    text: "#F7ECEE",
    muted: "#CCAAB2",
    accent: "#C98994",
    line: "rgba(247, 236, 238, 0.16)",
    headingFont: "playfair",
    paper: "grain",
    coverStyle: "midnight",
    decoration: "flourish",
    ambient: "off",
  },
  {
    id: "starlit",
    name: "Starlit Parchment",
    vibe: "Deep slate sky & gilded brass",
    bg: "#171D29",
    surface: "#212A3A",
    text: "#EDE8DF",
    muted: "#A8B0BC",
    accent: "#C9A96E",
    line: "rgba(237, 232, 223, 0.15)",
    headingFont: "playfair",
    paper: "grid",
    coverStyle: "midnight",
    decoration: "stars",
    ambient: "off",
  },
  {
    id: "linen",
    name: "Quiet Linen",
    vibe: "Minimal soft stone & warm umber",
    bg: "#F3EFE8",
    surface: "#E8E1D6",
    text: "#2A2521",
    muted: "#6E655D",
    accent: "#7D6A57",
    line: "rgba(42, 37, 33, 0.14)",
    headingFont: "fraunces",
    paper: "ivory",
    coverStyle: "linen",
    decoration: "none",
    ambient: "off",
  },
];

export const DEFAULT_BOOK_THEME = BOOK_THEMES[0];

const BOOK_THEME_STORAGE_PREFIX = "inkmood_book_theme_v1_";

export function loadBookTheme(bookKey: string): BookWorldTheme {
  if (typeof window === "undefined") return DEFAULT_BOOK_THEME;
  try {
    const raw = localStorage.getItem(BOOK_THEME_STORAGE_PREFIX + bookKey);
    if (!raw) return DEFAULT_BOOK_THEME;
    return { ...DEFAULT_BOOK_THEME, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_BOOK_THEME;
  }
}

export function saveBookTheme(bookKey: string, theme: BookWorldTheme) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      BOOK_THEME_STORAGE_PREFIX + bookKey,
      JSON.stringify(theme)
    );
  } catch {
    // Ignore storage errors
  }
}

export function resetBookTheme(bookKey: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(BOOK_THEME_STORAGE_PREFIX + bookKey);
  } catch {
    // Ignore
  }
}
