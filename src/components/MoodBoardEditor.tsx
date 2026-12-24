"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Palette,
  Quote,
  RotateCw,
  Save,
  Send,
  ShieldCheck,
  Smile,
  Trash2,
  Type,
} from "lucide-react";
import type {
  CanvasData,
  CanvasElement,
  MoodBoard,
  TemplateId,
} from "@/lib/types";
import { BOARD_TEMPLATES, STICKER_LIBRARY, isHexDark } from "@/lib/templates";
import { useInkmood } from "./InkmoodProvider";

export function MoodBoardEditor({
  existingBoard,
  initialBookKey,
}: {
  existingBoard?: MoodBoard;
  initialBookKey?: string | null;
}) {
  const router = useRouter();
  const { books, currentUser, saveBoard, showToast } = useInkmood();

  const initialBook = useMemo(() => {
    if (existingBoard?.book_id) {
      return books.find((b) => b.id === existingBoard.book_id) ?? null;
    }
    if (initialBookKey) {
      return books.find((b) => b.open_library_key === initialBookKey) ?? null;
    }
    if (currentUser?.current_book_id) {
      return books.find((b) => b.id === currentUser.current_book_id) ?? null;
    }
    return books[0] ?? null;
  }, [existingBoard, initialBookKey, currentUser, books]);

  const defaultTemplate = BOARD_TEMPLATES[0];
  const [title, setTitle] = useState(existingBoard?.title || "");
  const [caption, setCaption] = useState(existingBoard?.caption || "");
  const [bookId, setBookId] = useState<string>(initialBook?.id || "");
  const [templateId, setTemplateId] = useState<TemplateId>(
    existingBoard?.template_id || defaultTemplate.id
  );
  const [canvas, setCanvas] = useState<CanvasData>(
    existingBoard?.canvas_json
      ? structuredClone(existingBoard.canvas_json)
      : structuredClone(defaultTemplate.canvas)
  );
  const [spoilerPct, setSpoilerPct] = useState<number>(
    existingBoard?.spoiler_progress_pct ?? 0
  );
  const [rightsConfirmed, setRightsConfirmed] = useState<boolean>(
    existingBoard?.rights_confirmed ?? false
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    canvas.elements[0]?.id ?? null
  );
  const [showStickers, setShowStickers] = useState(false);

  const canvasRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragState = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const selected = useMemo(
    () => canvas.elements.find((e) => e.id === selectedId) ?? null,
    [canvas.elements, selectedId]
  );

  const hasUploadedImage = canvas.elements.some((e) => e.type === "image");

  const extractedPalette = useMemo(() => {
    const colors = [canvas.background];
    canvas.elements.forEach((el) => {
      if (el.type === "swatch" && el.color && !colors.includes(el.color)) {
        colors.push(el.color);
      }
    });
    if (colors.length < 3) {
      const tpl = BOARD_TEMPLATES.find((t) => t.id === templateId);
      tpl?.palette.forEach((c) => {
        if (!colors.includes(c)) colors.push(c);
      });
    }
    return colors.slice(0, 5);
  }, [canvas.background, canvas.elements, templateId]);

  const applyTemplate = (id: TemplateId) => {
    setTemplateId(id);
    if (id === "blank") {
      const blank: CanvasData = {
        background: "#FAF6F0",
        backgroundPattern: "paper",
        width: 600,
        height: 750,
        elements: [],
      };
      setCanvas(blank);
      setSelectedId(null);
      return;
    }
    const tpl = BOARD_TEMPLATES.find((t) => t.id === id);
    if (tpl) {
      const cloned = structuredClone(tpl.canvas);
      setCanvas(cloned);
      setSelectedId(cloned.elements[0]?.id ?? null);
      showToast(`Applied ${tpl.name} template.`);
    }
  };

  const addElement = (el: Omit<CanvasElement, "id" | "zIndex">) => {
    const maxZ = canvas.elements.reduce((m, e) => Math.max(m, e.zIndex), 0);
    const next: CanvasElement = {
      ...el,
      id: `el-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      zIndex: maxZ + 1,
    };
    setCanvas((prev) => ({ ...prev, elements: [...prev.elements, next] }));
    setSelectedId(next.id);
  };

  const updateSelected = (patch: Partial<CanvasElement>) => {
    if (!selectedId) return;
    setCanvas((prev) => ({
      ...prev,
      elements: prev.elements.map((e) =>
        e.id === selectedId ? { ...e, ...patch } : e
      ),
    }));
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    setCanvas((prev) => ({
      ...prev,
      elements: prev.elements.filter((e) => e.id !== selectedId),
    }));
    setSelectedId(null);
  };

  const shiftLayer = (delta: number) => {
    if (!selectedId) return;
    setCanvas((prev) => ({
      ...prev,
      elements: prev.elements.map((e) =>
        e.id === selectedId ? { ...e, zIndex: Math.max(1, e.zIndex + delta) } : e
      ),
    }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Please choose an image file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const src = reader.result as string;
      addElement({
        type: "image",
        x: 15,
        y: 15,
        width: 52,
        height: 36,
        rotation: -1,
        src,
        label: file.name,
        borderRadius: 12,
      });
      showToast("Image added! Remember to confirm upload rights before publishing.");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // Drag handlers (mouse & touch via Pointer Events)
  const onPointerDownElement = (
    e: React.PointerEvent,
    el: CanvasElement
  ) => {
    e.stopPropagation();
    setSelectedId(el.id);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragState.current = {
      id: el.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: el.x,
      origY: el.y,
    };
  };

  const onPointerMoveCanvas = (e: React.PointerEvent) => {
    if (!dragState.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const dxPct = ((e.clientX - dragState.current.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - dragState.current.startY) / rect.height) * 100;
    const id = dragState.current.id;
    const nextX = Math.max(-20, Math.min(92, dragState.current.origX + dxPct));
    const nextY = Math.max(-10, Math.min(92, dragState.current.origY + dyPct));
    setCanvas((prev) => ({
      ...prev,
      elements: prev.elements.map((el) =>
        el.id === id ? { ...el, x: nextX, y: nextY } : el
      ),
    }));
  };

  const onPointerUpCanvas = () => {
    dragState.current = null;
  };

  const handlePersist = (status: "draft" | "published") => {
    if (status === "published" && hasUploadedImage && !rightsConfirmed) {
      showToast("Please confirm you have the right to upload your images.");
      return;
    }
    const cleanTitle = title.trim() || "Untitled Mood Board";
    const selectedBook = books.find((b) => b.id === bookId);
    const saved = saveBoard({
      id: existingBoard?.id,
      book_id: bookId || null,
      title: cleanTitle,
      caption: caption.trim(),
      template_id: templateId,
      canvas_json: canvas,
      palette: extractedPalette,
      preview_url: null,
      spoiler_progress_pct: spoilerPct,
      spoiler_page: selectedBook?.total_pages
        ? Math.round((spoilerPct / 100) * selectedBook.total_pages)
        : null,
      rights_confirmed: rightsConfirmed || !hasUploadedImage,
      status,
      published_at:
        status === "published" ? existingBoard?.published_at || new Date().toISOString() : null,
    });
    if (status === "published") {
      router.push(`/boards/${saved.id}`);
    }
  };

  const patternClass =
    canvas.backgroundPattern === "paper"
      ? "canvas-pattern-paper"
      : canvas.backgroundPattern === "dots"
      ? "canvas-pattern-dots"
      : canvas.backgroundPattern === "grid"
      ? "canvas-pattern-grid"
      : "";

  const sortedElements = [...canvas.elements].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono-note text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
            Mood Board Studio
          </p>
          <h1 className="font-serif-display text-3xl font-semibold tracking-tight">
            {existingBoard ? "Edit mood board" : "Craft a mood board"}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handlePersist("draft")}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold hover:bg-[var(--surface)]"
          >
            <Save className="h-3.5 w-3.5" />
            Save draft
          </button>
          <button
            type="button"
            onClick={() => handlePersist("published")}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--accent-ink)] shadow-sm hover:bg-[var(--accent-hover)]"
          >
            <Send className="h-3.5 w-3.5" />
            Publish board
          </button>
        </div>
      </div>

      {/* Starter Templates Strip */}
      <section className="space-y-2">
        <span className="text-xs font-semibold text-[var(--ink-muted)]">
          Starter templates
        </span>
        <div className="flex gap-2.5 overflow-x-auto pb-2">
          {BOARD_TEMPLATES.map((tpl) => {
            const active = templateId === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl.id)}
                className={`shrink-0 rounded-2xl border px-3.5 py-2.5 text-left transition ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                    : "border-[var(--border)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="mb-1.5 flex items-center gap-1">
                  {tpl.palette.slice(0, 4).map((hex) => (
                    <span
                      key={hex}
                      className="h-3 w-3 rounded-full border border-black/15"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <p className="font-serif-display text-sm font-semibold leading-tight">
                  {tpl.name}
                </p>
                <p className="text-[10px] text-[var(--ink-muted)]">
                  {tpl.tagline}
                </p>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => applyTemplate("blank")}
            className={`shrink-0 rounded-2xl border px-4 py-2.5 text-left transition ${
              templateId === "blank"
                ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                : "border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]"
            }`}
          >
            <p className="font-serif-display text-sm font-semibold">Blank</p>
            <p className="text-[10px] text-[var(--ink-muted)]">
              Start from scratch
            </p>
          </button>
        </div>
      </section>

      {/* Main Editor Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        {/* Canvas Workspace */}
        <div className="space-y-3">
          {/* Add Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-1.5 sm:flex-nowrap">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold hover:bg-[var(--surface)]"
            >
              <ImagePlus className="h-4 w-4 text-[var(--accent)]" />
              Image
            </button>
            <button
              type="button"
              onClick={() =>
                addElement({
                  type: "text",
                  x: 15,
                  y: 12,
                  width: 70,
                  height: 12,
                  rotation: 0,
                  content: "Chapter title",
                  color: isHexDark(canvas.background) ? "#EFE6D8" : "#1F1B18",
                  fontSize: 30,
                  fontFamily: "serif",
                  align: "center",
                })
              }
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold hover:bg-[var(--surface)]"
            >
              <Type className="h-4 w-4 text-[var(--accent)]" />
              Text
            </button>
            <button
              type="button"
              onClick={() =>
                addElement({
                  type: "quote",
                  x: 14,
                  y: 35,
                  width: 72,
                  height: 22,
                  rotation: -1,
                  content: "Add a line that stayed with you.",
                  author: "Page note",
                  color: isHexDark(canvas.background) ? "#EFE6D8" : "#1F1B18",
                  bgColor: isHexDark(canvas.background) ? "#2F2823" : "#F2ECE3",
                  fontSize: 17,
                  fontFamily: "serif",
                  align: "left",
                })
              }
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold hover:bg-[var(--surface)]"
            >
              <Quote className="h-4 w-4 text-[var(--accent)]" />
              Quote
            </button>
            <button
              type="button"
              onClick={() =>
                addElement({
                  type: "swatch",
                  x: 20,
                  y: 65,
                  width: 24,
                  height: 12,
                  rotation: 0,
                  color: "#9C4A32",
                  label: "Terracotta",
                })
              }
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold hover:bg-[var(--surface)]"
            >
              <Palette className="h-4 w-4 text-[var(--accent)]" />
              Swatch
            </button>
            <button
              type="button"
              onClick={() => setShowStickers((s) => !s)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold ${
                showStickers
                  ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "hover:bg-[var(--surface)]"
              }`}
            >
              <Smile className="h-4 w-4 text-[var(--accent)]" />
              Sticker
            </button>
          </div>

          {showStickers && (
            <div className="flex flex-wrap gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3">
              {STICKER_LIBRARY.filter((s) => s.id !== "wax-seal").map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    addElement({
                      type: "sticker",
                      x: 40,
                      y: 42,
                      width: 16,
                      height: 12,
                      rotation: 0,
                      content: s.emoji,
                    });
                    setShowStickers(false);
                  }}
                  title={s.label}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xl transition hover:scale-110"
                >
                  {s.emoji}
                </button>
              ))}
            </div>
          )}

          {/* Interactive Drag Canvas */}
          <div className="mx-auto max-w-[520px]">
            <div
              ref={canvasRef}
              onPointerMove={onPointerMoveCanvas}
              onPointerUp={onPointerUpCanvas}
              onPointerCancel={onPointerUpCanvas}
              onClick={() => setSelectedId(null)}
              className={`relative aspect-[4/5] w-full touch-none overflow-hidden rounded-3xl border border-[var(--border-strong)] shadow-[var(--shadow-card)] select-none ${patternClass}`}
              style={{ backgroundColor: canvas.background }}
            >
              {sortedElements.map((el) => {
                const isSelected = el.id === selectedId;
                const fontFamilyClass =
                  el.fontFamily === "mono"
                    ? "font-mono-note"
                    : el.fontFamily === "sans"
                    ? ""
                    : "font-serif-display";

                return (
                  <div
                    key={el.id}
                    onPointerDown={(e) => onPointerDownElement(e, el)}
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      position: "absolute",
                      left: `${el.x}%`,
                      top: `${el.y}%`,
                      width: `${el.width}%`,
                      height: `${el.height}%`,
                      transform: `rotate(${el.rotation || 0}deg)`,
                      zIndex: el.zIndex,
                    }}
                    className={`cursor-grab active:cursor-grabbing ${
                      isSelected
                        ? "ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-transparent"
                        : "hover:ring-1 hover:ring-[var(--accent)]/60"
                    }`}
                  >
                    {el.type === "image" && el.src && (
                      <div
                        className="h-full w-full overflow-hidden shadow-md"
                        style={{ borderRadius: el.borderRadius ?? 10 }}
                      >
                        <img
                          src={el.src}
                          alt={el.label || "Uploaded"}
                          className="h-full w-full object-cover"
                          draggable={false}
                        />
                      </div>
                    )}

                    {el.type === "swatch" && (
                      <div className="flex h-full w-full flex-col overflow-hidden rounded-lg border border-black/15 shadow-sm">
                        <div
                          className="flex-1"
                          style={{ backgroundColor: el.color || "#9C4A32" }}
                        />
                        {el.label && (
                          <div className="truncate bg-white/90 px-1.5 py-0.5 text-center text-[9px] font-medium uppercase tracking-wider text-neutral-800">
                            {el.label}
                          </div>
                        )}
                      </div>
                    )}

                    {el.type === "quote" && (
                      <div
                        style={{
                          backgroundColor: el.bgColor || "rgba(255,255,255,0.8)",
                          color: el.color || "#1F1B18",
                        }}
                        className={`flex h-full w-full flex-col justify-center rounded-xl border border-black/10 px-3.5 py-2.5 shadow-sm ${
                          el.align === "center"
                            ? "text-center"
                            : el.align === "right"
                            ? "text-right"
                            : "text-left"
                        }`}
                      >
                        <p
                          className={`leading-snug italic ${fontFamilyClass}`}
                          style={{
                            fontSize: `clamp(11px, ${(el.fontSize || 17) * 0.14}vw + 6px, ${el.fontSize || 17}px)`,
                          }}
                        >
                          “{el.content}”
                        </p>
                        {el.author && (
                          <span className="mt-1 text-[10px] uppercase tracking-[0.14em] opacity-70">
                            — {el.author}
                          </span>
                        )}
                      </div>
                    )}

                    {el.type === "sticker" && (
                      <div className="flex h-full w-full items-center justify-center">
                        <span className="text-[clamp(26px,4.5vw,44px)] leading-none">
                          {el.content}
                        </span>
                      </div>
                    )}

                    {el.type === "text" && (
                      <div
                        style={{ color: el.color || "#1F1B18" }}
                        className={`flex h-full w-full items-center whitespace-pre-line ${fontFamilyClass} ${
                          el.align === "center"
                            ? "justify-center text-center"
                            : el.align === "right"
                            ? "justify-end text-right"
                            : "justify-start text-left"
                        }`}
                      >
                        <span
                          className="font-semibold leading-[1.08]"
                          style={{
                            fontSize: `clamp(11px, ${(el.fontSize || 28) * 0.14}vw + 6px, ${el.fontSize || 28}px)`,
                          }}
                        >
                          {el.content}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}

              {canvas.elements.length === 0 && (
                <div className="flex h-full items-center justify-center p-8 text-center text-sm text-[var(--ink-faint)]">
                  Tap Image, Text, Quote, Swatch, or Sticker above to start building your board.
                </div>
              )}
            </div>
            <p className="mt-2 text-center text-[11px] text-[var(--ink-faint)]">
              Drag any item to reposition · Tap to resize, rotate, or change layers
            </p>
          </div>
        </div>

        {/* Right Inspector & Details Panel */}
        <aside className="space-y-4">
          {/* Selected Element Inspector */}
          {selected && (
            <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                  Selected {selected.type}
                </h2>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => shiftLayer(-1)}
                    title="Send backward"
                    className="rounded-lg p-1.5 hover:bg-[var(--surface)]"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftLayer(1)}
                    title="Bring forward"
                    className="rounded-lg p-1.5 hover:bg-[var(--surface)]"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={deleteSelected}
                    title="Delete item"
                    className="rounded-lg p-1.5 text-[var(--danger)] hover:bg-[var(--surface)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {(selected.type === "text" || selected.type === "quote") && (
                <>
                  <textarea
                    value={selected.content || ""}
                    onChange={(e) => updateSelected({ content: e.target.value })}
                    rows={2}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                  {selected.type === "quote" && (
                    <input
                      value={selected.author || ""}
                      onChange={(e) => updateSelected({ author: e.target.value })}
                      placeholder="Attribution / page note"
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none"
                    />
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-[11px] text-[var(--ink-muted)]">
                      Font
                      <select
                        value={selected.fontFamily || "serif"}
                        onChange={(e) =>
                          updateSelected({
                            fontFamily: e.target.value as CanvasElement["fontFamily"],
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1.5 text-xs"
                      >
                        <option value="serif">Serif</option>
                        <option value="sans">Sans</option>
                        <option value="mono">Mono</option>
                      </select>
                    </label>
                    <label className="text-[11px] text-[var(--ink-muted)]">
                      Align
                      <select
                        value={selected.align || "left"}
                        onChange={(e) =>
                          updateSelected({
                            align: e.target.value as CanvasElement["align"],
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1.5 text-xs"
                      >
                        <option value="left">Left</option>
                        <option value="center">Center</option>
                        <option value="right">Right</option>
                      </select>
                    </label>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                      Text
                      <input
                        type="color"
                        value={selected.color || "#1F1B18"}
                        onChange={(e) => updateSelected({ color: e.target.value })}
                        className="h-7 w-7 cursor-pointer rounded border border-[var(--border)]"
                      />
                    </label>
                    {selected.type === "quote" && (
                      <label className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                        Card
                        <input
                          type="color"
                          value={selected.bgColor || "#F2ECE3"}
                          onChange={(e) =>
                            updateSelected({ bgColor: e.target.value })
                          }
                          className="h-7 w-7 cursor-pointer rounded border border-[var(--border)]"
                        />
                      </label>
                    )}
                    <label className="flex-1 text-[11px] text-[var(--ink-muted)]">
                      Size
                      <input
                        type="range"
                        min={12}
                        max={48}
                        value={selected.fontSize || 20}
                        onChange={(e) =>
                          updateSelected({ fontSize: Number(e.target.value) })
                        }
                        className="w-full accent-[var(--accent)]"
                      />
                    </label>
                  </div>
                </>
              )}

              {selected.type === "swatch" && (
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={selected.color || "#9C4A32"}
                    onChange={(e) => updateSelected({ color: e.target.value })}
                    className="h-9 w-12 cursor-pointer rounded border border-[var(--border)]"
                  />
                  <input
                    value={selected.label || ""}
                    onChange={(e) => updateSelected({ label: e.target.value })}
                    placeholder="Swatch label"
                    className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs"
                  />
                </div>
              )}

              {/* Resize & Rotate */}
              <div className="space-y-2 border-t border-[var(--border)] pt-2.5">
                <label className="block text-[11px] text-[var(--ink-muted)]">
                  Width ({Math.round(selected.width)}%)
                  <input
                    type="range"
                    min={10}
                    max={95}
                    value={selected.width}
                    onChange={(e) =>
                      updateSelected({ width: Number(e.target.value) })
                    }
                    className="w-full accent-[var(--accent)]"
                  />
                </label>
                <label className="block text-[11px] text-[var(--ink-muted)]">
                  Height ({Math.round(selected.height)}%)
                  <input
                    type="range"
                    min={6}
                    max={85}
                    value={selected.height}
                    onChange={(e) =>
                      updateSelected({ height: Number(e.target.value) })
                    }
                    className="w-full accent-[var(--accent)]"
                  />
                </label>
                <label className="flex items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                  <RotateCw className="h-3.5 w-3.5" />
                  Rotate ({Math.round(selected.rotation)}°)
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    value={selected.rotation}
                    onChange={(e) =>
                      updateSelected({ rotation: Number(e.target.value) })
                    }
                    className="flex-1 accent-[var(--accent)]"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Canvas Background & Palette */}
          <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              Paper &amp; Palette
            </h2>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                Background
                <input
                  type="color"
                  value={canvas.background}
                  onChange={(e) =>
                    setCanvas((prev) => ({ ...prev, background: e.target.value }))
                  }
                  className="h-7 w-9 cursor-pointer rounded border border-[var(--border)]"
                />
              </label>
              <select
                value={canvas.backgroundPattern || "paper"}
                onChange={(e) =>
                  setCanvas((prev) => ({
                    ...prev,
                    backgroundPattern: e.target.value as CanvasData["backgroundPattern"],
                  }))
                }
                className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
              >
                <option value="none">Smooth</option>
                <option value="paper">Paper grain</option>
                <option value="dots">Dot grid</option>
                <option value="grid">Fine grid</option>
              </select>
            </div>
            <div className="flex items-center gap-1.5 pt-1">
              {extractedPalette.map((hex, i) => (
                <span
                  key={`${hex}-${i}`}
                  title={hex}
                  className="h-6 w-6 rounded-full border border-black/15"
                  style={{ backgroundColor: hex }}
                />
              ))}
              <span className="ml-2 text-[11px] text-[var(--ink-faint)]">
                Usable as profile theme
              </span>
            </div>
          </div>

          {/* Post Details */}
          <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              Board Details
            </h2>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                Title
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Autumn Term in Vermont"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                Book tag
              </label>
              <select
                value={bookId}
                onChange={(e) => setBookId(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              >
                <option value="">No book tagged</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} — {b.author}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                Caption
              </label>
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                rows={3}
                placeholder="What mood or chapter inspired this?"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs text-[var(--ink-muted)]">
                <span>Spoiler progress marker</span>
                <span className="font-mono-note font-semibold text-[var(--accent)]">
                  {spoilerPct === 0 ? "Spoiler-free" : `${spoilerPct}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={spoilerPct}
                onChange={(e) => setSpoilerPct(Number(e.target.value))}
                className="w-full accent-[var(--accent)]"
              />
            </div>

            {/* Required rights confirmation for image uploads */}
            <label className="flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 p-3 text-xs leading-snug text-[var(--ink-muted)]">
              <input
                type="checkbox"
                checked={rightsConfirmed}
                onChange={(e) => setRightsConfirmed(e.target.checked)}
                className="mt-0.5 accent-[var(--accent)]"
              />
              <span>
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--ink)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Image rights confirmation
                </span>{" "}
                I confirm I have the right to upload and share any images on this mood board.
              </span>
            </label>
          </div>
        </aside>
      </div>
    </div>
  );
}
