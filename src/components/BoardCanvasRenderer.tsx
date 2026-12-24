"use client";

import React, { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import type { CanvasData } from "@/lib/types";

interface BoardCanvasRendererProps {
  canvas: CanvasData;
  spoilerPct?: number;
  userProgressPct?: number;
  className?: string;
}

export function BoardCanvasRenderer({
  canvas,
  spoilerPct = 0,
  userProgressPct = 0,
  className = "",
}: BoardCanvasRendererProps) {
  const [revealed, setRevealed] = useState(false);
  const isSpoilerBlurred =
    spoilerPct > 0 && userProgressPct < spoilerPct && !revealed;

  const patternClass =
    canvas.backgroundPattern === "paper"
      ? "canvas-pattern-paper"
      : canvas.backgroundPattern === "dots"
      ? "canvas-pattern-dots"
      : canvas.backgroundPattern === "grid"
      ? "canvas-pattern-grid"
      : "";

  const sortedElements = [...(canvas.elements || [])].sort(
    (a, b) => a.zIndex - b.zIndex
  );

  return (
    <div
      className={`relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-[var(--border)] select-none ${patternClass} ${className}`}
      style={{ backgroundColor: canvas.background || "#FAF6F0" }}
    >
      <div
        className={`relative h-full w-full transition duration-300 ${
          isSpoilerBlurred ? "scale-[1.03] blur-xl" : ""
        }`}
      >
        {sortedElements.map((el) => {
          const baseStyle: React.CSSProperties = {
            position: "absolute",
            left: `${el.x}%`,
            top: `${el.y}%`,
            width: `${el.width}%`,
            height: `${el.height}%`,
            transform: `rotate(${el.rotation || 0}deg)`,
            zIndex: el.zIndex,
            opacity: el.opacity ?? 1,
          };

          const fontFamilyClass =
            el.fontFamily === "mono"
              ? "font-mono-note"
              : el.fontFamily === "sans"
              ? ""
              : "font-serif-display";

          if (el.type === "image" && el.src) {
            return (
              <div
                key={el.id}
                style={{
                  ...baseStyle,
                  borderRadius: el.borderRadius ?? 10,
                }}
                className="overflow-hidden shadow-md"
              >
                <img
                  src={el.src}
                  alt={el.label || "Mood board image"}
                  className="h-full w-full object-cover"
                  draggable={false}
                />
              </div>
            );
          }

          if (el.type === "swatch") {
            return (
              <div
                key={el.id}
                style={baseStyle}
                className="flex flex-col overflow-hidden rounded-lg border border-black/10 shadow-sm"
              >
                <div
                  className="flex-1"
                  style={{ backgroundColor: el.color || "#9C4A32" }}
                />
                {el.label && (
                  <div className="bg-white/90 px-1.5 py-0.5 text-center text-[9px] font-medium uppercase tracking-wider text-neutral-800 truncate">
                    {el.label}
                  </div>
                )}
              </div>
            );
          }

          if (el.type === "quote") {
            return (
              <div
                key={el.id}
                style={{
                  ...baseStyle,
                  backgroundColor: el.bgColor || "rgba(255,255,255,0.75)",
                  color: el.color || "#1F1B18",
                }}
                className={`flex flex-col justify-center rounded-xl border border-black/10 px-4 py-3 shadow-sm ${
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
                    fontSize: `clamp(11px, ${(el.fontSize || 17) * 0.16}vw + 7px, ${el.fontSize || 17}px)`,
                  }}
                >
                  “{el.content}”
                </p>
                {el.author && (
                  <span className="mt-1.5 text-[10px] uppercase tracking-[0.14em] opacity-70">
                    — {el.author}
                  </span>
                )}
              </div>
            );
          }

          if (el.type === "sticker") {
            return (
              <div
                key={el.id}
                style={baseStyle}
                className="flex items-center justify-center drop-shadow-sm"
              >
                <span className="text-[clamp(24px,4.5vw,44px)] leading-none">
                  {el.content}
                </span>
              </div>
            );
          }

          // text
          return (
            <div
              key={el.id}
              style={{
                ...baseStyle,
                color: el.color || "#1F1B18",
              }}
              className={`flex items-center whitespace-pre-line ${fontFamilyClass} ${
                el.align === "center"
                  ? "justify-center text-center"
                  : el.align === "right"
                  ? "justify-end text-right"
                  : "justify-start text-left"
              }`}
            >
              <span
                className="font-semibold leading-[1.08] tracking-tight"
                style={{
                  fontSize: `clamp(11px, ${(el.fontSize || 28) * 0.14}vw + 6px, ${el.fontSize || 28}px)`,
                }}
              >
                {el.content}
              </span>
            </div>
          );
        })}
      </div>

      {/* Spoiler Overlay */}
      {isSpoilerBlurred && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/35 px-6 text-center text-white backdrop-blur-[2px]">
          <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-black/45">
            <Lock className="h-5 w-5" />
          </span>
          <p className="font-serif-display text-lg font-semibold">
            Spoiler for {Math.round(spoilerPct)}% progress
          </p>
          <p className="mt-1 max-w-[240px] text-xs text-white/85">
            You’re at {Math.round(userProgressPct)}% on this book. We’ve blurred this board to protect the story.
          </p>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setRevealed(true);
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-neutral-900 shadow-sm transition hover:bg-neutral-100"
          >
            <Eye className="h-3.5 w-3.5" />
            Reveal anyway
          </button>
        </div>
      )}

      {/* Optional re-hide pill once revealed */}
      {spoilerPct > 0 && userProgressPct < spoilerPct && revealed && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setRevealed(false);
          }}
          className="absolute right-3 top-3 z-20 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm"
        >
          <EyeOff className="h-3 w-3" />
          Hide spoiler
        </button>
      )}
    </div>
  );
}
