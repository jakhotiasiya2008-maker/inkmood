"use client";

import React, { useEffect, useRef, useState } from "react";
import type { CharacterRecord } from "@/lib/library-store";
import { BRAND_SLUG } from "@/lib/brand";
import {
  deleteBoardImage,
  loadBoardImage,
  saveBoardImage,
} from "@/lib/moodboard-db";

const stopFlip = (e: React.SyntheticEvent) => e.stopPropagation();

const MAX_QUOTE_LEN = 200;

type BoardThemeId =
  | "pastel"
  | "royal"
  | "academia"
  | "coffee"
  | "candlelight"
  | "autumn"
  | "newspaper";

const BOARD_THEMES: Record<
  BoardThemeId,
  { label: string; bg: string; fg: string; border: string; pen: string; accent: string }
> = {
  pastel: {
    label: "Pastel",
    bg: "#f6ecee",
    fg: "#3a2830",
    border: "#c9a3ae",
    pen: "#6e4756",
    accent: "#b5697e",
  },
  royal: {
    label: "Royal",
    bg: "#1d2238",
    fg: "#f4e6c1",
    border: "#c7a252",
    pen: "#f0d07a",
    accent: "#8f2d3e",
  },
  academia: {
    label: "Dark Academia",
    bg: "#261b14",
    fg: "#f4e7cb",
    border: "#9c7542",
    pen: "#f2cf83",
    accent: "#7a2c24",
  },
  coffee: {
    label: "Coffee",
    bg: "#e9d7bc",
    fg: "#2a190e",
    border: "#8c5c34",
    pen: "#3a2114",
    accent: "#6b3c1f",
  },
  candlelight: {
    label: "Candlelight",
    bg: "#f6e8c8",
    fg: "#2a1a0f",
    border: "#c49b52",
    pen: "#4a2b16",
    accent: "#8f5c1f",
  },
  autumn: {
    label: "Autumn",
    bg: "#f1dfd0",
    fg: "#2c170f",
    border: "#8f3d24",
    pen: "#732c16",
    accent: "#8f3d24",
  },
  newspaper: {
    label: "Newspaper",
    bg: "#f0ece1",
    fg: "#1d1b18",
    border: "#6e685d",
    pen: "#1d1b18",
    accent: "#4f4a41",
  },
};

type ItemKind =
  | "text"
  | "cutout"
  | "sticker"
  | "photo"
  | "cover"
  | "trope"
  | "torn_photo"
  | "quote_slip"
  | "wax_seal";

export interface JournalItem {
  id: string;
  kind: ItemKind;
  content: string; // text, IndexedDB key, dataURL, or static URL
  x: number; // %
  y: number; // %
  scale: number;
  rotation: number;
  z: number;
  highlight?: boolean;
  highlightColor?: string;
  underline?: boolean;
  arrowDir?: "tr" | "tl" | "br" | "bl";
}

const HIGHLIGHT_COLORS = [
  { name: "Candle", hex: "rgba(242, 207, 131, 0.65)" },
  { name: "Blush", hex: "rgba(236, 176, 192, 0.65)" },
  { name: "Blue", hex: "rgba(176, 206, 232, 0.65)" },
  { name: "Sage", hex: "rgba(184, 214, 178, 0.65)" },
];

interface BoardRecord {
  id: string;
  name: string;
  theme: BoardThemeId;
  template: "free" | "trope" | "collage" | "quote";
  items: JournalItem[];
  doodleDataUrl: string | null;
}

interface MultiBoardStore {
  activeBoardId: string;
  boards: BoardRecord[];
}

const HEADING_CUTOUTS = [
  { ch: "M", bg: "#f5ebd6", fg: "#261810", rot: "-3deg" },
  { ch: "O", bg: "#3e271a", fg: "#f2cf83", rot: "3deg" },
  { ch: "O", bg: "#8f3d24", fg: "#f5ebd6", rot: "-2deg" },
  { ch: "D", bg: "#e9d8b8", fg: "#22160f", rot: "3deg" },
];

const STICKERS = ["Pressed Leaf", "Warm Tea", "Late Night", "Wax Seal", "Rainy Day"];

function multiKey(bookKey: string) {
  return `inkmood_moodboards_v3_${bookKey}`;
}

function legacyKey(bookKey: string) {
  return `inkmood_moodboard_v2_${bookKey}`;
}

