"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, Download, ImagePlus, Maximize2, Trash2, X } from "lucide-react";
import type {
  AestheticFilter,
  AestheticTile,
  CharacterAesthetic,
  CharacterRecord,
} from "@/lib/library-store";
import { loadBoardImage, saveBoardImage } from "@/lib/moodboard-db";
import { BRAND_SLUG } from "@/lib/brand";

const stopFlip = (e: React.SyntheticEvent) => e.stopPropagation();

const FILTERS: Array<{ id: AestheticFilter; label: string; css: string }> = [
  { id: "none", label: "Original", css: "none" },
  { id: "dark_red", label: "Dark Red", css: "sepia(0.45) hue-rotate(-36deg) saturate(1.55) brightness(0.86) contrast(1.08)" },
  { id: "sepia", label: "Sepia", css: "sepia(0.82) contrast(1.04) brightness(0.95)" },
  { id: "bw", label: "Black and White", css: "grayscale(1) contrast(1.12)" },
  { id: "candlelight", label: "Candlelight", css: "sepia(0.38) saturate(1.22) brightness(1.06) contrast(1.05)" },
];

const PUBLIC_DOMAIN_CHOICES = [
  {
    src: "/editorial/christmas-carol-fezziwig.jpg",
    label: "John Leech (1843) · Public Domain",
  },
  {
    src: "/maps/hp-map.png",
    label: "Vintage Map Engraving · Local asset",
  },
  {
    src: "/library.jpg",
    label: "Classic Library Shelves · Licensed photo",
  },
];

function getFilterCss(id: AestheticFilter): string {
  return FILTERS.find((f) => f.id === id)?.css || "none";
}

function emptyTiles(): Array<AestheticTile | null> {
  return Array.from({ length: 8 }, () => null);
}

// Convert outer tile index (0..7) into 3x3 grid slot index (0..8 skipping 4=centre)
function outerToGridSlot(outerIdx: number): number {
  return outerIdx < 4 ? outerIdx : outerIdx + 1;
}

