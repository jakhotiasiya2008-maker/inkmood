import type {
  Book,
  Comment,
  MoodBoard,
  Profile,
  ReadingStatus,
  Report,
} from "./types";
import { BOARD_TEMPLATES, THEME_PRESETS } from "./templates";

export const SAMPLE_BOOKS: Book[] = [
  {
    id: "book-secret-history",
    open_library_key: "OL45883W",
    title: "The Secret History",
    author: "Donna Tartt",
    cover_url: "https://covers.openlibrary.org/b/id/744854-L.jpg",
    total_pages: 559,
    first_publish_year: 1992,
    metadata: {
      genre: "Dark Academia",
      tags: ["literary", "mystery", "autumn"],
      description:
        "Under the influence of their charismatic classics professor, a group of clever, eccentric misfits at an elite New England college discover a way of thinking and living that is a world away from the humdrum existence of their contemporaries.",
    },
  },
  {
    id: "book-legends-lattes",
    open_library_key: "OL21192732W",
    title: "Legends & Lattes",
    author: "Travis Baldree",
    cover_url: "https://covers.openlibrary.org/b/id/13028635-L.jpg",
    total_pages: 304,
    first_publish_year: 2022,
    metadata: {
      genre: "Cozy Fantasy",
      tags: ["cottagecore", "coffee", "found-family"],
      description:
        "After a lifetime of bounties and bloodshed, Viv is hanging up her sword for the last time. The battle-weary orc aims to start fresh, opening the first ever coffee shop in the city of Thune.",
    },
  },
  {
    id: "book-piranesi",
    open_library_key: "OL20007919W",
    title: "Piranesi",
    author: "Susanna Clarke",
    cover_url: "https://covers.openlibrary.org/b/id/10226290-L.jpg",
    total_pages: 272,
    first_publish_year: 2020,
    metadata: {
      genre: "Fantasy",
      tags: ["labyrinth", "atmospheric", "journal"],
      description:
        "Piranesi's house is no ordinary building: its rooms are infinite, its corridors endless, its walls are lined with thousands upon thousands of statues, each one different from all the others.",
    },
  },
  {
    id: "book-pride-prejudice",
    open_library_key: "OL66554W",
    title: "Pride and Prejudice",
    author: "Jane Austen",
    cover_url: "https://covers.openlibrary.org/b/id/14348537-L.jpg",
    total_pages: 432,
    first_publish_year: 1813,
    metadata: {
      genre: "Romance",
      tags: ["classic", "regency", "wit"],
      description:
        "Since its immediate success in 1813, Pride and Prejudice has remained one of the most popular novels in the English language, following the spirited Elizabeth Bennet and the proud Mr. Darcy.",
    },
  },
  {
    id: "book-circe",
    open_library_key: "OL24227060W",
    title: "Circe",
    author: "Madeline Miller",
    cover_url: "https://covers.openlibrary.org/b/id/8739376-L.jpg",
    total_pages: 393,
    first_publish_year: 2018,
    metadata: {
      genre: "Fantasy",
      tags: ["mythology", "literary", "islands"],
      description:
        "In the house of Helios, god of the sun and mightiest of the Titans, a daughter is born. But Circe is a strange child—neither powerful like her father nor viciously alluring like her mother.",
    },
  },
  {
    id: "book-before-coffee",
    open_library_key: "OL20612296W",
    title: "Before the Coffee Gets Cold",
    author: "Toshikazu Kawaguchi",
    cover_url: "https://covers.openlibrary.org/b/id/10138333-L.jpg",
    total_pages: 213,
    first_publish_year: 2015,
    metadata: {
      genre: "Minimal",
      tags: ["cozy", "tokyo", "reflection"],
      description:
        "In a small back alley in Tokyo, there is a café which has been serving carefully brewed coffee for more than one hundred years, offering its customers a chance to travel back in time.",
    },
  },
];