function makeEmptyBoard(name = "Board 1"): BoardRecord {
  return {
    id: `brd-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    name,
    theme: "coffee",
    template: "free",
    items: [],
    doodleDataUrl: null,
  };
}

export function MoodBoardJournal({
  bookKey,
  bookTitle = "Untitled",
  bookAuthor = "",
  bookCoverUrl = null,
  characters = [],
}: {
  bookKey: string;
  bookTitle?: string;
  bookAuthor?: string;
  bookCoverUrl?: string | null;
  characters?: CharacterRecord[];
}) {
  const [store, setStore] = useState<MultiBoardStore>(() => {
    const first = makeEmptyBoard("Board 1");
    return { activeBoardId: first.id, boards: [first] };
  });
  const [history, setHistory] = useState<BoardRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [penActive, setPenActive] = useState(false);
  const [showStickers, setShowStickers] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [showThemes, setShowThemes] = useState(false);
  const [showTextAdd, setShowTextAdd] = useState<"text" | "cutout" | "trope" | null>(null);
  const [newText, setNewText] = useState("");
  const [rightsOk, setRightsOk] = useState(false);
  const [showRightsPrompt, setShowRightsPrompt] = useState(false);
  const [photoMap, setPhotoMap] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const boardRef = useRef<HTMLDivElement>(null);
  const doodleRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const loadedRef = useRef(false);

  const activeBoard =
    store.boards.find((b) => b.id === store.activeBoardId) || store.boards[0];
  const theme = BOARD_THEMES[activeBoard.theme] || BOARD_THEMES.coffee;

  // Load saved multi-board store (migrating legacy single board cleanly without deleting it)
  useEffect(() => {
    loadedRef.current = false;
    try {
      const rawV3 = window.localStorage.getItem(multiKey(bookKey));
      if (rawV3) {
        const parsed = JSON.parse(rawV3) as MultiBoardStore;
        if (parsed && Array.isArray(parsed.boards) && parsed.boards.length > 0) {
          setStore(parsed);
          parsed.boards.forEach((b) =>
            b.items
              .filter((i) => i.kind === "photo" || i.kind === "torn_photo")
              .forEach(async (item) => {
                if (!item.content.startsWith("data:") && !item.content.startsWith("/")) {
                  const url = await loadBoardImage(item.content);
                  if (url) setPhotoMap((p) => ({ ...p, [item.content]: url }));
                }
              })
          );
          loadedRef.current = true;
          return;
        }
      }

      const rawLegacy = window.localStorage.getItem(legacyKey(bookKey));
      if (rawLegacy) {
        const leg = JSON.parse(rawLegacy);
        const migrated: BoardRecord = {
          id: `brd-migrated-${bookKey}`,
          name: "Board 1",
          theme: BOARD_THEMES[leg.theme as BoardThemeId] ? leg.theme : "coffee",
          template: "free",
          items: Array.isArray(leg.items) ? leg.items : [],
          doodleDataUrl: leg.doodleDataUrl || null,
        };
        setStore({ activeBoardId: migrated.id, boards: [migrated] });
        migrated.items
          .filter((i) => i.kind === "photo")
          .forEach(async (item) => {
            const url = await loadBoardImage(item.content);
            if (url) setPhotoMap((p) => ({ ...p, [item.content]: url }));
          });
      }
    } catch {
      // Keep default board
    }
    loadedRef.current = true;
  }, [bookKey]);

  // Autosave
  useEffect(() => {
    if (!loadedRef.current) return;
    try {
      window.localStorage.setItem(multiKey(bookKey), JSON.stringify(store));
    } catch {
      // Ignore quota errors
    }
  }, [bookKey, store]);

  // Restore active board's doodle canvas
  useEffect(() => {
    const canvas = doodleRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!activeBoard.doodleDataUrl) return;
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    img.src = activeBoard.doodleDataUrl;
  }, [activeBoard.id, activeBoard.doodleDataUrl]);

  const notice = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg((cur) => (cur === msg ? null : cur)), 2500);
  };

  const commitBoard = (nextBoard: BoardRecord) => {
    setHistory((h) => [...h.slice(-19), activeBoard]);
    setStore((prev) => ({
      ...prev,
      boards: prev.boards.map((b) => (b.id === nextBoard.id ? nextBoard : b)),
    }));
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prevBoard = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setStore((prev) => ({
      ...prev,
      boards: prev.boards.map((b) => (b.id === prevBoard.id ? prevBoard : b)),
    }));
  };

  const handleNewBoard = () => {
    const b = makeEmptyBoard(`Board ${store.boards.length + 1}`);
    setStore((prev) => ({
      activeBoardId: b.id,
      boards: [...prev.boards, b],
    }));
    setSelectedId(null);
    setHistory([]);
    notice(`Created ${b.name}.`);
  };

  const handleDeleteBoard = (id: string) => {
    if (store.boards.length <= 1) return;
    const rest = store.boards.filter((b) => b.id !== id);
    setStore({ activeBoardId: rest[0].id, boards: rest });
    setSelectedId(null);
  };

  const addItem = (kind: ItemKind, content: string, extra?: Partial<JournalItem>) => {
    const z = activeBoard.items.reduce((m, i) => Math.max(m, i.z), 0) + 1;
    const item: JournalItem = {
      id: `ji-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      kind,
      content,
      x: 12 + ((activeBoard.items.length * 8) % 52),
      y: 12 + ((activeBoard.items.length * 9) % 48),
      scale: 1,
      rotation: (activeBoard.items.length % 2 === 0 ? -1 : 1) * (2 + (activeBoard.items.length % 4)),
      z,
      ...extra,
    };
    commitBoard({ ...activeBoard, items: [...activeBoard.items, item] });
    setSelectedId(item.id);
  };

  const updateItem = (id: string, patch: Partial<JournalItem>) => {
    commitBoard({
      ...activeBoard,
      items: activeBoard.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    });
  };

  const removeSelected = async () => {
    if (!selectedId) return;
    const target = activeBoard.items.find((i) => i.id === selectedId);
    if (target && (target.kind === "photo" || target.kind === "torn_photo") && !target.content.startsWith("data:")) {
      await deleteBoardImage(target.content);
    }
    commitBoard({
      ...activeBoard,
      items: activeBoard.items.filter((i) => i.id !== selectedId),
    });
    setSelectedId(null);
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!rightsOk) {
      setShowRightsPrompt(true);
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      const key = `img-${bookKey}-${Date.now()}`;
      await saveBoardImage(key, dataUrl);
      setPhotoMap((p) => ({ ...p, [key]: dataUrl }));
      addItem(
        activeBoard.template === "collage" ? "torn_photo" : "photo",
        key
      );
      notice("Photo saved to IndexedDB.");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // Three editable templates
  const applyTemplate = (tpl: "trope" | "collage" | "quote") => {
    const now = Date.now();
    if (tpl === "trope") {
      commitBoard({
        ...activeBoard,
        template: "trope",
        items: [
          {
            id: `cov-${now}`,
            kind: "cover",
            content: bookCoverUrl || bookTitle,
            x: 34,
            y: 26,
            scale: 1,
            rotation: 0,
            z: 2,
          },
          { id: `tr-1-${now}`, kind: "trope", content: "Found family", x: 5, y: 12, scale: 1, rotation: -4, z: 3, arrowDir: "br" },
          { id: `tr-2-${now}`, kind: "trope", content: "Slow burn", x: 61, y: 13, scale: 1, rotation: 3, z: 3, arrowDir: "bl" },
          { id: `tr-3-${now}`, kind: "trope", content: "Morally grey", x: 4, y: 66, scale: 1, rotation: -3, z: 3, arrowDir: "tr" },
          { id: `tr-4-${now}`, kind: "trope", content: "Late-night reveal", x: 59, y: 67, scale: 1, rotation: 3, z: 3, arrowDir: "tl" },
        ],
      });
      notice("Loaded Trope Card template.");
    } else if (tpl === "collage") {
      const charName = characters[0]?.name || "Character Name";
      const slots: JournalItem[] = [
        { id: `cp-1-${now}`, kind: "torn_photo", content: "", x: 5, y: 8, scale: 1, rotation: -3, z: 1 },
        { id: `cp-2-${now}`, kind: "torn_photo", content: "", x: 35, y: 6, scale: 1, rotation: 2, z: 2 },
        { id: `cp-3-${now}`, kind: "torn_photo", content: "", x: 64, y: 10, scale: 1, rotation: -2, z: 1 },
        { id: `cp-4-${now}`, kind: "torn_photo", content: "", x: 7, y: 45, scale: 1, rotation: 3, z: 2 },
        { id: `cp-5-${now}`, kind: "torn_photo", content: "", x: 38, y: 47, scale: 1, rotation: -2, z: 3 },
        { id: `cp-6-${now}`, kind: "torn_photo", content: "", x: 65, y: 46, scale: 1, rotation: 3, z: 1 },
        { id: `cn-${now}`, kind: "cutout", content: charName, x: 30, y: 74, scale: 1, rotation: -1, z: 10 },
      ];
      // Pre-fill first sketch if reader has drawn one!
      const firstSketch = characters.find((c) => c.images?.[0]?.src);
      if (firstSketch?.images?.[0]?.src) {
        slots[0].content = firstSketch.images[0].src;
      }
      commitBoard({ ...activeBoard, template: "collage", items: slots });
      notice("Loaded Character Collage (5–7 torn tiles).");
    } else {
      commitBoard({
        ...activeBoard,
        template: "quote",
        items: [
          {
            id: `qs-${now}`,
            kind: "quote_slip",
            content: "Write a short favourite line here…",
            x: 13,
            y: 26,
            scale: 1,
            rotation: -1.5,
            z: 2,
            highlight: true,
            underline: false,
          },
          {
            id: `ws-${now}`,
            kind: "wax_seal",
            content: "✦",
            x: 74,
            y: 62,
            scale: 1,
            rotation: 4,
            z: 5,
          },
        ],
      });
      notice("Loaded Quote Scrapbook template.");
    }
    setShowTemplates(false);
  };

  const handleInsertSketch = (ch: CharacterRecord) => {
    const src = ch.images?.[0]?.src;
    if (!src) return;
    addItem("torn_photo", src);
    notice(`Added ${ch.name} sketch tile.`);
  };

  const handleShuffle = () => {
    commitBoard({
      ...activeBoard,
      items: activeBoard.items.map((it) => ({
        ...it,
        x: 5 + Math.floor(Math.random() * 58),
        y: 8 + Math.floor(Math.random() * 54),
        rotation: Math.floor(Math.random() * 14) - 7,
      })),
    });
  };

  // Drag
  const startDrag = (e: React.PointerEvent, item: JournalItem) => {
    if (penActive) return;
    stopFlip(e);
    setSelectedId(item.id);
    dragRef.current = {
      id: item.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: item.x,
      origY: item.y,
    };
  };

  const onBoardMove = (e: React.PointerEvent) => {
    if (!dragRef.current || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    const dx = ((e.clientX - dragRef.current.startX) / rect.width) * 100;
    const dy = ((e.clientY - dragRef.current.startY) / rect.height) * 100;
    const id = dragRef.current.id;
    setStore((prev) => ({
      ...prev,
      boards: prev.boards.map((b) =>
        b.id !== prev.activeBoardId
          ? b
          : {
              ...b,
              items: b.items.map((it) =>
                it.id === id
                  ? {
                      ...it,
                      x: Math.max(0, Math.min(82, dragRef.current!.origX + dx)),
                      y: Math.max(0, Math.min(78, dragRef.current!.origY + dy)),
                    }
                  : it
              ),
            }
      ),
    }));
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  // Doodle pen
  const penDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!penActive) return;
    stopFlip(e);
    const canvas = doodleRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    drawingRef.current = true;
    ctx.strokeStyle = theme.pen;
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(
      ((e.clientX - rect.left) / rect.width) * canvas.width,
      ((e.clientY - rect.top) / rect.height) * canvas.height
    );
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const penMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!penActive || !drawingRef.current) return;
    stopFlip(e);
    const canvas = doodleRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(
      ((e.clientX - rect.left) / rect.width) * canvas.width,
      ((e.clientY - rect.top) / rect.height) * canvas.height
    );
    ctx.stroke();
  };

  const penUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const url = doodleRef.current?.toDataURL("image/png") || null;
    commitBoard({ ...activeBoard, doodleDataUrl: url });
  };

  // Export single board to exact 1080x1350 PNG
  const exportBoardPng = async (board: BoardRecord, filename: string) => {
    const W = 1080;
    const H = 1350;
    const t = BOARD_THEMES[board.theme] || BOARD_THEMES.coffee;
    const out = document.createElement("canvas");
    out.width = W;
    out.height = H;
    const ctx = out.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = t.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = t.border;
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    const sorted = [...board.items].sort((a, b) => a.z - b.z);
    for (const item of sorted) {
      ctx.save();
      ctx.translate((item.x / 100) * W + 110, (item.y / 100) * H + 70);
      ctx.rotate((item.rotation * Math.PI) / 180);
      ctx.scale(item.scale, item.scale);

      const resolvedUrl =
        item.kind === "cover"
          ? bookCoverUrl
          : item.content.startsWith("data:") || item.content.startsWith("/")
          ? item.content
          : photoMap[item.content] || (await loadBoardImage(item.content));

      if (item.kind === "cover") {
        ctx.fillStyle = "#faf1da";
        ctx.fillRect(-130, -190, 260, 380);
        if (resolvedUrl) {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.src = resolvedUrl;
          await new Promise((r) => {
            img.onload = r;
            img.onerror = r;
          });
          if (img.naturalWidth > 0) ctx.drawImage(img, -120, -180, 240, 360);
        } else {
          ctx.fillStyle = "#3e271a";
          ctx.fillRect(-120, -180, 240, 360);
          ctx.fillStyle = "#f5ebd6";
          ctx.font = "bold 28px Georgia, serif";
          ctx.textAlign = "center";
          ctx.fillText(bookTitle.slice(0, 20), 0, 0);
        }
      } else if (item.kind === "photo" || item.kind === "torn_photo") {
        if (item.kind === "torn_photo") {
          ctx.fillStyle = "#fdf9f0";
          ctx.fillRect(-116, -96, 232, 192);
        }
        if (resolvedUrl) {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.src = resolvedUrl;
          await new Promise((r) => {
            img.onload = r;
            img.onerror = r;
          });
          if (img.naturalWidth > 0) ctx.drawImage(img, -104, -84, 208, 168);
        }
      } else if (item.kind === "wax_seal") {
        ctx.fillStyle = "#8f2d2e";
        ctx.beginPath();
        ctx.arc(0, 0, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f6e7cb";
        ctx.font = "bold 34px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(item.content || "✦", 0, 2);
      } else if (item.kind === "quote_slip") {
        ctx.fillStyle = "#faf1da";
        ctx.fillRect(-260, -110, 520, 220);
        if (item.highlight) {
          ctx.fillStyle = item.highlightColor || "rgba(242, 207, 131, 0.6)";
          ctx.fillRect(-230, -28, 460, 46);
        }
        ctx.fillStyle = "#22160f";
        ctx.font = "italic 34px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`“${item.content.slice(0, 44)}”`, 0, 0);
        if (item.underline) {
          ctx.strokeStyle = t.accent;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(-180, 32);
          ctx.lineTo(180, 32);
          ctx.stroke();
        }
      } else if (item.kind === "cutout") {
        ctx.fillStyle = "#6b2230";
        ctx.fillRect(-140, -36, 280, 72);
        ctx.strokeStyle = "#c7a252";
        ctx.lineWidth = 3;
        ctx.strokeRect(-136, -32, 272, 64);
        ctx.fillStyle = "#fbf3e6";
        ctx.font = "italic bold 30px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(item.content.slice(0, 24), 0, 0);
      } else {
        ctx.fillStyle = "#faf1da";
        ctx.fillRect(-130, -34, 260, 68);
        ctx.fillStyle = "#22160f";
        ctx.font = "italic bold 28px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(item.content.slice(0, 24), 0, 0);
      }
      ctx.restore();
    }

    if (board.doodleDataUrl) {
      const d = new Image();
      d.src = board.doodleDataUrl;
      await new Promise((r) => {
        d.onload = r;
        d.onerror = r;
      });
      if (d.naturalWidth > 0) ctx.drawImage(d, 0, 0, W, H);
    }

    const link = document.createElement("a");
    link.download = filename;
    link.href = out.toDataURL("image/png");
    link.click();
  };

  const handleExportSingle = async () => {
    await exportBoardPng(
      activeBoard,
      `${BRAND_SLUG}-${bookKey}-1080x1350.png`
    );
    notice("Exported 1080×1350 PNG.");
  };

  const handleExportCarousel = async () => {
    for (let i = 0; i < store.boards.length; i++) {
      await exportBoardPng(
        store.boards[i],
        `${BRAND_SLUG}-${bookKey}-slide-${i + 1}.png`
      );
      await new Promise((r) => setTimeout(r, 260));
    }
    notice(`Exported ${store.boards.length} carousel slides.`);
  };

  const selected = activeBoard.items.find((i) => i.id === selectedId) || null;
  const sketchesWithImages = characters.filter((c) => c.images?.[0]?.src);

  return (
    <div
      onPointerDown={stopFlip}
      onPointerUp={stopFlip}
      onMouseDown={stopFlip}
      onMouseUp={stopFlip}
      onClick={stopFlip}
      onTouchStart={stopFlip}
      onWheel={stopFlip}
      className="mb-page-inner gap-2 !py-4"
    >
      {/* Heading + board switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3e271a]/30 pb-1.5">
        <div className="flex items-center gap-1" aria-label="Mood Board">
          {HEADING_CUTOUTS.map((l, i) => (
            <span
              key={i}
              className="im-v2-cutout !px-1.5 !py-0.5 text-[14px]"
              style={{ backgroundColor: l.bg, color: l.fg, transform: `rotate(${l.rot})` }}
            >
              {l.ch}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {store.boards.map((b) => (
            <span key={b.id} className="inline-flex items-center">
              <button
                type="button"
                aria-pressed={b.id === activeBoard.id}
                onClick={() => {
                  setStore((prev) => ({ ...prev, activeBoardId: b.id }));
                  setSelectedId(null);
                  setHistory([]);
                }}
                className={`rounded-[2px] border px-2 py-0.5 text-[11px] ${
                  b.id === activeBoard.id
                    ? "border-[#8f3d24] bg-[#8f3d24] font-semibold text-[#fdf6e8]"
                    : "border-[#3e271a]/25 bg-[#faf1da] text-[#3e271a]"
                }`}
              >
                {b.name}
              </button>
              {store.boards.length > 1 && b.id === activeBoard.id && (
                <button
                  type="button"
                  aria-label={`Delete ${b.name}`}
                  onClick={() => handleDeleteBoard(b.id)}
                  className="ml-0.5 text-[11px] text-[#8f3d24]"
                >
                  ×
                </button>
              )}
            </span>
          ))}
          <button
            type="button"
            onClick={handleNewBoard}
            className="mb-btn mb-btn-active !px-2.5 !py-0.5 !text-[11px]"
          >
            New board
          </button>
        </div>
      </div>

      {/* Desktop toolbar */}
      <div className="hidden flex-wrap items-center gap-1 sm:flex">
        <button type="button" onClick={() => setShowTemplates((v) => !v)} className={`mb-btn !px-2 !py-0.5 !text-[11.5px] ${showTemplates ? "mb-btn-active" : ""}`}>
          Templates
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUploadPhoto} />
        <button type="button" onClick={() => setShowRightsPrompt(true)} className="mb-btn !px-2 !py-0.5 !text-[11.5px]">
          Add photo
        </button>
        <button type="button" onClick={() => setShowTextAdd("trope")} className="mb-btn !px-2 !py-0.5 !text-[11.5px]">
          Trope
        </button>
        <button type="button" onClick={() => setShowTextAdd("cutout")} className="mb-btn !px-2 !py-0.5 !text-[11.5px]">
          Cutouts
        </button>
        <button type="button" onClick={() => setShowStickers((v) => !v)} className={`mb-btn !px-2 !py-0.5 !text-[11.5px] ${showStickers ? "mb-btn-active" : ""}`}>
          Stickers
        </button>
        <button type="button" onClick={() => setShowTextAdd("text")} className="mb-btn !px-2 !py-0.5 !text-[11.5px]">
          Text
        </button>
        <button type="button" onClick={() => setPenActive((v) => !v)} className={`mb-btn !px-2 !py-0.5 !text-[11.5px] ${penActive ? "mb-btn-active" : ""}`}>
          Doodle
        </button>
        <button type="button" onClick={() => setShowThemes((v) => !v)} className={`mb-btn !px-2 !py-0.5 !text-[11.5px] ${showThemes ? "mb-btn-active" : ""}`}>
          Themes
        </button>
        <button type="button" onClick={handleShuffle} className="mb-btn !px-2 !py-0.5 !text-[11.5px]">
          Shuffle
        </button>
        <button type="button" onClick={handleUndo} disabled={history.length === 0} className="mb-btn !px-2 !py-0.5 !text-[11.5px] disabled:opacity-40">
          Undo
        </button>
        <button type="button" onClick={handleExportSingle} className="mb-btn mb-btn-active !px-2 !py-0.5 !text-[11.5px]">
          Export
        </button>
        {store.boards.length > 1 && (
          <button type="button" onClick={handleExportCarousel} className="mb-btn !px-2 !py-0.5 !text-[11.5px]">
            Carousel ({store.boards.length})
          </button>
        )}
      </div>

      {/* Templates drawer */}
      {showTemplates && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-[2px] border border-[#9c6639]/35 bg-[#faf1da] p-1.5 text-[11.5px]">
          <button type="button" onClick={() => applyTemplate("trope")} className="mb-btn mb-btn-active !px-2.5 !py-0.5 !text-[11.5px]">
            Trope Card
          </button>
          <button type="button" onClick={() => applyTemplate("collage")} className="mb-btn mb-btn-active !px-2.5 !py-0.5 !text-[11.5px]">
            Character Collage
          </button>
          <button type="button" onClick={() => applyTemplate("quote")} className="mb-btn mb-btn-active !px-2.5 !py-0.5 !text-[11.5px]">
            Quote Scrapbook
          </button>
          {sketchesWithImages.length > 0 && (
            <span className="ml-1 text-[#5e4736]">
              Sketch tile:
              {sketchesWithImages.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleInsertSketch(ch)}
                  className="ml-1 font-semibold text-[#8f3d24] underline"
                >
                  + {ch.name}
                </button>
              ))}
            </span>
          )}
        </div>
      )}

      {/* Themes row (Pastel, Royal, Dark Academia, Coffee + extras) */}
      <div className="flex flex-wrap items-center gap-1 text-[11px]">
        {(["pastel", "royal", "academia", "coffee", ...(showThemes ? ["candlelight", "autumn", "newspaper"] : [])] as BoardThemeId[]).map((tid) => (
          <button
            key={tid}
            type="button"
            aria-pressed={activeBoard.theme === tid}
            onClick={() => commitBoard({ ...activeBoard, theme: tid })}
            className={`rounded-[2px] border px-2 py-0.5 ${
              activeBoard.theme === tid
                ? "border-[#8f3d24] bg-[#8f3d24] text-[#fdf6e8]"
                : "border-[#3e271a]/25 bg-[#faf1da] text-[#3e271a]"
            }`}
          >
            {BOARD_THEMES[tid].label}
          </button>
        ))}
      </div>

      {/* Rights confirmation before upload */}
      {showRightsPrompt && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-[#8f3d24]/45 bg-[#faf1da] px-2.5 py-1.5 text-[11.5px]">
          <label className="flex cursor-pointer items-center gap-1.5 text-[#22160f]">
            <input
              type="checkbox"
              checked={rightsOk}
              onChange={(e) => setRightsOk(e.target.checked)}
              className="accent-[#8f3d24]"
            />
            I confirm I have the right to use this image.
          </label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!rightsOk}
              onClick={() => {
                setShowRightsPrompt(false);
                fileRef.current?.click();
              }}
              className="mb-btn mb-btn-active !px-2.5 !py-0.5 !text-[11px] disabled:opacity-40"
            >
              Choose photo
            </button>
            <button type="button" onClick={() => setShowRightsPrompt(false)} className="text-[#5e4736]">
              Cancel
            </button>
          </div>
        </div>
      )}

      {showStickers && (
        <div className="flex flex-wrap gap-1 text-[11px]">
          {STICKERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => addItem(st === "Wax Seal" ? "wax_seal" : "sticker", st === "Wax Seal" ? "✦" : st)}
              className="rounded border border-dashed border-[#8f3d24]/40 bg-[#faf1da]/80 px-2 py-0.5 text-[#5e4736]"
            >
              + {st}
            </button>
          ))}
        </div>
      )}

      {showTextAdd && (
        <div className="flex items-center gap-1.5">
          <input
            value={newText}
            onChange={(e) => setNewText(e.target.value.slice(0, MAX_QUOTE_LEN))}
            placeholder={
              showTextAdd === "trope"
                ? "Handwritten trope label..."
                : showTextAdd === "cutout"
                ? "Cutout label..."
                : "Short note..."
            }
            className="flex-1 border-b border-[#3e271a]/40 bg-transparent px-1 py-0.5 text-[13px] outline-none"
          />
          <button
            type="button"
            onClick={() => {
              if (newText.trim()) addItem(showTextAdd, newText.trim(), showTextAdd === "trope" ? { arrowDir: "br" } : undefined);
              setNewText("");
              setShowTextAdd(null);
            }}
            className="mb-btn mb-btn-active !px-2.5 !py-0.5 !text-[11.5px]"
          >
            Add
          </button>
          <button type="button" onClick={() => setShowTextAdd(null)} className="text-[11.5px] text-[#5e4736]">
            Cancel
          </button>
        </div>
      )}

      {/* Board canvas */}
      <div
        ref={boardRef}
        onPointerMove={onBoardMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="relative min-h-[240px] flex-1 overflow-hidden rounded-[3px] border-2 shadow-inner"
        style={{ backgroundColor: theme.bg, borderColor: theme.border, color: theme.fg }}
      >
        {/* Original floral corner ornaments for Trope Card */}
        {activeBoard.template === "trope" && (
          <>
            <svg
              aria-hidden="true"
              viewBox="0 0 80 80"
              className="pointer-events-none absolute left-1 top-1 z-[1] h-14 w-14 text-[#b5697e]/65"
              fill="currentColor"
            >
              <path d="M10 10 C22 4 36 14 28 28 C14 36 4 22 10 10 Z" opacity="0.65" />
              <path d="M22 6 C34 2 44 12 36 22 C26 24 18 16 22 6 Z" opacity="0.45" />
              <path d="M6 22 C16 18 24 26 22 36 C12 44 2 34 6 22 Z" opacity="0.45" />
              <circle cx="18" cy="18" r="3" fill="#c7a252" />
            </svg>
            <svg
              aria-hidden="true"
              viewBox="0 0 80 80"
              className="pointer-events-none absolute bottom-1 right-1 z-[1] h-14 w-14 rotate-180 text-[#b5697e]/65"
              fill="currentColor"
            >
              <path d="M10 10 C22 4 36 14 28 28 C14 36 4 22 10 10 Z" opacity="0.65" />
              <path d="M22 6 C34 2 44 12 36 22 C26 24 18 16 22 6 Z" opacity="0.45" />
              <path d="M6 22 C16 18 24 26 22 36 C12 44 2 34 6 22 Z" opacity="0.45" />
              <circle cx="18" cy="18" r="3" fill="#c7a252" />
            </svg>
          </>
        )}
        {activeBoard.items.map((item) => {
          const isSel = selectedId === item.id;
          const imgSrc =
            item.content.startsWith("data:") || item.content.startsWith("/")
              ? item.content
              : photoMap[item.content] || "";

          return (
            <div
              key={item.id}
              onPointerDown={(e) => startDrag(e, item)}
              style={{
                position: "absolute",
                left: `${item.x}%`,
                top: `${item.y}%`,
                zIndex: item.z,
                transform: `rotate(${item.rotation}deg) scale(${item.scale})`,
              }}
              className={`cursor-grab select-none touch-none ${isSel ? "ring-2 ring-[#8f3d24]" : ""}`}
            >
              {item.kind === "cover" ? (
                <div className="relative flex flex-col items-center">
                  {/* Soft-blue ribbon bow on top of decorative arched frame */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 64 26"
                    className="-mb-2 z-10 h-6 w-14 text-[#8eaec8] drop-shadow-sm"
                    fill="currentColor"
                  >
                    <path d="M32 13 C22 2 8 4 8 13 C8 22 22 20 32 13 Z" />
                    <path d="M32 13 C42 2 56 4 56 13 C56 22 42 20 32 13 Z" />
                    <circle cx="32" cy="13" r="4" fill="#6f93b0" />
                    <path d="M29 16 L22 25 L26 24 L31 17 Z" opacity="0.9" />
                    <path d="M35 16 L42 25 L38 24 L33 17 Z" opacity="0.9" />
                  </svg>
                  <div className="rounded-t-[28px] border-2 border-[#8eaec8] bg-[#faf3e7] p-1.5 shadow-lg">
                    {bookCoverUrl ? (
                      <img
                        src={bookCoverUrl}
                        alt={`${bookTitle} cover`}
                        draggable={false}
                        className="h-[126px] w-[84px] rounded-t-[20px] bg-[#3e271a] object-contain"
                      />
                    ) : (
                      <div className="flex h-[126px] w-[84px] flex-col items-center justify-center rounded-t-[20px] bg-[#3e271a] p-2 text-center text-[#f5ebd6]">
                        <span className="line-clamp-3 text-[11px] font-semibold">{bookTitle}</span>
                        <span className="mt-1 line-clamp-1 text-[9px] italic text-[#dfcaa0]">{bookAuthor}</span>
                      </div>
                    )}
                  </div>
                </div>
              ) : item.kind === "trope" ? (
                <div className="relative flex flex-col items-center">
                  <span className="rounded-[2px] border border-[#9c6639]/40 bg-[#faf1da] px-2 py-0.5 font-handwritten text-[16px] leading-tight text-[#22160f] shadow">
                    {item.content}
                  </span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 40 24"
                    className="h-5 w-9"
                    style={{
                      color: theme.accent,
                      transform:
                        item.arrowDir === "tl"
                          ? "rotate(180deg)"
                          : item.arrowDir === "bl"
                          ? "scaleX(-1)"
                          : item.arrowDir === "tr"
                          ? "scaleY(-1)"
                          : undefined,
                    }}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M4 4 Q18 18 34 18" strokeLinecap="round" />
                    <path d="M28 13 L35 18 L28 22" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              ) : item.kind === "torn_photo" ? (
                <div className="im-v2-torn h-[76px] w-[86px] bg-[#fdfaf3] p-1 shadow-md">
                  {imgSrc ? (
                    <img src={imgSrc} alt="Collage tile" draggable={false} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#e9d8b8]/70 text-[9.5px] italic text-[#5e4736]">
                      Photo / sketch
                    </div>
                  )}
                </div>
              ) : item.kind === "photo" ? (
                <img
                  src={imgSrc}
                  alt="Mood board photo"
                  draggable={false}
                  className="h-20 w-24 rounded-[2px] border-2 border-[#f5ebd6] object-cover shadow-md"
                />
              ) : item.kind === "wax_seal" ? (
                <div className="mb-wax-seal h-9 w-9 text-sm">{item.content || "✦"}</div>
              ) : item.kind === "quote_slip" ? (
                <div className="im-v2-torn max-w-[230px] p-3 text-[#22160f] shadow-lg">
                  <p
                    className={`font-handwritten text-[18px] leading-snug ${
                      item.underline ? "underline decoration-[#8f3d24] decoration-2 underline-offset-4" : ""
                    }`}
                  >
                    <span
                      style={
                        item.highlight
                          ? { background: item.highlightColor || "rgba(242, 207, 131, 0.65)", padding: "0 3px" }
                          : undefined
                      }
                    >
                      “{item.content}”
                    </span>
                  </p>
                </div>
              ) : item.kind === "cutout" ? (
                <div className="rs-maroon-notch font-handwritten text-[19px] leading-tight">
                  {item.content}
                </div>
              ) : item.kind === "sticker" ? (
                <div className="rounded-full border border-[#8f3d24]/50 bg-[#fbf2dc] px-2.5 py-0.5 text-[11px] italic text-[#8f3d24]">
                  {item.content}
                </div>
              ) : (
                <div className="max-w-[140px] rounded-[2px] border border-[#9c6639]/35 bg-[#faf1da] px-2 py-1 font-handwritten text-[16px] leading-tight text-[#22160f] shadow-md">
                  {item.content}
                </div>
              )}
            </div>
          );
        })}

        <canvas
          ref={doodleRef}
          width={600}
          height={420}
          onPointerDown={penDown}
          onPointerMove={penMove}
          onPointerUp={penUp}
          onPointerCancel={penUp}
          className={`absolute inset-0 h-full w-full ${
            penActive ? "z-[50] cursor-crosshair touch-none" : "pointer-events-none z-[1]"
          }`}
        />
      </div>

      {/* Selected item controls (incl. Quote Scrapbook editor with 200-char limit, highlight & underline) */}
      {selected ? (
        <div className="space-y-1.5 text-[11.5px]">
          {selected.kind === "quote_slip" && (
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                value={selected.content}
                maxLength={MAX_QUOTE_LEN}
                onChange={(e) => updateItem(selected.id, { content: e.target.value.slice(0, MAX_QUOTE_LEN) })}
                className="min-w-[140px] flex-1 border-b border-[#3e271a]/40 bg-transparent px-1 py-0.5 text-[12px] outline-none"
              />
              <span className="text-[10.5px] text-[#5e4736]">
                {selected.content.length}/{MAX_QUOTE_LEN}
              </span>
              <button
                type="button"
                aria-pressed={Boolean(selected.highlight)}
                onClick={() => updateItem(selected.id, { highlight: !selected.highlight })}
                className={`mb-btn !px-2 !py-0.5 !text-[11px] ${selected.highlight ? "mb-btn-active" : ""}`}
              >
                Highlight
              </button>
              {selected.highlight && (
                <div className="inline-flex items-center gap-1" role="group" aria-label="Highlighter colours">
                  {HIGHLIGHT_COLORS.map((hc) => (
                    <button
                      key={hc.name}
                      type="button"
                      title={hc.name}
                      aria-label={`Highlight ${hc.name}`}
                      onClick={() => updateItem(selected.id, { highlightColor: hc.hex })}
                      className="h-4 w-4 rounded-full border border-[#3e271a]/40"
                      style={{ backgroundColor: hc.hex }}
                    />
                  ))}
                </div>
              )}
              <button
                type="button"
                aria-pressed={Boolean(selected.underline)}
                onClick={() => updateItem(selected.id, { underline: !selected.underline })}
                className={`mb-btn !px-2 !py-0.5 !text-[11px] ${selected.underline ? "mb-btn-active" : ""}`}
              >
                Underline
              </button>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-1">
            <div className="flex flex-wrap items-center gap-1">
              <button type="button" onClick={() => updateItem(selected.id, { scale: Math.max(0.6, +(selected.scale - 0.15).toFixed(2)) })} className="mb-btn !px-2 !py-0.5 !text-[11px]">
                −
              </button>
              <button type="button" onClick={() => updateItem(selected.id, { scale: Math.min(2, +(selected.scale + 0.15).toFixed(2)) })} className="mb-btn !px-2 !py-0.5 !text-[11px]">
                +
              </button>
              <button type="button" onClick={() => updateItem(selected.id, { rotation: selected.rotation - 6 })} className="mb-btn !px-2 !py-0.5 !text-[11px]">
                ↺
              </button>
              <button type="button" onClick={() => updateItem(selected.id, { rotation: selected.rotation + 6 })} className="mb-btn !px-2 !py-0.5 !text-[11px]">
                ↻
              </button>
              <button type="button" onClick={() => updateItem(selected.id, { z: selected.z + 1 })} className="mb-btn !px-2 !py-0.5 !text-[11px]">
                Front
              </button>
              <button type="button" onClick={() => updateItem(selected.id, { z: Math.max(1, selected.z - 1) })} className="mb-btn !px-2 !py-0.5 !text-[11px]">
                Back
              </button>
            </div>
            <button type="button" onClick={removeSelected} className="text-[#8f3d24] underline">
              Remove
            </button>
          </div>
        </div>
      ) : (
        <p className="text-[11px] italic text-[#5e4736]">
          {statusMsg || "Autosaved · Export 1080×1350 PNG or multi-board Carousel."}
        </p>
      )}

      {/* Phone bottom swipeable toolbar */}
      <div className="flex gap-1.5 overflow-x-auto whitespace-nowrap border-t border-[#3e271a]/25 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:hidden">
        <button type="button" onClick={() => setShowTemplates((v) => !v)} className={`mb-btn shrink-0 !px-2.5 !py-1 !text-[11.5px] ${showTemplates ? "mb-btn-active" : ""}`}>
          Templates
        </button>
        <button type="button" onClick={() => setShowRightsPrompt(true)} className="mb-btn shrink-0 !px-2.5 !py-1 !text-[11.5px]">
          Add photo
        </button>
        <button type="button" onClick={() => setShowTextAdd("trope")} className="mb-btn shrink-0 !px-2.5 !py-1 !text-[11.5px]">
          Trope
        </button>
        <button type="button" onClick={() => setShowTextAdd("cutout")} className="mb-btn shrink-0 !px-2.5 !py-1 !text-[11.5px]">
          Cutouts
        </button>
        <button type="button" onClick={() => setShowStickers((v) => !v)} className="mb-btn shrink-0 !px-2.5 !py-1 !text-[11.5px]">
          Stickers
        </button>
        <button type="button" onClick={() => setShowTextAdd("text")} className="mb-btn shrink-0 !px-2.5 !py-1 !text-[11.5px]">
          Text
        </button>
        <button type="button" onClick={() => setPenActive((v) => !v)} className={`mb-btn shrink-0 !px-2.5 !py-1 !text-[11.5px] ${penActive ? "mb-btn-active" : ""}`}>
          Doodle
        </button>
        <button type="button" onClick={() => setShowThemes((v) => !v)} className="mb-btn shrink-0 !px-2.5 !py-1 !text-[11.5px]">
          Themes
        </button>
        <button type="button" onClick={handleShuffle} className="mb-btn shrink-0 !px-2.5 !py-1 !text-[11.5px]">
          Shuffle
        </button>
        <button type="button" onClick={handleUndo} disabled={history.length === 0} className="mb-btn shrink-0 !px-2.5 !py-1 !text-[11.5px] disabled:opacity-40">
          Undo
        </button>
        <button type="button" onClick={handleExportSingle} className="mb-btn mb-btn-active shrink-0 !px-2.5 !py-1 !text-[11.5px]">
          Export
        </button>
      </div>
    </div>
  );
}
