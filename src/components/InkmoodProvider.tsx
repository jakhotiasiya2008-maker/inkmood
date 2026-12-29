"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  Book,
  Comment,
  EnrichedBoard,
  GlobalMode,
  JournalEntry,
  MemoryItem,
  MemoryPage,
  MoodBoard,
  Profile,
  ProfileThemeConfig,
  ReadingStatus,
  Report,
} from "@/lib/types";
import {
  SAMPLE_BOARDS,
  SAMPLE_BOOKS,
  SAMPLE_COMMENTS,
  SAMPLE_FOLLOWS,
  SAMPLE_JOURNAL_ENTRIES,
  SAMPLE_LIKES,
  SAMPLE_MEMORY_PAGES,
  SAMPLE_PROFILES,
  SAMPLE_READING_STATUS,
  SAMPLE_REPORTS,
  SAMPLE_SAVES,
} from "@/lib/sample-data";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import { THEME_PRESETS } from "@/lib/templates";

const STORAGE_KEY = "inkmood_v2_journal_state";

interface PersistedState {
  books: Book[];
  profiles: Profile[];
  readingStatuses: ReadingStatus[];
  journalEntries: JournalEntry[];
  memoryPages: MemoryPage[];
  boards: MoodBoard[];
  comments: Comment[];
  likes: Array<{ user_id: string; board_id: string }>;
  saves: Array<{ user_id: string; board_id: string }>;
  follows: Array<{ follower_id: string; following_id: string }>;
  blocks: Array<{ blocker_id: string; blocked_id: string }>;
  reports: Report[];
  currentUserId: string | null;
  globalMode: GlobalMode;
}

const DEFAULT_STATE: PersistedState = {
  books: SAMPLE_BOOKS,
  profiles: SAMPLE_PROFILES,
  readingStatuses: SAMPLE_READING_STATUS,
  journalEntries: SAMPLE_JOURNAL_ENTRIES,
  memoryPages: SAMPLE_MEMORY_PAGES,
  boards: SAMPLE_BOARDS,
  comments: SAMPLE_COMMENTS,
  likes: SAMPLE_LIKES,
  saves: SAMPLE_SAVES,
  follows: SAMPLE_FOLLOWS,
  blocks: [],
  reports: SAMPLE_REPORTS,
  currentUserId: "user-mira",
  globalMode: "cream",
};

interface InkmoodContextValue {
  ready: boolean;
  isLiveSupabase: boolean;
  globalMode: GlobalMode;
  toggleGlobalMode: () => void;
  setGlobalMode: (mode: GlobalMode) => void;

  // Data
  books: Book[];
  profiles: Profile[];
  readingStatuses: ReadingStatus[];
  journalEntries: JournalEntry[];
  memoryPages: MemoryPage[];
  boards: MoodBoard[];
  enrichedBoards: EnrichedBoard[];
  comments: Comment[];
  likes: Array<{ user_id: string; board_id: string }>;
  saves: Array<{ user_id: string; board_id: string }>;
  follows: Array<{ follower_id: string; following_id: string }>;
  blocks: Array<{ blocker_id: string; blocked_id: string }>;
  reports: Report[];
  currentUser: Profile | null;
  toast: string | null;
  showToast: (msg: string) => void;

  // Auth
  signInEmail: (email: string, password: string) => Promise<{ error?: string }>;
  signUpEmail: (
    email: string,
    password: string,
    displayName: string,
    username: string
  ) => Promise<{ error?: string }>;
  signInGoogle: () => Promise<{ error?: string }>;
  signOut: () => Promise<void>;

  // Profile & Theme
  updateProfile: (
    patch: Partial<Pick<Profile, "display_name" | "username" | "bio" | "avatar_url">>
  ) => void;
  updateTheme: (theme: ProfileThemeConfig) => void;

  // Books & Reading Progress
  cacheBook: (book: Book) => Book;
  setCurrentRead: (book: Book) => void;
  updateReadingProgress: (
    bookId: string,
    opts: { currentPage?: number; progressPct?: number; status?: ReadingStatus["status"] }
  ) => void;
  getReadingStatus: (userId: string, bookId: string) => ReadingStatus | undefined;