export const SAMPLE_PROFILES: Profile[] = [
  {
    id: "user-mira",
    username: "mira_reads",
    display_name: "Mira Solis",
    avatar_url: null,
    bio: "Annotating paperbacks with brass tabs, Earl Grey beside the lamp, always halfway through a labyrinth.",
    current_book_id: "book-secret-history",
    theme_config: THEME_PRESETS[0].config,
    is_admin: true,
    created_at: "2026-09-12T10:00:00Z",
  },
  {
    id: "user-julian",
    username: "julian_ink",
    display_name: "Julian Vance",
    avatar_url: null,
    bio: "Late-night classics, rainy campus walks, and dark roast espresso. Collecting marginalia.",
    current_book_id: "book-piranesi",
    theme_config: THEME_PRESETS[1].config,
    is_admin: false,
    created_at: "2026-09-15T14:20:00Z",
  },
  {
    id: "user-clara",
    username: "clara_pages",
    display_name: "Clara Moss",
    avatar_url: null,
    bio: "Cozy fantasy devotee, pressed-flower bookmarker, baking cardamom buns on Sundays.",
    current_book_id: "book-legends-lattes",
    theme_config: THEME_PRESETS[2].config,
    is_admin: false,
    created_at: "2026-10-01T09:15:00Z",
  },
  {
    id: "user-elena",
    username: "elena_letters",
    display_name: "Elena Hart",
    avatar_url: null,
    bio: "Yearning in the margins. Regency romance, epistolary novels, and quiet Tokyo cafés.",
    current_book_id: "book-pride-prejudice",
    theme_config: THEME_PRESETS[4].config,
    is_admin: false,
    created_at: "2026-10-18T17:45:00Z",
  },
];

export const SAMPLE_READING_STATUS: ReadingStatus[] = [
  {
    id: "rs-1",
    user_id: "user-mira",
    book_id: "book-secret-history",
    current_page: 196,
    total_pages: 559,
    progress_pct: 35,
    status: "reading",
    updated_at: "2026-12-22T18:00:00Z",
  },
  {
    id: "rs-2",
    user_id: "user-mira",
    book_id: "book-piranesi",
    current_page: 82,
    total_pages: 272,
    progress_pct: 30,
    status: "reading",
    updated_at: "2026-12-20T12:00:00Z",
  },
  {
    id: "rs-3",
    user_id: "user-mira",
    book_id: "book-before-coffee",
    current_page: 213,
    total_pages: 213,
    progress_pct: 100,
    status: "finished",
    updated_at: "2026-12-10T21:00:00Z",
  },
  {
    id: "rs-4",
    user_id: "user-julian",
    book_id: "book-piranesi",
    current_page: 245,
    total_pages: 272,
    progress_pct: 90,
    status: "reading",
    updated_at: "2026-12-22T22:00:00Z",
  },
  {
    id: "rs-5",
    user_id: "user-clara",
    book_id: "book-legends-lattes",
    current_page: 182,
    total_pages: 304,
    progress_pct: 60,
    status: "reading",
    updated_at: "2026-12-23T08:00:00Z",
  },
  {
    id: "rs-6",
    user_id: "user-elena",
    book_id: "book-pride-prejudice",
    current_page: 302,
    total_pages: 432,
    progress_pct: 70,
    status: "reading",
    updated_at: "2026-12-21T20:00:00Z",
  },
];

const da = BOARD_TEMPLATES.find((t) => t.id === "dark-academia")!;
const cc = BOARD_TEMPLATES.find((t) => t.id === "cottagecore")!;
const fa = BOARD_TEMPLATES.find((t) => t.id === "fantasy")!;
const ro = BOARD_TEMPLATES.find((t) => t.id === "romance")!;
const mi = BOARD_TEMPLATES.find((t) => t.id === "minimal")!;

