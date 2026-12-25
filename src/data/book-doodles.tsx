"use client";

import React from "react";
import type { Book } from "@/lib/types";

export type DoodleKind =
  | "train"
  | "spectacles"
  | "wand"
  | "broom"
  | "owl"
  | "flask"
  | "molecule"
  | "labnote"
  | "coffee"
  | "cipher"
  | "key"
  | "compass"
  | "magnifier"
  | "flower"
  | "letter"
  | "moon"
  | "map"
  | "thread"
  | "torch"
  | "bookmark"
  | "pen";

export interface BookDoodleTheme {
  id: string;
  label: string;
  doodles: DoodleKind[];
}

export function getBookDoodleTheme(book: Book): BookDoodleTheme {
  const title = book.title.toLowerCase();
  const genre = (book.metadata?.genre || "").toLowerCase();

  if (
    title.includes("harry potter") &&
    (title.includes("philosopher") || title.includes("sorcerer"))
  ) {
    return {
      id: "hp",
      label: "Hogwarts Margin Doodles",
      doodles: ["train", "spectacles", "wand", "broom", "owl"],
    };
  }
  if (title.includes("love hypothesis")) {
    return {
      id: "love-hypothesis",
      label: "Laboratory Doodles",
      doodles: ["flask", "molecule", "labnote", "coffee"],
    };
  }
  if (title.includes("da vinci code")) {
    return {
      id: "da-vinci-code",
      label: "Cipher Doodles",
      doodles: ["cipher", "key", "compass", "magnifier"],
    };
  }
  if (genre.includes("romance")) {
    return {
      id: "romance",
      label: "Romance Doodles",
      doodles: ["flower", "letter", "flower", "letter"],
    };
  }
  if (genre.includes("fantasy")) {
    return {
      id: "fantasy",
      label: "Fantasy Doodles",
      doodles: ["key", "moon", "map", "compass"],
    };
  }
  if (genre.includes("thriller") || genre.includes("mystery")) {
    return {
      id: "thriller",
      label: "Mystery Doodles",
      doodles: ["thread", "torch", "key", "magnifier"],
    };
  }
  return {
    id: "default",
    label: "Reading Doodles",
    doodles: ["bookmark", "pen", "bookmark", "pen"],
  };
}

