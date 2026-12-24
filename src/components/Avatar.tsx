"use client";

import React from "react";

const COLORS = [
  "bg-[#9C4A32] text-[#FAF6F0]",
  "bg-[#6C7D57] text-[#F7F8F3]",
  "bg-[#5C3D2E] text-[#F2E9DE]",
  "bg-[#2E3F54] text-[#EDF1F5]",
  "bg-[#A44F62] text-[#FCF3F5]",
];

export function Avatar({
  name,
  src,
  size = "md",
}: {
  name: string;
  src?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
}) {
  const sizeClass =
    size === "xs"
      ? "h-6 w-6 text-[10px]"
      : size === "sm"
      ? "h-8 w-8 text-xs"
      : size === "lg"
      ? "h-14 w-14 text-lg"
      : size === "xl"
      ? "h-20 w-20 text-2xl"
      : "h-10 w-10 text-sm";

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${sizeClass} shrink-0 rounded-full border border-[var(--border)] object-cover`}
      />
    );
  }

  const initials = name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const colorIndex =
    name.split("").reduce((sum, ch) => sum + ch.charCodeAt(0), 0) %
    COLORS.length;

  return (
    <span
      className={`${sizeClass} ${COLORS[colorIndex]} inline-flex shrink-0 items-center justify-center rounded-full border border-black/10 font-serif-display font-semibold`}
      aria-label={name}
    >
      {initials || "R"}
    </span>
  );
}