export function CharacterAestheticBuilder({
  character,
  onSaveAesthetic,
  onDeleteAesthetic,
  onClose,
}: {
  character: CharacterRecord;
  onSaveAesthetic: (entry: CharacterAesthetic) => void;
  onDeleteAesthetic: (id: string) => void;
  onClose: () => void;
}) {
  const [view, setView] = useState<"create" | "gallery">(
    (character.aesthetics || []).length > 0 ? "gallery" : "create"
  );
  const [centreText, setCentreText] = useState(character.name);
  const [centreTheme, setCentreTheme] = useState<"cream" | "dark_red">("cream");
  const [filter, setFilter] = useState<AestheticFilter>("sepia");
  const [creatorName, setCreatorName] = useState("");
  const [tiles, setTiles] = useState<Array<AestheticTile | null>>(emptyTiles);
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [editingTileIdx, setEditingTileIdx] = useState<number | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [swapSourceIdx, setSwapSourceIdx] = useState<number | null>(null);
  const [rightsOk, setRightsOk] = useState(false);
  const [fullscreenItem, setFullscreenItem] = useState<CharacterAesthetic | null>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Load any IndexedDB images referenced by saved aesthetics
  useEffect(() => {
    const keys = new Set<string>();
    (character.aesthetics || []).forEach((a) => {
      a.tiles.forEach((t) => {
        if (t && !t.isStatic) keys.add(t.imageKey);
      });
    });
    keys.forEach(async (k) => {
      const url = await loadBoardImage(k);
      if (url) setImageUrls((prev) => ({ ...prev, [k]: url }));
    });
  }, [character.aesthetics]);

  const resolveTileUrl = (t: AestheticTile | null): string | null => {
    if (!t) return null;
    if (t.isStatic) return t.imageKey;
    return imageUrls[t.imageKey] || null;
  };

  const swapTiles = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    setTiles((prev) => {
      const next = [...prev];
      [next[fromIdx], next[toIdx]] = [next[toIdx], next[fromIdx]];
      return next;
    });
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || editingTileIdx === null) return;
    if (!rightsOk) {
      alert("Please confirm you have the right to use this image before uploading.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      const key = `ca-${character.id}-${Date.now()}-${editingTileIdx}`;
      await saveBoardImage(key, dataUrl);
      setImageUrls((prev) => ({ ...prev, [key]: dataUrl }));
      setTiles((prev) =>
        prev.map((t, i) =>
          i === editingTileIdx
            ? {
                imageKey: key,
                isStatic: false,
                sourceLabel: "Uploaded image",
                zoom: 1,
                offsetX: 0,
                offsetY: 0,
              }
            : t
        )
      );
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const choosePublicDomain = (src: string, label: string) => {
    if (editingTileIdx === null) return;
    setTiles((prev) =>
      prev.map((t, i) =>
        i === editingTileIdx
          ? {
              imageKey: src,
              isStatic: true,
              sourceLabel: label,
              zoom: 1,
              offsetX: 0,
              offsetY: 0,
            }
          : t
      )
    );
  };

  const updateEditingTile = (patch: Partial<AestheticTile>) => {
    if (editingTileIdx === null) return;
    setTiles((prev) =>
      prev.map((t, i) => (i === editingTileIdx && t ? { ...t, ...patch } : t))
    );
  };

  const handleSave = () => {
    const entry: CharacterAesthetic = {
      id: `aes-${Date.now()}`,
      creatorName: creatorName.trim() || "Reader",
      centreText: centreText.trim() || character.name,
      centreTheme,
      filter,
      tiles,
      createdAt: new Date().toISOString(),
    };
    onSaveAesthetic(entry);
    setView("gallery");
    setExportStatus("Saved to gallery.");
    setTimeout(() => setExportStatus(null), 2400);
  };

  // Export exact 1080x1080 or 1080x1350 PNG
  const exportPng = async (
    entry: CharacterAesthetic,
    width: number,
    height: number
  ) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const gap = 4;
    const cellW = (width - gap * 2) / 3;
    const cellH = (height - gap * 2) / 3;
    ctx.fillStyle = "#261810";
    ctx.fillRect(0, 0, width, height);

    const filterCss = getFilterCss(entry.filter);

    for (let slot = 0; slot < 9; slot++) {
      const col = slot % 3;
      const row = Math.floor(slot / 3);
      const x = col * (cellW + gap);
      const y = row * (cellH + gap);

      if (slot === 4) {
        // Centre tile
        ctx.fillStyle = entry.centreTheme === "dark_red" ? "#6b2d38" : "#f5ebd6";
        ctx.fillRect(x, y, cellW, cellH);
        ctx.strokeStyle =
          entry.centreTheme === "dark_red" ? "#d4b078" : "rgba(107,45,56,0.45)";
        ctx.lineWidth = 4;
        ctx.strokeRect(x + 16, y + 16, cellW - 32, cellH - 32);

        ctx.fillStyle = entry.centreTheme === "dark_red" ? "#f7ebd2" : "#24160e";
        ctx.font = `600 ${Math.round(cellW * 0.11)}px Georgia, serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const words = entry.centreText.split(/\s+/);
        const lines: string[] = [];
        let line = "";
        for (const w of words) {
          const test = line ? `${line} ${w}` : w;
          if (ctx.measureText(test).width > cellW - 56 && line) {
            lines.push(line);
            line = w;
          } else {
            line = test;
          }
        }
        if (line) lines.push(line);
        const lineH = Math.round(cellW * 0.14);
        const startY = y + cellH / 2 - ((lines.length - 1) * lineH) / 2;
        lines.forEach((ln, idx) => ctx.fillText(ln, x + cellW / 2, startY + idx * lineH));
        continue;
      }

      const outerIdx = slot < 4 ? slot : slot - 1;
      const tile = entry.tiles[outerIdx];
      const url = tile
        ? tile.isStatic
          ? tile.imageKey
          : imageUrls[tile.imageKey] || (await loadBoardImage(tile.imageKey))
        : null;

      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, cellW, cellH);
      ctx.clip();
      ctx.fillStyle = "#3e271a";
      ctx.fillRect(x, y, cellW, cellH);

      if (tile && url) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = url;
        await new Promise((res) => {
          img.onload = res;
          img.onerror = res;
        });
        if (img.naturalWidth > 0) {
          ctx.filter = filterCss;
          const imgRatio = img.naturalWidth / img.naturalHeight;
          const cellRatio = cellW / cellH;
          let drawW = cellW;
          let drawH = cellH;
          if (imgRatio > cellRatio) {
            drawH = cellH * tile.zoom;
            drawW = drawH * imgRatio;
          } else {
            drawW = cellW * tile.zoom;
            drawH = drawW / imgRatio;
          }
          const dx = x + (cellW - drawW) / 2 + (tile.offsetX / 100) * cellW;
          const dy = y + (cellH - drawH) / 2 + (tile.offsetY / 100) * cellH;
          ctx.drawImage(img, dx, dy, drawW, drawH);
        }
      }
      ctx.restore();
    }

    const link = document.createElement("a");
    link.download = `${BRAND_SLUG}-${character.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${width}x${height}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    setExportStatus(`Downloaded ${width}×${height} PNG.`);
    setTimeout(() => setExportStatus(null), 2400);
  };

  const renderGridPreview = (entry: CharacterAesthetic, interactive: boolean) => {
    const cssFilter = getFilterCss(entry.filter);
    return (
      <div className="grid aspect-square w-full grid-cols-3 grid-rows-3 gap-[2px] bg-[#261810] p-[2px]">
        {Array.from({ length: 9 }, (_, slot) => {
          if (slot === 4) {
            return (
              <div
                key="centre"
                className={`flex flex-col items-center justify-center p-2 text-center ${
                  entry.centreTheme === "dark_red"
                    ? "bg-[#6b2d38] text-[#f7ebd2]"
                    : "bg-[#f5ebd6] text-[#24160e]"
                }`}
              >
                <div
                  className={`flex h-full w-full items-center justify-center border p-1 ${
                    entry.centreTheme === "dark_red"
                      ? "border-[#d4b078]/65"
                      : "border-[#6b2d38]/40"
                  }`}
                >
                  <span className="line-clamp-3 font-serif text-[clamp(11px,1.5vw,15px)] font-semibold leading-tight">
                    {entry.centreText}
                  </span>
                </div>
              </div>
            );
          }

          const outerIdx = slot < 4 ? slot : slot - 1;
          const tile = entry.tiles[outerIdx];
          const url = resolveTileUrl(tile);
          const isEditing = interactive && editingTileIdx === outerIdx;
          const isSwapSrc = interactive && swapSourceIdx === outerIdx;

          return (
            <div
              key={slot}
              draggable={interactive}
              onDragStart={() => interactive && setDragIdx(outerIdx)}
              onDragOver={(e) => interactive && e.preventDefault()}
              onDrop={() => {
                if (interactive && dragIdx !== null) {
                  swapTiles(dragIdx, outerIdx);
                  setDragIdx(null);
                }
              }}
              onClick={() => {
                if (!interactive) return;
                if (swapSourceIdx !== null) {
                  swapTiles(swapSourceIdx, outerIdx);
                  setSwapSourceIdx(null);
                } else {
                  setEditingTileIdx(outerIdx);
                }
              }}
              className={`relative overflow-hidden bg-[#3e271a] ${
                interactive ? "cursor-pointer" : ""
              } ${isEditing ? "ring-2 ring-[#f2cf83]" : ""} ${
                isSwapSrc ? "ring-2 ring-[#c28e97]" : ""
              }`}
            >
              {tile && url ? (
                <img
                  src={url}
                  alt={`Aesthetic tile ${outerIdx + 1}`}
                  draggable={false}
                  style={{
                    filter: cssFilter,
                    transform: `translate(${tile.offsetX}%, ${tile.offsetY}%) scale(${tile.zoom})`,
                  }}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[11px] text-[#dfccb0]/75">
                  {interactive ? "+ Tile" : ""}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const editingTile = editingTileIdx !== null ? tiles[editingTileIdx] : null;
  const savedList = character.aesthetics || [];

  const liveDraft: CharacterAesthetic = {
    id: "draft",
    creatorName: creatorName || "Reader",
    centreText: centreText || character.name,
    centreTheme,
    filter,
    tiles,
    createdAt: "",
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Character Aesthetic: ${character.name}`}
      onPointerDown={stopFlip}
      onMouseDown={stopFlip}
      onClick={stopFlip}
      className="fixed inset-0 z-[260] flex items-center justify-center bg-black/75 p-2 sm:p-4"
    >
      <div className="flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[4px] border border-[#c9a45c]/60 bg-[#f5ebd6] text-[#22160f] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3e271a]/25 bg-[#261810] px-4 py-2.5 text-[#f5ebd6]">
          <div>
            <p className="text-[10.5px] uppercase tracking-[0.2em] text-[#f2cf83]">
              Character Aesthetic
            </p>
            <h2 className="text-base font-semibold">{character.name}</h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setView("create")}
              className={`mb-btn !px-3 !py-1 !text-xs ${view === "create" ? "mb-btn-active" : ""}`}
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => setView("gallery")}
              className={`mb-btn !px-3 !py-1 !text-xs ${view === "gallery" ? "mb-btn-active" : ""}`}
            >
              Gallery ({savedList.length})
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Character Aesthetic"
              className="rounded p-1 text-[#f5ebd6] hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {exportStatus && (
            <p className="rounded bg-[#8f3d24]/12 px-3 py-1.5 text-center text-xs font-semibold text-[#8f3d24]">
              {exportStatus}
            </p>
          )}

          {view === "create" ? (
            <>
              <div className="mx-auto max-w-[360px]">{renderGridPreview(liveDraft, true)}</div>
              <p className="text-center text-xs italic text-[#5e4736]">
                Tap any outer tile to upload or pick public-domain art. Drag tiles to swap.
              </p>

              {/* Filters */}
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4736]">
                  Filter (applies to all tiles)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={filter === f.id}
                      onClick={() => setFilter(f.id)}
                      className={`mb-btn !px-2.5 !py-1 !text-xs ${filter === f.id ? "mb-btn-active" : ""}`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Centre tile + creator */}
              <div className="grid gap-3 rounded-[3px] border border-[#9c6639]/35 bg-[#faf1da] p-3 sm:grid-cols-2">
                <label className="text-xs">
                  <span className="font-semibold text-[#3e271a]">Centre tile text</span>
                  <input
                    value={centreText}
                    onChange={(e) => setCentreText(e.target.value)}
                    placeholder={`e.g. ${character.name} or Written by: Name`}
                    className="mt-1 w-full border-b border-[#3e271a]/35 bg-transparent py-1 text-sm outline-none"
                  />
                </label>
                <div className="space-y-1 text-xs">
                  <span className="font-semibold text-[#3e271a]">Centre colour</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      aria-pressed={centreTheme === "cream"}
                      onClick={() => setCentreTheme("cream")}
                      className={`rounded border px-3 py-1 ${centreTheme === "cream" ? "border-[#8f3d24] ring-1 ring-[#8f3d24]" : "border-[#3e271a]/30"} bg-[#f5ebd6] text-[#24160e]`}
                    >
                      Cream
                    </button>
                    <button
                      type="button"
                      aria-pressed={centreTheme === "dark_red"}
                      onClick={() => setCentreTheme("dark_red")}
                      className={`rounded border px-3 py-1 ${centreTheme === "dark_red" ? "border-[#f2cf83] ring-1 ring-[#8f3d24]" : "border-[#3e271a]/30"} bg-[#6b2d38] text-[#f7ebd2]`}
                    >
                      Dark Red
                    </button>
                  </div>
                </div>
                <label className="text-xs sm:col-span-2">
                  <span className="font-semibold text-[#3e271a]">Creator name (shown on gallery)</span>
                  <input
                    value={creatorName}
                    onChange={(e) => setCreatorName(e.target.value)}
                    placeholder="Your name (optional)"
                    className="mt-1 w-full border-b border-[#3e271a]/35 bg-transparent py-1 text-sm outline-none"
                  />
                </label>
              </div>

              {/* Active tile editor */}
              {editingTileIdx !== null && (
                <div className="space-y-2.5 rounded-[3px] border border-[#8f3d24]/45 bg-[#faf1da] p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#8f3d24]">
                      Tile {outerToGridSlot(editingTileIdx) + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSwapSourceIdx(editingTileIdx);
                          setEditingTileIdx(null);
                        }}
                        className="inline-flex items-center gap-1 underline text-[#3e271a]"
                      >
                        <ArrowLeftRight className="h-3 w-3" /> Swap
                      </button>
                      <button type="button" onClick={() => setEditingTileIdx(null)}>
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <label className="flex items-center gap-1.5 text-[#3e271a]">
                    <input
                      type="checkbox"
                      checked={rightsOk}
                      onChange={(e) => setRightsOk(e.target.checked)}
                      className="accent-[#8f3d24]"
                    />
                    I confirm I have the right to use this uploaded image.
                  </label>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="mb-btn inline-flex items-center gap-1.5 !px-3 !py-1 !text-xs"
                  >
                    <ImagePlus className="h-3.5 w-3.5" /> Upload image
                  </button>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {PUBLIC_DOMAIN_CHOICES.map((pd) => (
                      <button
                        key={pd.src}
                        type="button"
                        onClick={() => choosePublicDomain(pd.src, pd.label)}
                        className="rounded border border-[#3e271a]/25 bg-[#f5ebd6] px-2 py-1 text-[11px] hover:border-[#8f3d24]"
                      >
                        Use: {pd.label.split(" · ")[0]}
                      </button>
                    ))}
                  </div>

                  {editingTile && (
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <label>
                        Zoom ({editingTile.zoom.toFixed(1)}×)
                        <input
                          type="range"
                          min={1}
                          max={2.5}
                          step={0.1}
                          value={editingTile.zoom}
                          onChange={(e) => updateEditingTile({ zoom: Number(e.target.value) })}
                          className="w-full accent-[#8f3d24]"
                        />
                      </label>
                      <label>
                        Pos X ({editingTile.offsetX}%)
                        <input
                          type="range"
                          min={-40}
                          max={40}
                          value={editingTile.offsetX}
                          onChange={(e) => updateEditingTile({ offsetX: Number(e.target.value) })}
                          className="w-full accent-[#8f3d24]"
                        />
                      </label>
                      <label>
                        Pos Y ({editingTile.offsetY}%)
                        <input
                          type="range"
                          min={-40}
                          max={40}
                          value={editingTile.offsetY}
                          onChange={(e) => updateEditingTile({ offsetY: Number(e.target.value) })}
                          className="w-full accent-[#8f3d24]"
                        />
                      </label>
                    </div>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => exportPng(liveDraft, 1080, 1080)}
                  className="mb-btn inline-flex items-center gap-1 !px-3 !py-1.5 !text-xs"
                >
                  <Download className="h-3.5 w-3.5" /> PNG 1080×1080
                </button>
                <button
                  type="button"
                  onClick={() => exportPng(liveDraft, 1080, 1350)}
                  className="mb-btn inline-flex items-center gap-1 !px-3 !py-1.5 !text-xs"
                >
                  <Download className="h-3.5 w-3.5" /> PNG 1080×1350
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="mb-btn mb-btn-active !px-4 !py-1.5 !text-xs"
                >
                  Save to gallery
                </button>
              </div>
            </>
          ) : savedList.length === 0 ? (
            <p className="py-12 text-center text-sm italic text-[#5e4736]">
              No aesthetics saved yet. Switch to Create to build the first 3×3 grid.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {savedList.map((entry) => (
                <article
                  key={entry.id}
                  className="space-y-2 rounded-[3px] border border-[#9c6639]/35 bg-[#faf1da] p-3"
                >
                  <button
                    type="button"
                    onClick={() => setFullscreenItem(entry)}
                    className="block w-full text-left"
                    aria-label={`View ${entry.centreText} full screen`}
                  >
                    {renderGridPreview(entry, false)}
                  </button>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-semibold text-[#22160f]">
                        By {entry.creatorName}
                      </p>
                      <p className="text-[11px] italic text-[#5e4736]">
                        Filter: {FILTERS.find((f) => f.id === entry.filter)?.label}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setFullscreenItem(entry)}
                        aria-label="Full screen"
                        className="text-[#3e271a] hover:text-[#8f3d24]"
                      >
                        <Maximize2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteAesthetic(entry.id)}
                        aria-label="Delete aesthetic"
                        className="text-[#5e4736] hover:text-[#8f3d24]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => exportPng(entry, 1080, 1080)}
                      className="mb-btn !px-2 !py-0.5 !text-[11px]"
                    >
                      1080×1080 PNG
                    </button>
                    <button
                      type="button"
                      onClick={() => exportPng(entry, 1080, 1350)}
                      className="mb-btn !px-2 !py-0.5 !text-[11px]"
                    >
                      1080×1350 PNG
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Full-screen viewer */}
      {fullscreenItem && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setFullscreenItem(null)}
          className="fixed inset-0 z-[280] flex flex-col items-center justify-center bg-black/90 p-4"
        >
          <div className="w-full max-w-[520px]" onClick={stopFlip}>
            {renderGridPreview(fullscreenItem, false)}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#f5ebd6]">
              <span>By {fullscreenItem.creatorName}</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => exportPng(fullscreenItem, 1080, 1080)} className="mb-btn !px-2.5 !py-1 !text-xs">
                  1080×1080
                </button>
                <button type="button" onClick={() => exportPng(fullscreenItem, 1080, 1350)} className="mb-btn !px-2.5 !py-1 !text-xs">
                  1080×1350
                </button>
                <button type="button" onClick={() => setFullscreenItem(null)} className="mb-btn mb-btn-active !px-2.5 !py-1 !text-xs">
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
