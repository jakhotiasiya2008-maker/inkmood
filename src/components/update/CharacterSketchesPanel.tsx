"use client";

import React, { useRef, useState } from "react";
import { Eraser, ImagePlus, PenTool, Trash2, Undo2 } from "lucide-react";
import type { BookRecord, CharacterAesthetic, CharacterRecord } from "@/lib/library-store";
import { CharacterAestheticBuilder } from "./CharacterAestheticBuilder";

const stopFlip = (e: React.SyntheticEvent) => e.stopPropagation();

const PEN_COLORS = [
  { name: "Ink", hex: "#2a1b12" },
  { name: "Rust", hex: "#8f3d24" },
  { name: "Caramel", hex: "#9c6639" },
  { name: "Leaf", hex: "#4a5e3b" },
  { name: "Navy", hex: "#23364f" },
];

export function CharacterSketchesPanel({
  record,
  shieldOn,
  patch,
}: {
  record: BookRecord;
  shieldOn: boolean;
  patch: (next: Partial<BookRecord>) => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [mode, setMode] = useState<"draw" | "upload">("draw");
  const [tool, setTool] = useState<"pen" | "eraser">("pen");
  const [penColor, setPenColor] = useState<string>("#2a1b12");
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [roleNote, setRoleNote] = useState("");
  const [alignment, setAlignment] = useState<"" | "good" | "bad" | "complex">("");
  const [revealedAlign, setRevealedAlign] = useState<Record<string, boolean>>({});
  const [isSpoiler, setIsSpoiler] = useState(false);
  const [uploadedSrc, setUploadedSrc] = useState<string | null>(null);
  const [rightsOk, setRightsOk] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [aestheticCharId, setAestheticCharId] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const saveSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setUndoStack((prev) => [...prev.slice(-19), canvas.toDataURL("image/png")]);
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || undoStack.length === 0) return;
    const prevUrl = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const img = new Image();
    img.onload = () => {
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = prevUrl;
  };

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    stopFlip(e);
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    saveSnapshot();
    drawingRef.current = true;
    const { x, y } = getPos(e);
    ctx.globalCompositeOperation = tool === "eraser" ? "destination-out" : "source-over";
    ctx.strokeStyle = penColor;
    ctx.lineWidth = tool === "eraser" ? 16 : 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    stopFlip(e);
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasDrawn(true);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    drawingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if not captured
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    saveSnapshot();
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setUploadedSrc(String(reader.result || ""));
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (mode === "upload" && uploadedSrc && !rightsOk) {
      alert("Please confirm you have permission to upload this image.");
      return;
    }

    const src =
      mode === "draw" && hasDrawn && canvasRef.current
        ? canvasRef.current.toDataURL("image/png")
        : mode === "upload" && uploadedSrc
        ? uploadedSrc
        : "";

    const entry: CharacterRecord = {
      id: `char-${Date.now()}`,
      name: name.trim(),
      roleNote: roleNote.trim() || "Reader sketch",
      alignment: alignment || undefined,
      spoilerPct: isSpoiler ? 50 : 0,
      sampleVotes: { hero: 0, villain: 0, misunderstood: 0 },
      myInitialVote: null,
      myFinalVote: null,
      traits: [],
      quotes: [],
      songLinks: [],
      images: src
        ? [{ id: `img-${Date.now()}`, src, label: mode === "draw" ? "Hand-drawn sketch" : "Uploaded sketch" }]
        : [],
      caseFile: [],
      opinions: [],
    };

    patch({ characters: [entry, ...(record.characters || [])] });
    setName("");
    setRoleNote("");
    setAlignment("");
    setIsSpoiler(false);
    setUploadedSrc(null);
    setRightsOk(false);
    setUndoStack([]);
    const ctx = canvasRef.current?.getContext("2d");
    if (canvasRef.current && ctx) {
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    setHasDrawn(false);
    setShowForm(false);
  };

  const list = record.characters || [];

  return (
    <div
      onPointerDown={stopFlip}
      onPointerUp={stopFlip}
      onMouseDown={stopFlip}
      onMouseUp={stopFlip}
      onClick={stopFlip}
      onTouchStart={stopFlip}
      onWheel={stopFlip}
      className="mb-page-inner gap-3.5 !py-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#3e271a]/35 pb-2">
        <div>
          <p className="text-[11.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
            Community · Characters
          </p>
          <h2 className="mt-0.5 text-[1.4em] font-semibold text-[#22160f]">
            Character Sketches
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="mb-btn mb-btn-active !px-3 !py-1 !text-[13.5px]"
        >
          {showForm ? "Cancel" : "Draw or upload your sketch"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="space-y-2.5 rounded-[3px] border border-[#9c6639]/35 bg-[#faf1da] p-3"
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Character name..."
            className="w-full border-b border-[#3e271a]/35 bg-transparent py-1 text-[15px] outline-none"
          />
          <input
            value={roleNote}
            onChange={(e) => setRoleNote(e.target.value)}
            placeholder="Short description..."
            className="w-full border-b border-[#3e271a]/25 bg-transparent py-0.5 text-[14.5px] outline-none"
          />
          <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
            <span className="text-[#5e4736]">Good / bad (hidden until tapped):</span>
            {(["good", "bad", "complex"] as const).map((al) => (
              <button
                key={al}
                type="button"
                aria-pressed={alignment === al}
                onClick={() => setAlignment(alignment === al ? "" : al)}
                className={`rounded-[2px] border px-2 py-0.5 capitalize ${
                  alignment === al
                    ? "border-[#8f3d24] bg-[#8f3d24] text-[#fdf6e8]"
                    : "border-[#3e271a]/25 bg-[#fcf6e8] text-[#3e271a]"
                }`}
              >
                {al}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={mode === "draw"}
              onClick={() => setMode("draw")}
              className={`mb-btn inline-flex items-center gap-1.5 !px-3 !py-1 !text-[13px] ${
                mode === "draw" ? "mb-btn-active" : ""
              }`}
            >
              <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
              Draw
            </button>
            <button
              type="button"
              aria-pressed={mode === "upload"}
              onClick={() => setMode("upload")}
              className={`mb-btn inline-flex items-center gap-1.5 !px-3 !py-1 !text-[13px] ${
                mode === "upload" ? "mb-btn-active" : ""
              }`}
            >
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              Upload
            </button>
          </div>

          {mode === "draw" ? (
            <div className="space-y-2">
              {/* Drawing toolbar: Pen, Eraser, Colours, Undo */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  aria-pressed={tool === "pen"}
                  onClick={() => setTool("pen")}
                  className={`inline-flex items-center gap-1 rounded-[2px] border px-2 py-0.5 text-[12px] ${
                    tool === "pen"
                      ? "border-[#8f3d24] bg-[#8f3d24] text-[#fdf6e8]"
                      : "border-[#3e271a]/30 bg-[#fcf6e8] text-[#22160f]"
                  }`}
                >
                  <PenTool className="h-3 w-3" aria-hidden="true" />
                  Pen
                </button>
                <button
                  type="button"
                  aria-pressed={tool === "eraser"}
                  onClick={() => setTool("eraser")}
                  className={`inline-flex items-center gap-1 rounded-[2px] border px-2 py-0.5 text-[12px] ${
                    tool === "eraser"
                      ? "border-[#8f3d24] bg-[#8f3d24] text-[#fdf6e8]"
                      : "border-[#3e271a]/30 bg-[#fcf6e8] text-[#22160f]"
                  }`}
                >
                  <Eraser className="h-3 w-3" aria-hidden="true" />
                  Eraser
                </button>
                <div className="flex items-center gap-1 pl-1" role="group" aria-label="Pen colours">
                  {PEN_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.name}
                      aria-label={`Colour: ${c.name}`}
                      aria-pressed={tool === "pen" && penColor === c.hex}
                      onClick={() => {
                        setPenColor(c.hex);
                        setTool("pen");
                      }}
                      className={`h-5 w-5 rounded-full border transition ${
                        tool === "pen" && penColor === c.hex
                          ? "scale-110 border-[#22160f] ring-2 ring-[#8f3d24]"
                          : "border-[#3e271a]/35"
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  disabled={undoStack.length === 0}
                  onClick={handleUndo}
                  className="ml-auto inline-flex items-center gap-1 rounded-[2px] border border-[#3e271a]/30 bg-[#fcf6e8] px-2 py-0.5 text-[12px] text-[#22160f] disabled:opacity-40"
                >
                  <Undo2 className="h-3 w-3" aria-hidden="true" />
                  Undo
                </button>
              </div>

              <canvas
                ref={canvasRef}
                width={360}
                height={165}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                style={{
                  position: "relative",
                  inset: "auto",
                  width: "100%",
                  height: "165px",
                  display: "block",
                }}
                className="touch-none rounded-[2px] border border-[#3e271a]/35 bg-[#fcf6e8]"
              />
              <div className="flex justify-between text-[12px] italic text-[#5e4736]">
                <span>{tool === "eraser" ? "Erasing strokes" : "Drawing with pen"}</span>
                <button
                  type="button"
                  onClick={clearCanvas}
                  className="font-semibold not-italic text-[#8f3d24] underline"
                >
                  Clear
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFile}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="mb-btn !px-3 !py-1 !text-[13px]"
              >
                Choose image
              </button>
              {uploadedSrc && (
                <img
                  src={uploadedSrc}
                  alt="Uploaded preview"
                  className="max-h-36 rounded-[2px] border border-[#3e271a]/25 object-contain"
                />
              )}
              <label className="flex items-center gap-1.5 text-[12.5px] text-[#3e271a]">
                <input
                  type="checkbox"
                  checked={rightsOk}
                  onChange={(e) => setRightsOk(e.target.checked)}
                  className="accent-[#8f3d24]"
                />
                I confirm I have rights to use this image.
              </label>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-1.5 text-[13px] text-[#3e271a]">
              <input
                type="checkbox"
                checked={isSpoiler}
                onChange={(e) => setIsSpoiler(e.target.checked)}
                className="accent-[#8f3d24]"
              />
              Spoiler character
            </label>
            <button type="submit" className="mb-btn mb-btn-active !px-3.5 !py-1 !text-[13.5px]">
              Save
            </button>
          </div>
        </form>
      )}

      {list.length === 0 ? (
        <p className="my-auto text-center text-[15px] italic text-[#5e4736]">
          No character sketches yet. Tap &ldquo;Draw or upload your sketch&rdquo; above.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {list.map((ch) => {
            const hidden = shieldOn && ch.spoilerPct > 0 && !revealed[ch.id];
            const img = ch.images?.[0]?.src;
            return (
              <article
                key={ch.id}
                className="rounded-[3px] border border-[#9c6639]/35 bg-[#faf1da] p-3"
              >
                {img && !hidden && (
                  <img
                    src={img}
                    alt={`${ch.name} sketch`}
                    className="mb-2 h-28 w-full rounded-[2px] border border-[#3e271a]/20 bg-[#fcf6e8] object-contain"
                  />
                )}
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[16px] font-semibold text-[#22160f]">
                    {hidden ? "Spoiler Character" : ch.name}
                    {ch.isSample && (
                      <span className="ml-1 text-[12px] font-normal italic text-[#8f3d24]">
                        (Sample)
                      </span>
                    )}
                  </p>
                  <button
                    type="button"
                    aria-label={`Remove ${ch.name}`}
                    onClick={() =>
                      patch({ characters: list.filter((x) => x.id !== ch.id) })
                    }
                    className="text-[#5e4736] hover:text-[#8f3d24]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                {hidden ? (
                  <button
                    type="button"
                    onClick={() => setRevealed((p) => ({ ...p, [ch.id]: true }))}
                    className="mt-1 text-[13px] font-semibold text-[#8f3d24] underline"
                  >
                    Reveal spoiler
                  </button>
                ) : (
                  <p className="mt-0.5 text-[14px] italic text-[#5e4736]">
                    {ch.roleNote}
                  </p>
                )}
                {ch.alignment && (
                  <div className="mt-1.5 text-[12px]">
                    {revealedAlign[ch.id] ? (
                      <button
                        type="button"
                        onClick={() => setRevealedAlign((p) => ({ ...p, [ch.id]: false }))}
                        className="rounded bg-[#8f3d24]/12 px-2 py-0.5 font-semibold capitalize text-[#8f3d24]"
                      >
                        {ch.alignment} (hide)
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setRevealedAlign((p) => ({ ...p, [ch.id]: true }))}
                        className="font-semibold text-[#8f3d24] underline"
                      >
                        Reveal alignment
                      </button>
                    )}
                  </div>
                )}
                {!hidden && (
                  <button
                    type="button"
                    onClick={() => setAestheticCharId(ch.id)}
                    className="mb-btn mt-2 w-full !px-2.5 !py-1 !text-[12px]"
                  >
                    Character Aesthetic
                    {(ch.aesthetics || []).length > 0
                      ? ` (${(ch.aesthetics || []).length})`
                      : ""}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}

      <p className="mt-auto pt-1 text-center text-[13.5px] text-[#5e442c]">8</p>

      {(() => {
        const target = list.find((c) => c.id === aestheticCharId);
        if (!target) return null;
        return (
          <CharacterAestheticBuilder
            character={target}
            onClose={() => setAestheticCharId(null)}
            onSaveAesthetic={(entry: CharacterAesthetic) => {
              patch({
                characters: list.map((c) =>
                  c.id === target.id
                    ? { ...c, aesthetics: [entry, ...(c.aesthetics || [])] }
                    : c
                ),
              });
            }}
            onDeleteAesthetic={(id: string) => {
              patch({
                characters: list.map((c) =>
                  c.id === target.id
                    ? {
                        ...c,
                        aesthetics: (c.aesthetics || []).filter((a) => a.id !== id),
                      }
                    : c
                ),
              });
            }}
          />
        );
      })()}
    </div>
  );
}