  // Reading Journal & Memory Pages
  upsertJournalEntry: (
    book: Book,
    patch: Partial<
      Pick<
        JournalEntry,
        "shelf" | "date_started" | "date_finished" | "rating" | "sentiment" | "spine_color"
      >
    >
  ) => void;
  importGoodreadsRows: (
    rows: Array<{
      book: Book;
      entry: Omit<JournalEntry, "id" | "user_id" | "updated_at">;
    }>
  ) => number;
  getJournalEntry: (bookId: string) => JournalEntry | undefined;
  getMemoryPage: (bookId: string) => MemoryPage | undefined;
  updateMemoryPage: (
    bookId: string,
    patch: Partial<Pick<MemoryPage, "is_private" | "feelings" | "favorite_characters">>
  ) => void;
  addMemoryItem: (
    bookId: string,
    item: Omit<MemoryItem, "id" | "created_at">
  ) => void;
  toggleMemoryItemShare: (bookId: string, itemId: string) => void;
  deleteMemoryItem: (bookId: string, itemId: string) => void;

  // Boards
  saveBoard: (
    board: Omit<MoodBoard, "id" | "author_id" | "created_at" | "updated_at"> & {
      id?: string;
    }
  ) => MoodBoard;
  deleteBoard: (boardId: string) => void;
  toggleLike: (boardId: string) => void;
  toggleSave: (boardId: string) => void;

  // Comments & Discussions
  addComment: (input: {
    boardId: string | null;
    bookId: string | null;
    body: string;
    spoilerProgressPct: number;
    spoilerPage?: number | null;
  }) => void;
  deleteComment: (commentId: string) => void;

  // Social & Safety
  toggleFollow: (targetUserId: string) => void;
  isFollowing: (targetUserId: string) => boolean;
  toggleBlock: (targetUserId: string) => void;
  isBlocked: (targetUserId: string) => boolean;
  submitReport: (input: {
    targetType: Report["target_type"];
    targetId: string;
    reason: string;
    details?: string;
  }) => void;
  updateReportStatus: (reportId: string, status: Report["status"]) => void;
  deleteReportedContent: (report: Report) => void;
}

const InkmoodContext = createContext<InkmoodContextValue | null>(null);