export function InkDoodleSvg({
  kind,
  className = "h-7 w-7",
}: {
  kind: DoodleKind;
  className?: string;
}) {
  const props = {
    viewBox: "0 0 32 32",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.35,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true,
  };

  switch (kind) {
    case "train":
      return (
        <svg {...props}>
          <rect x="6" y="13" width="18" height="10" rx="2" />
          <path d="M18 13V8h4v5M10 13V9h3v4" />
          <circle cx="10" cy="24" r="2.2" />
          <circle cx="19" cy="24" r="2.2" />
          <path d="M11 6c1-2 4-2 5-1" strokeDasharray="2 2" />
        </svg>
      );
    case "spectacles":
      return (
        <svg {...props}>
          <circle cx="10" cy="17" r="4.5" />
          <circle cx="22" cy="17" r="4.5" />
          <path d="M14.5 17c1-1.5 2-1.5 3 0M5.5 16L4 12M26.5 16L28 12" />
        </svg>
      );
    case "wand":
      return (
        <svg {...props}>
          <path d="M6 26L23 9" strokeWidth="1.8" />
          <path d="M25 6v3M25 11v2M22 8h2M26 8h2" />
        </svg>
      );
    case "broom":
      return (
        <svg {...props}>
          <path d="M5 25L20 10" strokeWidth="1.6" />
          <path d="M19 9l5-4 3 4-5 3zM21 10l4 2" />
        </svg>
      );
    case "owl":
      return (
        <svg {...props}>
          <ellipse cx="16" cy="18" rx="6.5" ry="8" />
          <circle cx="13.5" cy="14" r="1.5" />
          <circle cx="18.5" cy="14" r="1.5" />
          <path d="M16 15.5l-1 1.8h2zM11 10l2 2M21 10l-2 2M13 26v2M19 26v2" />
        </svg>
      );
    case "flask":
      return (
        <svg {...props}>
          <path d="M13 5h6M14 5v7l-6 12a2 2 0 0 0 1.8 3h12.4a2 2 0 0 0 1.8-3l-6-12V5" />
          <path d="M10.5 20h11" strokeDasharray="2 2" />
        </svg>
      );
    case "molecule":
      return (
        <svg {...props}>
          <circle cx="16" cy="8" r="2.5" />
          <circle cx="8" cy="21" r="2.5" />
          <circle cx="24" cy="21" r="2.5" />
          <path d="M14.5 10l-5 9M17.5 10l5 9M10.5 21h11" />
        </svg>
      );
    case "labnote":
      return (
        <svg {...props}>
          <rect x="7" y="5" width="18" height="22" rx="1.5" />
          <path d="M11 11h10M11 16h10M11 21h6" />
        </svg>
      );
    case "coffee":
      return (
        <svg {...props}>
          <path d="M7 13h14v7a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5v-7z" />
          <path d="M21 15h2.5a2.5 2.5 0 0 1 0 5H21M11 9c0-1.5 1-2 1-3M16 9c0-1.5 1-2 1-3" />
        </svg>
      );
    case "cipher":
      return (
        <svg {...props}>
          <circle cx="16" cy="16" r="10" />
          <circle cx="16" cy="16" r="5" strokeDasharray="2 2" />
          <path d="M16 6v3M16 23v3M6 16h3M23 16h3" />
        </svg>
      );
    case "key":
      return (
        <svg {...props}>
          <circle cx="11" cy="16" r="4.5" />
          <path d="M15.5 16H27M23 16v4M26 16v3" />
        </svg>
      );
    case "compass":
      return (
        <svg {...props}>
          <circle cx="16" cy="16" r="10" />
          <path d="M16 8l3 8-3 8-3-8 3-8z" />
        </svg>
      );
    case "magnifier":
      return (
        <svg {...props}>
          <circle cx="14" cy="14" r="6.5" />
          <path d="M19 19l7 7" strokeWidth="1.8" />
        </svg>
      );
    case "flower":
      return (
        <svg {...props}>
          <circle cx="16" cy="12" r="2.5" />
          <path d="M16 14.5V27M16 21c-3 0-4.5-1.5-4.5-3M16 21c3 0 4.5-1.5 4.5-3" />
          <path d="M16 7a2.5 2.5 0 1 1 0 5M16 7a2.5 2.5 0 1 0 0 5M11 12a2.5 2.5 0 1 1 5 0M21 12a2.5 2.5 0 1 0-5 0" />
        </svg>
      );
    case "letter":
      return (
        <svg {...props}>
          <rect x="5" y="9" width="22" height="15" rx="1.5" />
          <path d="M5 10l11 8 11-8" />
        </svg>
      );
    case "moon":
      return (
        <svg {...props}>
          <path d="M21 18.5A8.5 8.5 0 1 1 13.5 7a6.5 6.5 0 0 0 7.5 11.5z" />
        </svg>
      );
    case "map":
      return (
        <svg {...props}>
          <path d="M5 8l7-2 8 2 7-2v18l-7 2-8-2-7 2V8zM12 6v18M20 8v18" />
        </svg>
      );
    case "thread":
      return (
        <svg {...props}>
          <path d="M6 25 C12 10, 20 22, 26 7" strokeDasharray="2 3" />
          <circle cx="6" cy="25" r="2" />
          <circle cx="26" cy="7" r="2" />
        </svg>
      );
    case "torch":
      return (
        <svg {...props}>
          <path d="M14 14h4l-1 13h-2l-1-13zM16 6c2 2.5 3 4.2 3 5.5a3 3 0 0 1-6 0C13 10.2 14 8.5 16 6z" />
        </svg>
      );
    case "bookmark":
      return (
        <svg {...props}>
          <path d="M10 6h12v20l-6-4-6 4V6z" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <path d="M8 24l13-13 3 3-13 13H8v-3zM18 14l3 3" />
        </svg>
      );
  }
}

export function MarginDoodles({ book }: { book: Book }) {
  const theme = getBookDoodleTheme(book);
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none flex items-center justify-around gap-3 pt-2 text-[#5c3c1e]/55"
    >
      {theme.doodles.slice(0, 5).map((kind, i) => (
        <InkDoodleSvg
          key={`${kind}-${i}`}
          kind={kind}
          className={`h-7 w-7 ${i % 2 === 0 ? "-rotate-6" : "rotate-6"}`}
        />
      ))}
    </div>
  );
}