export const SAMPLE_BOARDS: MoodBoard[] = [
  {
    id: "board-1",
    author_id: "user-julian",
    book_id: "book-secret-history",
    title: "Autumn Term in Vermont",
    caption:
      "The wool coats, the cold stone steps, the feeling that everyone in the seminar room knows something you don't.",
    template_id: "dark-academia",
    canvas_json: da.canvas,
    palette: da.palette,
    preview_url: null,
    spoiler_progress_pct: 0,
    spoiler_page: 0,
    rights_confirmed: true,
    status: "published",
    published_at: "2026-12-23T09:30:00Z",
    created_at: "2026-12-23T09:00:00Z",
    updated_at: "2026-12-23T09:30:00Z",
  },
  {
    id: "board-2",
    author_id: "user-clara",
    book_id: "book-legends-lattes",
    title: "First Morning at the Café",
    caption:
      "I can practically smell the cinnamon rolls and espresso steam rising from the page. Instant comfort read.",
    template_id: "cottagecore",
    canvas_json: {
      ...cc.canvas,
      elements: cc.canvas.elements.map((el) =>
        el.id === "cc-1"
          ? { ...el, content: "Thune Coffeehouse" }
          : el.id === "cc-2"
          ? {
              ...el,
              content:
                "Warm pastry, dark roast, and the quiet hum of people finding where they belong.",
              author: "Ch. 3 vibe",
            }
          : el
      ),
    },
    palette: cc.palette,
    preview_url: null,
    spoiler_progress_pct: 15,
    spoiler_page: 46,
    rights_confirmed: true,
    status: "published",
    published_at: "2026-12-22T16:15:00Z",
    created_at: "2026-12-22T15:50:00Z",
    updated_at: "2026-12-22T16:15:00Z",
  },
  {
    id: "board-3",
    author_id: "user-julian",
    book_id: "book-piranesi",
    title: "The Sixteenth Vestibule",
    caption:
      "Made this after the big journal discovery—blurring it so nobody gets spoiled before reaching page 200!",
    template_id: "fantasy",
    canvas_json: {
      ...fa.canvas,
      elements: fa.canvas.elements.map((el) =>
        el.id === "fa-2"
          ? { ...el, content: "When the Tides\nReveal the Truth" }
          : el.id === "fa-3"
          ? {
              ...el,
              content:
                "The torn pages in the index weren't missing by accident—the House remembers every footprint.",
              author: "Late-book theory",
            }
          : el
      ),
    },
    palette: fa.palette,
    preview_url: null,
    spoiler_progress_pct: 75,
    spoiler_page: 204,
    rights_confirmed: true,
    status: "published",
    published_at: "2026-12-22T11:00:00Z",
    created_at: "2026-12-22T10:20:00Z",
    updated_at: "2026-12-22T11:00:00Z",
  },
  {
    id: "board-4",
    author_id: "user-elena",
    book_id: "book-pride-prejudice",
    title: "Rainy Letter at Pemberley",
    caption:
      "My favorite chapter to re-read every winter. Mulberry wax seals and breathless apologies.",
    template_id: "romance",
    canvas_json: ro.canvas,
    palette: ro.palette,
    preview_url: null,
    spoiler_progress_pct: 40,
    spoiler_page: 172,
    rights_confirmed: true,
    status: "published",
    published_at: "2026-12-21T20:45:00Z",
    created_at: "2026-12-21T20:10:00Z",
    updated_at: "2026-12-21T20:45:00Z",
  },
  {
    id: "board-5",
    author_id: "user-mira",
    book_id: "book-before-coffee",
    title: "Five Minutes Before Cold",
    caption:
      "Minimal palette inspired by the quiet ticking clock inside Funiculi Funicula.",
    template_id: "minimal",
    canvas_json: mi.canvas,
    palette: mi.palette,
    preview_url: null,
    spoiler_progress_pct: 0,
    spoiler_page: 0,
    rights_confirmed: true,
    status: "published",
    published_at: "2026-12-21T13:10:00Z",
    created_at: "2026-12-21T12:40:00Z",
    updated_at: "2026-12-21T13:10:00Z",
  },
  {
    id: "board-6",
    author_id: "user-mira",
    book_id: "book-secret-history",
    title: "After the Bacchanal (Spoilers!)",
    caption:
      "Wait until you hit the halfway mark before peeking—the tone shift completely wrecked me.",
    template_id: "dark-academia",
    canvas_json: {
      ...da.canvas,
      background: "#1B1618",
      elements: da.canvas.elements.map((el) =>
        el.id === "da-4"
          ? { ...el, content: "The Woods\nAfter Midnight" }
          : el.id === "da-5"
          ? {
              ...el,
              content:
                "Once they crossed that line in the woods, the entire book stops being a daydream.",
              author: "Ch. 5 reflection",
            }
          : el
      ),
    },
    palette: ["#1B1618", "#8B2635", "#C69C6D", "#5C3D2E", "#EFE6D8"],
    preview_url: null,
    spoiler_progress_pct: 60,
    spoiler_page: 335,
    rights_confirmed: true,
    status: "published",
    published_at: "2026-12-20T19:00:00Z",
    created_at: "2026-12-20T18:30:00Z",
    updated_at: "2026-12-20T19:00:00Z",
  },
  {
    id: "board-7",
    author_id: "user-clara",
    book_id: "book-circe",
    title: "Herbs of Aiaia",
    caption:
      "Sea salt, bronze mortars, and wild rosemary growing along the cliffs.",
    template_id: "cottagecore",
    canvas_json: {
      ...cc.canvas,
      background: "#ECE8DC",
      elements: cc.canvas.elements.map((el) =>
        el.id === "cc-1"
          ? { ...el, content: "Island of Aiaia" }
          : el.id === "cc-2"
          ? {
              ...el,
              content:
                "Witchcraft is nothing but hard work, patience, and refusing to be made small.",
              author: "Circe study",
            }
          : el
      ),
    },
    palette: ["#ECE8DC", "#6C7D57", "#C89B6E", "#A66E56", "#2E3529"],
    preview_url: null,
    spoiler_progress_pct: 0,
    spoiler_page: 0,
    rights_confirmed: true,
    status: "published",
    published_at: "2026-12-19T15:20:00Z",
    created_at: "2026-12-19T14:55:00Z",
    updated_at: "2026-12-19T15:20:00Z",
  },
  {
    id: "board-8",
    author_id: "user-mira",
    book_id: "book-piranesi",
    title: "Draft: Statues of the South Halls",
    caption: "Still rearranging quotes and picking a swatch for the albatross.",
    template_id: "fantasy",
    canvas_json: fa.canvas,
    palette: fa.palette,
    preview_url: null,
    spoiler_progress_pct: 20,
    spoiler_page: 54,
    rights_confirmed: true,
    status: "draft",
    published_at: null,
    created_at: "2026-12-23T11:00:00Z",
    updated_at: "2026-12-23T11:15:00Z",
  },
];