export function InkmoodProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const isLiveSupabase = isSupabaseConfigured();

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  // Load persisted state from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        setState((prev) => ({
          ...prev,
          ...parsed,
          books: parsed.books?.length ? parsed.books : prev.books,
          profiles: parsed.profiles?.length ? parsed.profiles : prev.profiles,
        }));
      }
    } catch {
      // Ignore corrupt storage
    }
    setReady(true);
  }, []);

  // Save state to localStorage & apply global mode attribute
  useEffect(() => {
    if (!ready) return;
    document.documentElement.setAttribute("data-mode", state.globalMode);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues (e.g. huge base64 uploads)
    }
  }, [state, ready]);

  // Listen to live Supabase auth if configured
  useEffect(() => {
    if (!isLiveSupabase) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setState((prev) => ({ ...prev, currentUserId: data.user!.id }));
      }
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setState((prev) => ({ ...prev, currentUserId: session.user.id }));
      }
    });
    return () => subscription.unsubscribe();
  }, [isLiveSupabase]);

  const currentUser = useMemo(() => {
    if (!state.currentUserId) return null;
    return state.profiles.find((p) => p.id === state.currentUserId) ?? null;
  }, [state.profiles, state.currentUserId]);

  const isBlocked = useCallback(
    (targetUserId: string) => {
      if (!state.currentUserId) return false;
      return state.blocks.some(
        (b) =>
          (b.blocker_id === state.currentUserId && b.blocked_id === targetUserId) ||
          (b.blocker_id === targetUserId && b.blocked_id === state.currentUserId)
      );
    },
    [state.blocks, state.currentUserId]
  );

  const isFollowing = useCallback(
    (targetUserId: string) => {
      if (!state.currentUserId) return false;
      return state.follows.some(
        (f) => f.follower_id === state.currentUserId && f.following_id === targetUserId
      );
    },
    [state.follows, state.currentUserId]
  );

  const enrichedBoards = useMemo<EnrichedBoard[]>(() => {
    return state.boards.map((b) => {
      const author =
        state.profiles.find((p) => p.id === b.author_id) || state.profiles[0];
      const book = b.book_id
        ? state.books.find((bk) => bk.id === b.book_id) ?? null
        : null;
      const likeCount = state.likes.filter((l) => l.board_id === b.id).length;
      const commentCount = state.comments.filter((c) => c.board_id === b.id).length;
      const isLiked = state.currentUserId
        ? state.likes.some(
            (l) => l.board_id === b.id && l.user_id === state.currentUserId
          )
        : false;
      const isSaved = state.currentUserId
        ? state.saves.some(
            (s) => s.board_id === b.id && s.user_id === state.currentUserId
          )
        : false;
      const isFollowingAuthor = state.currentUserId
        ? state.follows.some(
            (f) =>
              f.follower_id === state.currentUserId && f.following_id === b.author_id
          )
        : false;
      return {
        ...b,
        author,
        book,
        likeCount,
        commentCount,
        isLiked,
        isSaved,
        isFollowingAuthor,
      };
    });
  }, [state.boards, state.profiles, state.books, state.likes, state.comments, state.saves, state.follows, state.currentUserId]);

  const toggleGlobalMode = useCallback(() => {
    setState((prev) => ({
      ...prev,
      globalMode: prev.globalMode === "cream" ? "ink" : "cream",
    }));
  }, []);

  const setGlobalMode = useCallback((mode: GlobalMode) => {
    setState((prev) => ({ ...prev, globalMode: mode }));
  }, []);

  const signInEmail = useCallback(
    async (email: string, password: string) => {
      if (isLiveSupabase) {
        const supabase = createClient();
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) return { error: error.message };
        return {};
      }
      // Local preview fallback: match first sample user or create session
      const target =
        state.profiles.find(
          (p) => p.username === email.split("@")[0].toLowerCase()
        ) || state.profiles[0];
      setState((prev) => ({ ...prev, currentUserId: target.id }));
      showToast(`Welcome back, ${target.display_name}!`);
      return {};
    },
    [isLiveSupabase, state.profiles, showToast]
  );

  const signUpEmail = useCallback(
    async (
      email: string,
      password: string,
      displayName: string,
      username: string
    ) => {
      if (isLiveSupabase) {
        const supabase = createClient();
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: displayName, username } },
        });
        if (error) return { error: error.message };
        return {};
      }
      const cleanUsername =
        username
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, "_")
          .slice(0, 24) || `reader_${Date.now().toString().slice(-4)}`;
      const newProfile: Profile = {
        id: `user-${Date.now()}`,
        username: cleanUsername,
        display_name: displayName.trim() || "New Reader",
        avatar_url: null,
        bio: "Just joined Shelf Mate.",
        current_book_id: state.books[0]?.id ?? null,
        theme_config: THEME_PRESETS[0].config,
        is_admin: false,
        created_at: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        profiles: [newProfile, ...prev.profiles],
        currentUserId: newProfile.id,
      }));
      showToast(`Welcome to Shelf Mate, ${newProfile.display_name}!`);
      return {};
    },
    [isLiveSupabase, state.books, showToast]
  );

  const signInGoogle = useCallback(async () => {
    if (isLiveSupabase) {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) return { error: error.message };
      return {};
    }
    setState((prev) => ({ ...prev, currentUserId: "user-mira" }));
    showToast("Signed in with Google (preview mode).");
    return {};
  }, [isLiveSupabase, showToast]);

  const signOut = useCallback(async () => {
    if (isLiveSupabase) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    setState((prev) => ({ ...prev, currentUserId: null }));
    showToast("Signed out.");
  }, [isLiveSupabase, showToast]);

  const updateProfile = useCallback(
    (
      patch: Partial<
        Pick<Profile, "display_name" | "username" | "bio" | "avatar_url">
      >
    ) => {
      setState((prev) => {
        if (!prev.currentUserId) return prev;
        return {
          ...prev,
          profiles: prev.profiles.map((p) =>
            p.id === prev.currentUserId ? { ...p, ...patch } : p
          ),
        };
      });
      showToast("Profile updated.");
    },
    [showToast]
  );

  const updateTheme = useCallback(
    (theme: ProfileThemeConfig) => {
      setState((prev) => {
        if (!prev.currentUserId) return prev;
        return {
          ...prev,
          profiles: prev.profiles.map((p) =>
            p.id === prev.currentUserId ? { ...p, theme_config: theme } : p
          ),
        };
      });
      showToast("Profile theme saved.");
    },
    [showToast]
  );

  const cacheBook = useCallback((book: Book): Book => {
    let resolved = book;
    setState((prev) => {
      const exists = prev.books.find(
        (b) => b.open_library_key === book.open_library_key || b.id === book.id
      );
      if (exists) {
        resolved = exists;
        return prev;
      }
      return { ...prev, books: [book, ...prev.books] };
    });
    return resolved;
  }, []);

  const setCurrentRead = useCallback(
    (book: Book) => {
      setState((prev) => {
        if (!prev.currentUserId) return prev;
        const exists = prev.books.find(
          (b) => b.open_library_key === book.open_library_key || b.id === book.id
        );
        const finalBook = exists || book;
        const nextBooks = exists ? prev.books : [book, ...prev.books];
        const hasStatus = prev.readingStatuses.some(
          (rs) =>
            rs.user_id === prev.currentUserId && rs.book_id === finalBook.id
        );
        const nextStatuses = hasStatus
          ? prev.readingStatuses
          : [
              {
                id: `rs-${Date.now()}`,
                user_id: prev.currentUserId,
                book_id: finalBook.id,
                current_page: 0,
                total_pages: finalBook.total_pages || 320,
                progress_pct: 0,
                status: "reading" as const,
                updated_at: new Date().toISOString(),
              },
              ...prev.readingStatuses,
            ];
        return {
          ...prev,
          books: nextBooks,
          readingStatuses: nextStatuses,
          profiles: prev.profiles.map((p) =>
            p.id === prev.currentUserId
              ? { ...p, current_book_id: finalBook.id }
              : p
          ),
        };
      });
      showToast(`Current read set to "${book.title}".`);
    },
    [showToast]
  );

  const updateReadingProgress = useCallback(
    (
      bookId: string,
      opts: {
        currentPage?: number;
        progressPct?: number;
        status?: ReadingStatus["status"];
      }
    ) => {
      setState((prev) => {
        if (!prev.currentUserId) return prev;
        const book = prev.books.find((b) => b.id === bookId);
        const total = book?.total_pages || 300;
        let currentPage = opts.currentPage;
        let progressPct = opts.progressPct;

        if (typeof currentPage === "number") {
          currentPage = Math.max(0, Math.min(total, Math.round(currentPage)));
          progressPct = Math.round((currentPage / total) * 100);
        } else if (typeof progressPct === "number") {
          progressPct = Math.max(0, Math.min(100, Math.round(progressPct)));
          currentPage = Math.round((progressPct / 100) * total);
        } else {
          currentPage = 0;
          progressPct = 0;
        }

        const nextStatus: ReadingStatus["status"] =
          opts.status ?? (progressPct >= 100 ? "finished" : "reading");

        const existingIdx = prev.readingStatuses.findIndex(
          (rs) => rs.user_id === prev.currentUserId && rs.book_id === bookId
        );

        const updated: ReadingStatus = {
          id: existingIdx >= 0 ? prev.readingStatuses[existingIdx].id : `rs-${Date.now()}`,
          user_id: prev.currentUserId,
          book_id: bookId,
          current_page: currentPage,
          total_pages: total,
          progress_pct: progressPct,
          status: nextStatus,
          updated_at: new Date().toISOString(),
        };

        const nextStatuses =
          existingIdx >= 0
            ? prev.readingStatuses.map((rs, i) => (i === existingIdx ? updated : rs))
            : [updated, ...prev.readingStatuses];

        return { ...prev, readingStatuses: nextStatuses };
      });
      showToast("Reading progress saved.");
    },
    [showToast]
  );

  const getReadingStatus = useCallback(
    (userId: string, bookId: string) => {
      return state.readingStatuses.find(
        (rs) => rs.user_id === userId && rs.book_id === bookId
      );
    },
    [state.readingStatuses]
  );

  const upsertJournalEntry = useCallback(
    (
      book: Book,
      patch: Partial<
        Pick<
          JournalEntry,
          "shelf" | "date_started" | "date_finished" | "rating" | "sentiment" | "spine_color"
        >
      >
    ) => {
      setState((prev) => {
        if (!prev.currentUserId) return prev;
        const existsBook = prev.books.some(
          (b) => b.id === book.id || b.open_library_key === book.open_library_key
        );
        const nextBooks = existsBook ? prev.books : [book, ...prev.books];
        const idx = prev.journalEntries.findIndex(
          (j) => j.user_id === prev.currentUserId && j.book_id === book.id
        );
        const palette = ["#4A3347", "#687A60", "#A85844", "#3A2B24", "#2F4152", "#8C6A4A"];
        const now = new Date().toISOString();
        const entry: JournalEntry =
          idx >= 0
            ? { ...prev.journalEntries[idx], ...patch, updated_at: now }
            : {
                id: `je-${Date.now()}`,
                user_id: prev.currentUserId,
                book_id: book.id,
                shelf: patch.shelf || "read",
                date_started: patch.date_started ?? null,
                date_finished: patch.date_finished ?? null,
                rating: patch.rating ?? null,
                sentiment: patch.sentiment ?? null,
                spine_color:
                  patch.spine_color ||
                  palette[prev.journalEntries.length % palette.length],
                updated_at: now,
              };
        const nextEntries =
          idx >= 0
            ? prev.journalEntries.map((j, i) => (i === idx ? entry : j))
            : [entry, ...prev.journalEntries];
        return { ...prev, books: nextBooks, journalEntries: nextEntries };
      });
      showToast("Journal updated.");
    },
    [showToast]
  );

  const importGoodreadsRows = useCallback(
    (
      rows: Array<{
        book: Book;
        entry: Omit<JournalEntry, "id" | "user_id" | "updated_at">;
      }>
    ) => {
      if (!rows.length) return 0;
      const now = new Date().toISOString();
      setState((prev) => {
        if (!prev.currentUserId) return prev;
        const existingTitles = new Set(
          prev.books.map((b) => b.title.toLowerCase())
        );
        const addedBooks: Book[] = [];
        const addedEntries: JournalEntry[] = [];
        for (const row of rows) {
          if (existingTitles.has(row.book.title.toLowerCase())) continue;
          existingTitles.add(row.book.title.toLowerCase());
          addedBooks.push(row.book);
          addedEntries.push({
            ...row.entry,
            id: `je-${row.book.id}`,
            user_id: prev.currentUserId,
            updated_at: now,
          });
        }
        return {
          ...prev,
          books: [...addedBooks, ...prev.books],
          journalEntries: [...addedEntries, ...prev.journalEntries],
        };
      });
      showToast(`Imported ${rows.length} books from Goodreads CSV.`);
      return rows.length;
    },
    [showToast]
  );

  const getJournalEntry = useCallback(
    (bookId: string) => {
      if (!state.currentUserId) return undefined;
      return state.journalEntries.find(
        (j) => j.user_id === state.currentUserId && j.book_id === bookId
      );
    },
    [state.journalEntries, state.currentUserId]
  );

  const getMemoryPage = useCallback(
    (bookId: string) => {
      if (!state.currentUserId) return undefined;
      return state.memoryPages.find(
        (m) => m.user_id === state.currentUserId && m.book_id === bookId
      );
    },
    [state.memoryPages, state.currentUserId]
  );

  const updateMemoryPage = useCallback(
    (
      bookId: string,
      patch: Partial<Pick<MemoryPage, "is_private" | "feelings" | "favorite_characters">>
    ) => {
      setState((prev) => {
        if (!prev.currentUserId) return prev;
        const idx = prev.memoryPages.findIndex(
          (m) => m.user_id === prev.currentUserId && m.book_id === bookId
        );
        const now = new Date().toISOString();
        const nextPage: MemoryPage =
          idx >= 0
            ? { ...prev.memoryPages[idx], ...patch, updated_at: now }
            : {
                id: `mp-${Date.now()}`,
                user_id: prev.currentUserId,
                book_id: bookId,
                is_private: patch.is_private ?? true,
                feelings: patch.feelings ?? [],
                favorite_characters: patch.favorite_characters ?? [],
                items: [],
                updated_at: now,
              };
        const nextPages =
          idx >= 0
            ? prev.memoryPages.map((m, i) => (i === idx ? nextPage : m))
            : [nextPage, ...prev.memoryPages];
        return { ...prev, memoryPages: nextPages };
      });
    },
    []
  );

  const addMemoryItem = useCallback(
    (bookId: string, item: Omit<MemoryItem, "id" | "created_at">) => {
      setState((prev) => {
        if (!prev.currentUserId) return prev;
        const idx = prev.memoryPages.findIndex(
          (m) => m.user_id === prev.currentUserId && m.book_id === bookId
        );
        const now = new Date().toISOString();
        const newItem: MemoryItem = {
          ...item,
          id: `mi-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          created_at: now,
        };
        const nextPage: MemoryPage =
          idx >= 0
            ? {
                ...prev.memoryPages[idx],
                items: [newItem, ...prev.memoryPages[idx].items],
                updated_at: now,
              }
            : {
                id: `mp-${Date.now()}`,
                user_id: prev.currentUserId,
                book_id: bookId,
                is_private: true,
                feelings: [],
                favorite_characters: [],
                items: [newItem],
                updated_at: now,
              };
        const nextPages =
          idx >= 0
            ? prev.memoryPages.map((m, i) => (i === idx ? nextPage : m))
            : [nextPage, ...prev.memoryPages];
        return { ...prev, memoryPages: nextPages };
      });
      showToast("Saved to your Memory Page.");
    },
    [showToast]
  );

  const toggleMemoryItemShare = useCallback(
    (bookId: string, itemId: string) => {
      setState((prev) => {
        if (!prev.currentUserId) return prev;
        return {
          ...prev,
          memoryPages: prev.memoryPages.map((m) =>
            m.user_id === prev.currentUserId && m.book_id === bookId
              ? {
                  ...m,
                  items: m.items.map((it) =>
                    it.id === itemId ? { ...it, is_shared: !it.is_shared } : it
                  ),
                }
              : m
          ),
        };
      });
    },
    []
  );

  const deleteMemoryItem = useCallback(
    (bookId: string, itemId: string) => {
      setState((prev) => {
        if (!prev.currentUserId) return prev;
        return {
          ...prev,
          memoryPages: prev.memoryPages.map((m) =>
            m.user_id === prev.currentUserId && m.book_id === bookId
              ? { ...m, items: m.items.filter((it) => it.id !== itemId) }
              : m
          ),
        };
      });
      showToast("Memory removed.");
    },
    [showToast]
  );

  const saveBoard = useCallback(
    (
      input: Omit<MoodBoard, "id" | "author_id" | "created_at" | "updated_at"> & {
        id?: string;
      }
    ): MoodBoard => {
      const now = new Date().toISOString();
      const id = input.id || `board-${Date.now()}`;
      const existing = state.boards.find((b) => b.id === id);
      const authorId = existing?.author_id || state.currentUserId || "user-mira";

      const record: MoodBoard = {
        ...input,
        id,
        author_id: authorId,
        published_at:
          input.status === "published"
            ? existing?.published_at || now
            : null,
        created_at: existing?.created_at || now,
        updated_at: now,
      };

      setState((prev) => {
        const exists = prev.boards.some((b) => b.id === id);
        return {
          ...prev,
          boards: exists
            ? prev.boards.map((b) => (b.id === id ? record : b))
            : [record, ...prev.boards],
        };
      });

      showToast(
        record.status === "published"
          ? "Mood board published!"
          : "Draft saved."
      );
      return record;
    },
    [state.boards, state.currentUserId, showToast]
  );

  const deleteBoard = useCallback(
    (boardId: string) => {
      setState((prev) => ({
        ...prev,
        boards: prev.boards.filter((b) => b.id !== boardId),
        comments: prev.comments.filter((c) => c.board_id !== boardId),
        likes: prev.likes.filter((l) => l.board_id !== boardId),
        saves: prev.saves.filter((s) => s.board_id !== boardId),
      }));
      showToast("Mood board deleted.");
    },
    [showToast]
  );

  const toggleLike = useCallback((boardId: string) => {
    setState((prev) => {
      if (!prev.currentUserId) return prev;
      const exists = prev.likes.some(
        (l) => l.board_id === boardId && l.user_id === prev.currentUserId
      );
      return {
        ...prev,
        likes: exists
          ? prev.likes.filter(
              (l) =>
                !(l.board_id === boardId && l.user_id === prev.currentUserId)
            )
          : [...prev.likes, { user_id: prev.currentUserId, board_id: boardId }],
      };
    });
  }, []);

  const toggleSave = useCallback(
    (boardId: string) => {
      if (!state.currentUserId) return;
      const alreadySaved = state.saves.some(
        (s) => s.board_id === boardId && s.user_id === state.currentUserId
      );
      setState((prev) => {
        if (!prev.currentUserId) return prev;
        const exists = prev.saves.some(
          (s) => s.board_id === boardId && s.user_id === prev.currentUserId
        );
        return {
          ...prev,
          saves: exists
            ? prev.saves.filter(
                (s) =>
                  !(s.board_id === boardId && s.user_id === prev.currentUserId)
              )
            : [...prev.saves, { user_id: prev.currentUserId, board_id: boardId }],
        };
      });
      showToast(alreadySaved ? "Removed from Saved." : "Saved to your shelf.");
    },
    [state.currentUserId, state.saves, showToast]
  );

  const addComment = useCallback(
    (input: {
      boardId: string | null;
      bookId: string | null;
      body: string;
      spoilerProgressPct: number;
      spoilerPage?: number | null;
    }) => {
      if (!input.body.trim()) return;
      setState((prev) => {
        if (!prev.currentUserId) return prev;
        const next: Comment = {
          id: `c-${Date.now()}`,
          author_id: prev.currentUserId,
          board_id: input.boardId,
          book_id: input.bookId,
          body: input.body.trim(),
          spoiler_progress_pct: Math.max(0, Math.min(100, input.spoilerProgressPct)),
          spoiler_page: input.spoilerPage ?? null,
          created_at: new Date().toISOString(),
        };
        return { ...prev, comments: [...prev.comments, next] };
      });
      showToast("Note posted.");
    },
    [showToast]
  );

  const deleteComment = useCallback(
    (commentId: string) => {
      setState((prev) => ({
        ...prev,
        comments: prev.comments.filter((c) => c.id !== commentId),
      }));
      showToast("Comment deleted.");
    },
    [showToast]
  );

  const toggleFollow = useCallback(
    (targetUserId: string) => {
      setState((prev) => {
        if (!prev.currentUserId || prev.currentUserId === targetUserId) return prev;
        const exists = prev.follows.some(
          (f) =>
            f.follower_id === prev.currentUserId && f.following_id === targetUserId
        );
        return {
          ...prev,
          follows: exists
            ? prev.follows.filter(
                (f) =>
                  !(
                    f.follower_id === prev.currentUserId &&
                    f.following_id === targetUserId
                  )
              )
            : [
                ...prev.follows,
                { follower_id: prev.currentUserId, following_id: targetUserId },
              ],
        };
      });
    },
    []
  );

  const toggleBlock = useCallback(
    (targetUserId: string) => {
      if (!state.currentUserId || state.currentUserId === targetUserId) return;
      const alreadyBlocked = state.blocks.some(
        (b) =>
          b.blocker_id === state.currentUserId && b.blocked_id === targetUserId
      );
      setState((prev) => {
        if (!prev.currentUserId || prev.currentUserId === targetUserId) return prev;
        const exists = prev.blocks.some(
          (b) =>
            b.blocker_id === prev.currentUserId && b.blocked_id === targetUserId
        );
        return {
          ...prev,
          blocks: exists
            ? prev.blocks.filter(
                (b) =>
                  !(
                    b.blocker_id === prev.currentUserId &&
                    b.blocked_id === targetUserId
                  )
              )
            : [
                ...prev.blocks,
                { blocker_id: prev.currentUserId, blocked_id: targetUserId },
              ],
          follows: exists
            ? prev.follows
            : prev.follows.filter(
                (f) =>
                  !(
                    f.follower_id === prev.currentUserId &&
                    f.following_id === targetUserId
                  )
              ),
        };
      });
      showToast(
        alreadyBlocked
          ? "Reader unblocked."
          : "Reader blocked. Their posts are now hidden."
      );
    },
    [state.currentUserId, state.blocks, showToast]
  );

  const submitReport = useCallback(
    (input: {
      targetType: Report["target_type"];
      targetId: string;
      reason: string;
      details?: string;
    }) => {
      setState((prev) => {
        if (!prev.currentUserId) return prev;
        const report: Report = {
          id: `rep-${Date.now()}`,
          reporter_id: prev.currentUserId,
          target_type: input.targetType,
          target_id: input.targetId,
          reason: input.reason,
          details: input.details || "",
          status: "open",
          reviewed_by: null,
          created_at: new Date().toISOString(),
        };
        return { ...prev, reports: [report, ...prev.reports] };
      });
      showToast("Report submitted. Thank you for keeping Shelf Mate cozy.");
    },
    [showToast]
  );

  const updateReportStatus = useCallback(
    (reportId: string, status: Report["status"]) => {
      setState((prev) => ({
        ...prev,
        reports: prev.reports.map((r) =>
          r.id === reportId
            ? { ...r, status, reviewed_by: prev.currentUserId }
            : r
        ),
      }));
      showToast(`Report marked ${status}.`);
    },
    [showToast]
  );

  const deleteReportedContent = useCallback(
    (report: Report) => {
      setState((prev) => {
        const nextBoards =
          report.target_type === "board"
            ? prev.boards.filter((b) => b.id !== report.target_id)
            : prev.boards;
        const nextComments =
          report.target_type === "comment"
            ? prev.comments.filter((c) => c.id !== report.target_id)
            : prev.comments;
        const nextReports = prev.reports.map((r) =>
          r.id === report.id
            ? { ...r, status: "resolved" as const, reviewed_by: prev.currentUserId }
            : r
        );
        return {
          ...prev,
          boards: nextBoards,
          comments: nextComments,
          reports: nextReports,
        };
      });
      showToast("Content removed and report resolved.");
    },
    [showToast]
  );

  const value: InkmoodContextValue = {
    ready,
    isLiveSupabase,
    globalMode: state.globalMode,
    toggleGlobalMode,
    setGlobalMode,
    books: state.books,
    profiles: state.profiles,
    readingStatuses: state.readingStatuses,
    journalEntries: state.journalEntries,
    memoryPages: state.memoryPages,
    boards: state.boards,
    enrichedBoards,
    comments: state.comments,
    likes: state.likes,
    saves: state.saves,
    follows: state.follows,
    blocks: state.blocks,
    reports: state.reports,
    currentUser,
    toast,
    showToast,
    signInEmail,
    signUpEmail,
    signInGoogle,
    signOut,
    updateProfile,
    updateTheme,
    cacheBook,
    setCurrentRead,
    updateReadingProgress,
    getReadingStatus,
    upsertJournalEntry,
    importGoodreadsRows,
    getJournalEntry,
    getMemoryPage,
    updateMemoryPage,
    addMemoryItem,
    toggleMemoryItemShare,
    deleteMemoryItem,
    saveBoard,
    deleteBoard,
    toggleLike,
    toggleSave,
    addComment,
    deleteComment,
    toggleFollow,
    isFollowing,
    toggleBlock,
    isBlocked,
    submitReport,
    updateReportStatus,
    deleteReportedContent,
  };

  return (
    <InkmoodContext.Provider value={value}>
      {children}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[var(--border-strong)] bg-[var(--ink)] px-5 py-2.5 text-sm font-medium text-[var(--bg)] shadow-lg md:bottom-8"
        >
          {toast}
        </div>
      )}
    </InkmoodContext.Provider>
  );
}

export function useInkmood() {
  const ctx = useContext(InkmoodContext);
  if (!ctx) throw new Error("useInkmood must be used inside InkmoodProvider");
  return ctx;
}
