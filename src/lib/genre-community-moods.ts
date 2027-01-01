export interface GenreMood {
  boardName: string;
  tagline: string;
  gradient: string;
  accent: string;
  glow: string;
  sealColor: string;
}

const DEFAULT_MOOD: GenreMood = {
  boardName: "Reading Room Noticeboard",
  tagline: "Pull up a chair, pin a note, and linger with fellow readers.",
  gradient:
    "linear-gradient(135deg, #24140b 0%, #331c10 48%, #1a0f08 100%)",
  accent: "#e4c580",
  glow: "rgba(235, 188, 102, 0.22)",
  sealColor: "#6e232e",
};

const GENRE_MOODS: Record<string, GenreMood> = {
  fantasy: {
    boardName: "Candlelit Tavern Noticeboard",
    tagline:
      "Warm tallow light, inked maps, and quiet tales shared beside the hearth.",
    gradient:
      "linear-gradient(135deg, #1b120b 0%, #2f1f11 45%, #16241d 100%)",
    accent: "#ecc476",
    glow: "rgba(244, 178, 76, 0.28)",
    sealColor: "#7a252e",
  },
  romance: {
    boardName: "Velvet Letter Parlour",
    tagline:
      "Wax-sealed confessions, slow-burn tropes, and dog-eared chapters.",
    gradient:
      "linear-gradient(135deg, #281219 0%, #3d1b26 52%, #1d0e13 100%)",
    accent: "#ecc5be",
    glow: "rgba(218, 124, 138, 0.24)",
    sealColor: "#8a293a",
  },
  "mystery-thriller": {
    boardName: "Rain-Lit Detective Desk",
    tagline:
      "Red twine, late-night alibis, and theories pinned beneath the desk lamp.",
    gradient:
      "linear-gradient(135deg, #101621 0%, #1d2838 50%, #121218 100%)",
    accent: "#d8c38c",
    glow: "rgba(182, 198, 224, 0.2)",
    sealColor: "#5e252a",
  },
  horror: {
    boardName: "Midnight Cellar Ledger",
    tagline:
      "Dim lanterns, creaking floorboards, and whispers best read with the lights on.",
    gradient:
      "linear-gradient(135deg, #140b10 0%, #28141e 50%, #0d080a 100%)",
    accent: "#d8b09a",
    glow: "rgba(168, 72, 92, 0.24)",
    sealColor: "#5a1a24",
  },
  classics: {
    boardName: "Mahogany Reading Room",
    tagline:
      "Timeless editions, fountain-pen margins, and conversations that outlast centuries.",
    gradient:
      "linear-gradient(135deg, #24190e 0%, #3a2915 50%, #1a1209 100%)",
    accent: "#ebd08e",
    glow: "rgba(224, 184, 102, 0.24)",
    sealColor: "#74262b",
  },
  "science-fiction": {
    boardName: "Stargazer's Observatory Log",
    tagline:
      "Brass telescopes, distant worlds, and theories written between orbits.",
    gradient:
      "linear-gradient(135deg, #0d1d24 0%, #18323c 52%, #0a1419 100%)",
    accent: "#a9d4db",
    glow: "rgba(116, 188, 204, 0.22)",
    sealColor: "#264d5c",
  },
  "historical-fiction": {
    boardName: "Archivist's Walnut Cabinet",
    tagline:
      "Old postmarks, silk ribbons, and lives remembered between the lines.",
    gradient:
      "linear-gradient(135deg, #26160d 0%, #3e2516 52%, #1b1008 100%)",
    accent: "#e6c48a",
    glow: "rgba(218, 168, 96, 0.22)",
    sealColor: "#6e3022",
  },
  "young-adult-contemporary-fiction": {
    boardName: "Golden Summer Veranda",
    tagline:
      "Late-night thoughts, friendships that linger, and growing up one chapter at a time.",
    gradient:
      "linear-gradient(135deg, #162621 0%, #2a3d34 45%, #3d2814 100%)",
    accent: "#f0d48d",
    glow: "rgba(242, 198, 108, 0.26)",
    sealColor: "#6f2e24",
  },
  poetry: {
    boardName: "Inkwell & Candle Table",
    tagline:
      "Favourite stanzas, pressed petals, and lines you had to read twice.",
    gradient:
      "linear-gradient(135deg, #221320 0%, #381e33 52%, #180d16 100%)",
    accent: "#e8cbe0",
    glow: "rgba(210, 148, 196, 0.2)",
    sealColor: "#6b2a52",
  },
  philosophy: {
    boardName: "Courtyard Study Board",
    tagline:
      "Unhurried questions, margin debates, and ideas worth sitting with.",
    gradient:
      "linear-gradient(135deg, #141a26 0%, #222c40 50%, #10141c 100%)",
    accent: "#e0c890",
    glow: "rgba(182, 198, 226, 0.18)",
    sealColor: "#33425c",
  },
  adventure: {
    boardName: "Compass & Atlas Table",
    tagline:
      "Weathered charts, daring crossings, and journeys worth taking twice.",
    gradient:
      "linear-gradient(135deg, #24130b 0%, #442117 50%, #1a1009 100%)",
    accent: "#f0ca86",
    glow: "rgba(226, 152, 82, 0.24)",
    sealColor: "#7e2d1f",
  },
  biography: {
    boardName: "Portrait Gallery Ledger",
    tagline:
      "Remarkable lives, quiet turning points, and stories drawn from memory.",
    gradient:
      "linear-gradient(135deg, #23160f 0%, #3a2417 52%, #170e09 100%)",
    accent: "#e5c896",
    glow: "rgba(212, 168, 108, 0.2)",
    sealColor: "#5e3622",
  },
  "graphic-novels": {
    boardName: "Illustrated Folio Wall",
    tagline:
      "Hand-inked panels, bold palettes, and storytelling told between frames.",
    gradient:
      "linear-gradient(135deg, #1b1e14 0%, #2e321f 52%, #13150e 100%)",
    accent: "#e6cf8f",
    glow: "rgba(192, 196, 114, 0.2)",
    sealColor: "#4f542b",
  },
  "non-fiction": {
    boardName: "Curator's Reference Desk",
    tagline:
      "Deep dives, surprising facts, and books that change how you see the world.",
    gradient:
      "linear-gradient(135deg, #1e1911 0%, #332a1c 52%, #15110b 100%)",
    accent: "#e3ca92",
    glow: "rgba(206, 176, 108, 0.2)",
    sealColor: "#5c4623",
  },
  "self-help": {
    boardName: "Quiet Morning Corner",
    tagline:
      "Gentle resets, honest reflections, and habits worth keeping.",
    gradient:
      "linear-gradient(135deg, #241c0e 0%, #3c3018 52%, #1a140a 100%)",
    accent: "#efd392",
    glow: "rgba(232, 194, 108, 0.24)",
    sealColor: "#6d5220",
  },
};

export function getGenreMood(genreKey: string): GenreMood {
  return GENRE_MOODS[genreKey] || DEFAULT_MOOD;
}

export function getAvatarInitials(name: string): string {
  const cleaned = name
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "R";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