export const SAMPLE_COMMENTS: Comment[] = [
  {
    id: "c-1",
    author_id: "user-clara",
    board_id: "board-1",
    book_id: "book-secret-history",
    body: "The oxblood and brass palette is spot-on! Immediately want to grab a cardigan and re-read chapter one.",
    spoiler_progress_pct: 0,
    spoiler_page: 0,
    created_at: "2026-12-23T10:05:00Z",
  },
  {
    id: "c-2",
    author_id: "user-elena",
    board_id: "board-1",
    book_id: "book-secret-history",
    body: "Your font choice makes it feel straight out of an old Hampden syllabus.",
    spoiler_progress_pct: 0,
    spoiler_page: 0,
    created_at: "2026-12-23T10:30:00Z",
  },
  {
    id: "c-3",
    author_id: "user-mira",
    board_id: "board-2",
    book_id: "book-legends-lattes",
    body: "Adding this straight to my weekend TBR stack with a pot of chai.",
    spoiler_progress_pct: 0,
    spoiler_page: 0,
    created_at: "2026-12-22T18:10:00Z",
  },
  {
    id: "c-4",
    author_id: "user-julian",
    board_id: null,
    book_id: "book-secret-history",
    body: "Does anyone else notice how the weather mirrors Richard's denial across the entire first half?",
    spoiler_progress_pct: 25,
    spoiler_page: 140,
    created_at: "2026-12-21T09:15:00Z",
  },
  {
    id: "c-5",
    author_id: "user-elena",
    board_id: null,
    book_id: "book-secret-history",
    body: "Wait until you reach the funeral scene in Part Two—the tonal whiplash is unforgettable and every tiny detail suddenly clicks.",
    spoiler_progress_pct: 70,
    spoiler_page: 391,
    created_at: "2026-12-22T14:40:00Z",
  },
  {
    id: "c-6",
    author_id: "user-julian",
    board_id: null,
    book_id: "book-piranesi",
    body: "The way Piranesi names every statue with reverence broke my heart once I understood how long he had been in the House.",
    spoiler_progress_pct: 80,
    spoiler_page: 218,
    created_at: "2026-12-22T22:10:00Z",
  },
  {
    id: "c-7",
    author_id: "user-clara",
    board_id: null,
    book_id: "book-piranesi",
    body: "No spoilers! I just love the imagery of the tides climbing the marble stairs during the opening pages.",
    spoiler_progress_pct: 0,
    spoiler_page: 0,
    created_at: "2026-12-20T12:45:00Z",
  },
];

