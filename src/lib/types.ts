export type GlobalMode = "cream" | "ink";

export type TemplateId =
  | "dark-academia"
  | "cottagecore"
  | "fantasy"
  | "romance"
  | "minimal"
  | "blank";

export type HeadingFont =
  | "Fraunces"
  | "Cormorant Garamond"
  | "Playfair Display"
  | "Lora";

export type BodyFont = "Plus Jakarta Sans" | "Inter" | "Source Sans 3";

export interface ProfileThemeConfig {
  mode: "preset" | "board_palette";
  presetId: string;
  bg: string;
  surface: string;
  text: string;
  accent: string;
  headingFont: HeadingFont;
  bodyFont: BodyFont;
  sourceBoardId?: string;
}

export interface Book {
  id: string;
  open_library_key: string;
  title: string;
  author: string;
  cover_url: string | null;
  total_pages: number | null;
  first_publish_year: number | null;
  metadata: {
    genre?: string;
    tags?: string[];
    description?: string;
    isbn?: string;
    format?: string;
    author_slug?: string;
    buy_url?: string;
    website_url?: string;
    goodreads_url?: string;
    amazon_url?: string;
    namya_setu_url?: string;
  };
}

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string;
  current_book_id: string | null;
  theme_config: ProfileThemeConfig;
  is_admin: boolean;
  created_at: string;
}

export interface ReadingStatus {
  id: string;
  user_id: string;
  book_id: string;
  current_page: number;
  total_pages: number | null;
  progress_pct: number;
  status: "reading" | "finished" | "want_to_read";
  updated_at: string;
}

export type Sentiment = "loved" | "liked" | "not_for_me";

export interface JournalEntry {
  id: string;
  user_id: string;
  book_id: string;
  shelf: "read" | "reading" | "want_to_read";
  date_started: string | null;
  date_finished: string | null;
  rating: number | null; // 1..5
  sentiment: Sentiment | null;
  spine_color: string;
  updated_at: string;
}

export type MemoryItemType = "quote" | "note" | "photo" | "sticker";

export interface MemoryItem {
  id: string;
  type: MemoryItemType;
  content: string; // quote text, note text, dataURL photo, or sticker emoji
  page_ref?: string;
  label?: string;
  mood?: string;
  is_shared: boolean;
  card_theme?: "plum" | "sage" | "parchment" | "espresso" | "terracotta";
  created_at: string;
}

export interface MemoryPage {
  id: string;
  user_id: string;
  book_id: string;
  is_private: boolean; // private by default
  feelings: string[];
  favorite_characters: string[];
  items: MemoryItem[];
  updated_at: string;
}

export type CanvasElementType = "image" | "text" | "quote" | "sticker" | "swatch";

export interface CanvasElement {
  id: string;
  type: CanvasElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  src?: string;
  content?: string;
  author?: string;
  color?: string;
  bgColor?: string;
  fontSize?: number;
  fontFamily?: "serif" | "sans" | "mono";
  align?: "left" | "center" | "right";
  label?: string;
  borderRadius?: number;
  opacity?: number;
}

export interface CanvasData {
  background: string;
  backgroundPattern?: "none" | "paper" | "dots" | "grid";
  width: number;
  height: number;
  elements: CanvasElement[];
}

export interface MoodBoard {
  id: string;
  author_id: string;
  book_id: string | null;
  title: string;
  caption: string;
  template_id: TemplateId;
  canvas_json: CanvasData;
  palette: string[];
  preview_url: string | null;
  spoiler_progress_pct: number;
  spoiler_page: number | null;
  rights_confirmed: boolean;
  status: "draft" | "published";
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Comment {
  id: string;
  author_id: string;
  board_id: string | null;
  book_id: string | null;
  body: string;
  spoiler_progress_pct: number;
  spoiler_page: number | null;
  created_at: string;
}

export interface Report {
  id: string;
  reporter_id: string;
  target_type: "board" | "comment" | "user";
  target_id: string;
  reason: string;
  details: string;
  status: "open" | "reviewed" | "resolved" | "dismissed";
  reviewed_by: string | null;
  created_at: string;
}

export interface EnrichedBoard extends MoodBoard {
  author: Profile;
  book: Book | null;
  likeCount: number;
  commentCount: number;
  isLiked: boolean;
  isSaved: boolean;
  isFollowingAuthor: boolean;
}