export const SAMPLE_LIKES: Array<{ user_id: string; board_id: string }> = [
  { user_id: "user-mira", board_id: "board-1" },
  { user_id: "user-clara", board_id: "board-1" },
  { user_id: "user-elena", board_id: "board-1" },
  { user_id: "user-mira", board_id: "board-2" },
  { user_id: "user-elena", board_id: "board-2" },
  { user_id: "user-clara", board_id: "board-4" },
  { user_id: "user-julian", board_id: "board-5" },
  { user_id: "user-elena", board_id: "board-5" },
  { user_id: "user-mira", board_id: "board-7" },
];

export const SAMPLE_SAVES: Array<{ user_id: string; board_id: string }> = [
  { user_id: "user-mira", board_id: "board-1" },
  { user_id: "user-mira", board_id: "board-4" },
];

export const SAMPLE_FOLLOWS: Array<{ follower_id: string; following_id: string }> = [
  { follower_id: "user-mira", following_id: "user-julian" },
  { follower_id: "user-mira", following_id: "user-clara" },
  { follower_id: "user-julian", following_id: "user-mira" },
  { follower_id: "user-clara", following_id: "user-mira" },
  { follower_id: "user-elena", following_id: "user-mira" },
];

export const SAMPLE_REPORTS: Report[] = [
  {
    id: "rep-1",
    reporter_id: "user-clara",
    target_type: "board",
    target_id: "board-6",
    reason: "Unmarked spoiler",
    details: "I felt this caption hinted a bit strongly at Part Two before the blur threshold.",
    status: "open",
    reviewed_by: null,
    created_at: "2026-12-23T08:15:00Z",
  },
  {
    id: "rep-2",
    reporter_id: "user-elena",
    target_type: "comment",
    target_id: "c-5",
    reason: "Needs spoiler tag check",
    details: "Double-checking whether 70% is high enough for the funeral reference.",
    status: "reviewed",
    reviewed_by: "user-mira",
    created_at: "2026-12-22T15:30:00Z",
  },
];

import type { JournalEntry, MemoryPage } from "./types";

export const SAMPLE_JOURNAL_ENTRIES: JournalEntry[] = [
  {
    id: "je-1",
    user_id: "user-mira",
    book_id: "book-piranesi",
    shelf: "read",
    date_started: "2026-10-04",
    date_finished: "2026-10-18",
    rating: 5,
    sentiment: "loved",
    spine_color: "#4A3347",
    updated_at: "2026-10-18T20:00:00Z",
  },
  {
    id: "je-2",
    user_id: "user-mira",
    book_id: "book-secret-history",
    shelf: "reading",
    date_started: "2026-12-02",
    date_finished: null,
    rating: 5,
    sentiment: "loved",
    spine_color: "#3A2622",
    updated_at: "2026-12-22T18:00:00Z",
  },
  {
    id: "je-3",
    user_id: "user-mira",
    book_id: "book-legends-lattes",
    shelf: "read",
    date_started: "2026-08-12",
    date_finished: "2026-08-21",
    rating: 4,
    sentiment: "liked",
    spine_color: "#687A60",
    updated_at: "2026-08-21T19:00:00Z",
  },
  {
    id: "je-4",
    user_id: "user-mira",
    book_id: "book-circe",
    shelf: "read",
    date_started: "2026-07-01",
    date_finished: "2026-07-19",
    rating: 5,
    sentiment: "loved",
    spine_color: "#A85844",
    updated_at: "2026-07-19T21:00:00Z",
  },
  {
    id: "je-5",
    user_id: "user-mira",
    book_id: "book-pride-prejudice",
    shelf: "read",
    date_started: "2026-06-03",
    date_finished: "2026-06-17",
    rating: 5,
    sentiment: "loved",
    spine_color: "#5C3D4E",
    updated_at: "2026-06-17T22:00:00Z",
  },
  {
    id: "je-6",
    user_id: "user-mira",
    book_id: "book-before-coffee",
    shelf: "read",
    date_started: "2026-05-10",
    date_finished: "2026-05-14",
    rating: 4,
    sentiment: "liked",
    spine_color: "#8C6A4A",
    updated_at: "2026-05-14T20:00:00Z",
  },
];

export const SAMPLE_MEMORY_PAGES: MemoryPage[] = [
  {
    id: "mp-piranesi",
    user_id: "user-mira",
    book_id: "book-piranesi",
    is_private: true,
    feelings: ["Wonder", "Quiet melancholy", "Rainy dusk"],
    favorite_characters: ["Piranesi", "The Albatross", "Raphael"],
    items: [
      {
        id: "mi-p1",
        type: "quote",
        content: "The Beauty of the House is immeasurable; its Kindness infinite.",
        page_ref: "p. 32",
        mood: "Wonder",
        is_shared: false,
        card_theme: "plum",
        created_at: "2026-10-10T20:00:00Z",
      },
      {
        id: "mi-p2",
        type: "note",
        content: "Finished the final journal entries beside the window while rain tapped the glass. Felt like leaving a quiet museum after closing.",
        mood: "Rainy dusk",
        is_shared: false,
        card_theme: "parchment",
        created_at: "2026-10-18T21:15:00Z",
      },
      {
        id: "mi-p3",
        type: "sticker",
        content: "🌙",
        label: "Rising tides",
        is_shared: false,
        created_at: "2026-10-18T21:18:00Z",
      },
    ],
    updated_at: "2026-10-18T21:20:00Z",
  },
  {
    id: "mp-secret-history",
    user_id: "user-mira",
    book_id: "book-secret-history",
    is_private: true,
    feelings: ["Autumn", "Unsettling beauty", "Obsessive"],
    favorite_characters: ["Henry", "Camilla", "Francis"],
    items: [
      {
        id: "mi-s1",
        type: "quote",
        content: "Beauty is terror. Whatever we call beautiful, we quiver before it.",
        page_ref: "p. 42",
        mood: "Autumn",
        is_shared: false,
        card_theme: "espresso",
        created_at: "2026-12-08T22:00:00Z",
      },
    ],
    updated_at: "2026-12-08T22:00:00Z",
  },
  {
    id: "mp-legends",
    user_id: "user-mira",
    book_id: "book-legends-lattes",
    is_private: false,
    feelings: ["Cozy", "Found family"],
    favorite_characters: ["Viv", "Tandem", "Thimble"],
    items: [
      {
        id: "mi-l1",
        type: "note",
        content: "Warm pastry, dark roast, and the quiet comfort of starting over somewhere kind.",
        mood: "Cozy",
        is_shared: true,
        card_theme: "sage",
        created_at: "2026-08-20T18:30:00Z",
      },
    ],
    updated_at: "2026-08-20T18:30:00Z",
  },
  {
    id: "mp-pride",
    user_id: "user-mira",
    book_id: "book-pride-prejudice",
    is_private: true,
    feelings: ["Longing", "Witty", "Cozy"],
    favorite_characters: ["Elizabeth Bennet", "Mr. Darcy"],
    items: [
      {
        id: "mi-pr1",
        type: "quote",
        content: "You have bewitched me, body and soul, and I love, I love, I love you.",
        page_ref: "Ch. 58",
        mood: "Longing",
        is_shared: false,
        card_theme: "terracotta",
        created_at: "2026-06-15T20:00:00Z",
      },
    ],
    updated_at: "2026-06-15T20:00:00Z",
  },
];
