"use client";

import React, { useRef, useState } from "react";
import {
  BookOpen,
  Briefcase,
  Crown,
  Feather,
  Flame,
  Leaf,
  Package,
  Paperclip,
  Pencil,
  ScrollText,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { TravellingMusicStop } from "./JourneyMapOverview";

export interface CollageCharacterConfig {
  id: string;
  name: string;
  folder: string; // e.g. /characters/harry
  sketchTilt: number;
  traits: [string, string, string];
  swatchColors: [string, string, string];
  objects: Array<{ label: string; kind: string; top: string; left: string; tilt: number }>;
  notes: Array<{ text: string; top: string; left: string; tilt: number; width: string }>;
  quote: string;
  intro: string;
}

export const COLLAGE_CHARACTERS: CollageCharacterConfig[] = [
  {
    id: "hp-harry",
    name: "Harry",
    folder: "/characters/harry",
    sketchTilt: -2.5,
    traits: ["Curious", "Loyal", "Steady"],
    swatchColors: ["#6b2d38", "#d8a452", "#2e3d4a"],
    objects: [
      { label: "Trunk", kind: "trunk", top: "4%", left: "6%", tilt: -6 },
      { label: "Quill", kind: "quill", top: "14%", left: "62%", tilt: 14 },
      { label: "Lantern", kind: "lantern", top: "54%", left: "60%", tilt: -4 },
    ],
    notes: [
      { text: "A battered trunk packed with hope", top: "30%", left: "4%", tilt: -3, width: "52%" },
      { text: "Letters waiting on the doormat", top: "70%", left: "10%", tilt: 2.5, width: "54%" },
    ],
    quote: "Warm light in the window on an autumn night.",
    intro: "A quiet observer stepping into a wider, stranger world.",
  },
  {
    id: "hp-hermione",
    name: "Hermione",
    folder: "/characters/hermione",
    sketchTilt: 2.2,
    traits: ["Resourceful", "Clever", "Devoted"],
    swatchColors: ["#7b5a1e", "#4a2c18", "#cfc09a"],
    objects: [
      { label: "Stacked books", kind: "books", top: "5%", left: "58%", tilt: 5 },
      { label: "Inkwell", kind: "inkwell", top: "10%", left: "6%", tilt: -8 },
      { label: "Parchment", kind: "parchment", top: "52%", left: "8%", tilt: 4 },
    ],
    notes: [
      { text: "Notes neatly tucked in every margin", top: "34%", left: "44%", tilt: 3, width: "52%" },
      { text: "Always ready with an extra feather", top: "71%", left: "34%", tilt: -2, width: "56%" },
    ],
    quote: "Answers kept quiet between worn paper pages.",
    intro: "Sharp, earnest, and armed with armfuls of borrowed books.",
  },
  {
    id: "hp-ron",
    name: "Ron",
    folder: "/characters/ron",
    sketchTilt: -1.8,
    traits: ["Warm", "Protective", "Witty"],
    swatchColors: ["#8c3b2b", "#d8b888", "#3b4f3a"],
    objects: [
      { label: "Wool", kind: "wool", top: "5%", left: "8%", tilt: -5 },
      { label: "Chess piece", kind: "chess", top: "12%", left: "60%", tilt: 9 },
      { label: "Paper parcels", kind: "parcels", top: "53%", left: "56%", tilt: -6 },
    ],
    notes: [
      { text: "Knit sleeves & loud kitchen mornings", top: "31%", left: "8%", tilt: 2.5, width: "54%" },
      { text: "Loyalty that never asks twice", top: "68%", left: "6%", tilt: -3, width: "50%" },
    ],
    quote: "A brown-paper parcel tied with kitchen string.",
    intro: "Warm-hearted loyalty forged in a noisy, loving home.",
  },
];

function CollageObjectIcon({ kind }: { kind: string }) {
  switch (kind) {
    case "trunk":
      return <Briefcase className="h-7 w-7 text-[#5b381e]" aria-hidden="true" />;
    case "quill":
      return <Feather className="h-7 w-7 text-[#4a2c18]" aria-hidden="true" />;
    case "lantern":
      return <Flame className="h-7 w-7 text-[#b36b24]" aria-hidden="true" />;
    case "books":
      return <BookOpen className="h-7 w-7 text-[#4e3422]" aria-hidden="true" />;
    case "inkwell":
      return <Sparkles className="h-7 w-7 text-[#2b2a3b]" aria-hidden="true" />;
    case "parchment":
      return <ScrollText className="h-7 w-7 text-[#7a5a2c]" aria-hidden="true" />;
    case "wool":
      return <Package className="h-7 w-7 text-[#8c3b2b]" aria-hidden="true" />;
    case "chess":
      return <Crown className="h-7 w-7 text-[#5a4224]" aria-hidden="true" />;
    default:
      return <Package className="h-7 w-7 text-[#7a5832]" aria-hidden="true" />;
  }
}

export function FootprintTrailToNext() {
  const steps = [
    { cx: 18, cy: 14, r: -14, delay: "0s" },
    { cx: 46, cy: 20, r: 10, delay: "0.35s" },
    { cx: 78, cy: 11, r: -10, delay: "0.7s" },
    { cx: 112, cy: 19, r: 12, delay: "1.05s" },
    { cx: 146, cy: 12, r: -8, delay: "1.4s" },
    { cx: 182, cy: 18, r: 8, delay: "1.75s" },
  ];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 210 30"
      className="mx-auto mt-1 h-6 w-48 text-[#4e3218]/65"
      fill="none"
    >
      <path
        d="M8 16 C48 6, 86 24, 128 14 C160 7, 180 20, 202 15"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeDasharray="3 4"
      />
      {steps.map((s, i) => (
        <ellipse
          key={i}
          cx={s.cx}
          cy={s.cy}
          rx="3"
          ry="1.5"
          fill="currentColor"
          transform={`rotate(${s.r} ${s.cx} ${s.cy})`}
          className="sc-footprint"
          style={{ animationDelay: s.delay }}
        />
      ))}
    </svg>
  );
}

export function CollageSketchLeftPage({
  config,
  uploadedSrc,
  onUpload,
  onOpenCharactersTab,
  musicUrl,
  onSaveMusicUrl,
  spoilerHidden,
  pageNum,
}: {
  config: CollageCharacterConfig;
  uploadedSrc?: string;
  onUpload: (dataUrl: string) => void;
  onOpenCharactersTab: () => void;
  musicUrl: string;
  onSaveMusicUrl: (url: string) => void;
  spoilerHidden: boolean;
  pageNum: number;
}) {
  const [sketchMissing, setSketchMissing] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [rightsOk, setRightsOk] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const imgUrl = uploadedSrc || (!sketchMissing ? `${config.folder}/sketch.jpg` : "");

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!rightsOk) {
      alert("Please tick Rights OK before adding an image.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onUpload(String(reader.result || ""));
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-between gap-2">
      <div className="flex w-full items-center justify-between">
        <span className="font-mono-note text-[9.5px] uppercase tracking-[0.18em] text-[#7a522c]">
          Character Folio
        </span>
        <button
          type="button"
          onClick={() => setEditOpen((v) => !v)}
          className="inline-flex items-center gap-1 rounded border border-[#8b5a2b]/45 bg-[#f6ebd0]/75 px-2 py-0.5 text-[11px] font-semibold text-[#4a2c18] hover:bg-[#f8edd1]"
        >
          {editOpen ? <X className="h-3 w-3" /> : <Pencil className="h-3 w-3" />}
          {editOpen ? "Close" : "Edit page"}
        </button>
      </div>

      {/* Collapsible Edit Panel hiding Add character, Rights OK & Spotify input */}
      {editOpen && (
        <div className="w-full space-y-2 rounded border border-[#8b5a2b]/45 bg-[#f8edd1]/95 p-2.5 text-[12px] shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-1 text-[11px]">
              <input
                type="checkbox"
                checked={rightsOk}
                onChange={(e) => setRightsOk(e.target.checked)}
              />
              <ShieldCheck className="h-3 w-3" /> Rights OK
            </label>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFile}
            />
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="im-book-btn !px-2 !py-0.5 !text-[11px]"
              >
                Add sketch
              </button>
              <button
                type="button"
                onClick={onOpenCharactersTab}
                className="im-book-btn !px-2 !py-0.5 !text-[11px]"
              >
                Add character
              </button>
            </div>
          </div>
          <TravellingMusicStop spotifyUrl={musicUrl} onSaveUrl={onSaveMusicUrl} />
        </div>
      )}

      {/* Large character sketch taped in at a slight angle — paper decoration fallback if missing */}
      <div
        className={`relative my-auto w-[78%] max-w-[240px] bg-[#f7edd2] p-3 shadow-[0_14px_26px_-10px_rgba(40,20,6,0.45)] ${
          spoilerHidden ? "blur-sm select-none" : ""
        }`}
        style={{ transform: `rotate(${config.sketchTilt}deg)` }}
      >
        {/* Washi tape corners */}
        <span
          aria-hidden="true"
          className="sc-washi-tape -left-4 -top-2 rotate-[-32deg]"
        />
        <span
          aria-hidden="true"
          className="sc-washi-tape -right-4 -top-2 rotate-[28deg]"
        />

        <div className="relative flex aspect-[4/5] w-full flex-col items-center justify-center overflow-hidden border border-[#8b5a2b]/35 bg-[#efe0b8]">
          {imgUrl ? (
            <img
              src={imgUrl}
              alt={`${config.name} sketch`}
              onError={() => setSketchMissing(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            /* Paper decoration when file is missing — NEVER an empty upload box */
            <div className="relative flex h-full w-full flex-col items-center justify-center p-4 text-center">
              <div
                aria-hidden="true"
                className="absolute inset-3 border border-dashed border-[#8b5a2b]/35"
              />
              <Leaf className="mb-2 h-9 w-9 rotate-[-18deg] text-[#6d7a47]/65" aria-hidden="true" />
              <p className="sc-handwritten text-[24px] leading-tight text-[#4a2c18]">
                {config.name}
              </p>
              <p className="mt-1 text-[11px] italic text-[#6e5232]">
                {config.intro}
              </p>
              <span
                aria-hidden="true"
                className="mt-3 inline-block h-3 w-12 rounded-full bg-[#6b2d38]/80 shadow-xs"
              />
            </div>
          )}
        </div>
      </div>

      {/* Handwritten name + three traits on torn paper labels */}
      <div className={`text-center ${spoilerHidden ? "blur-xs select-none" : ""}`}>
        <h2 className="sc-handwritten text-[2.1em] font-bold leading-none text-[#2b1a0c]">
          {config.name}
        </h2>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {config.traits.map((tr, i) => (
            <span
              key={tr}
              className="sc-torn-label"
              style={{ transform: `rotate(${i === 0 ? -3 : i === 1 ? 2 : -1.5}deg)` }}
            >
              {tr}
            </span>
          ))}
        </div>
      </div>

      <FootprintTrailToNext />
      <div className="text-center text-[0.8em]">{pageNum}</div>
    </div>
  );
}

export function CollageMoodRightPage({
  config,
  spoilerHidden,
  pageNum,
}: {
  config: CollageCharacterConfig;
  spoilerHidden: boolean;
  pageNum: number;
}) {
  return (
    <div className="flex flex-1 flex-col gap-2">
      <div className="flex items-center justify-between border-b border-[#8b5a2b]/25 pb-1">
        <span className="font-mono-note text-[9.5px] uppercase tracking-[0.18em] text-[#6b2d38]">
          {config.name}&apos;s Scrapbook
        </span>
        <Leaf className="h-3.5 w-3.5 text-[#5e6b3f]/75" aria-hidden="true" />
      </div>

      {/* Hand-assembled overlapping mood board (varied angles, sizes, layers — NEVER a grid) */}
      <div
        className={`relative min-h-[290px] flex-1 ${
          spoilerHidden ? "blur-sm select-none" : ""
        }`}
      >
        {/* Cut-out fabric swatches layered behind */}
        <div
          aria-hidden="true"
          className="absolute bottom-[10%] right-[8%] flex gap-1.5"
          style={{ transform: "rotate(-4deg)" }}
        >
          {config.swatchColors.map((col, idx) => (
            <div
              key={col}
              className="h-12 w-9 border border-[#3b2a18]/30 shadow-sm"
              style={{
                backgroundColor: col,
                transform: `rotate(${idx === 1 ? 8 : idx === 2 ? -6 : -2}deg)`,
              }}
            />
          ))}
        </div>

        {/* Pressed leaf decoration */}
        <Leaf
          aria-hidden="true"
          className="absolute right-[14%] top-[44%] h-10 w-10 rotate-[32deg] text-[#6e7b47]/45"
        />

        {/* Cut-out objects pinned with paper clip / washi tape */}
        {config.objects.map((obj, idx) => (
          <div
            key={obj.label}
            style={{
              top: obj.top,
              left: obj.left,
              transform: `rotate(${obj.tilt}deg)`,
            }}
            className="absolute z-10 flex w-[108px] flex-col items-center gap-1 rounded-[2px] border border-[#8b5a2b]/35 bg-[#f7edd2] px-3 py-2.5 shadow-[0_8px_18px_-8px_rgba(40,20,6,0.45)]"
          >
            {idx === 0 ? (
              <Paperclip
                aria-hidden="true"
                className="absolute -right-1.5 -top-3 h-5 w-5 rotate-12 text-[#735c3b]"
              />
            ) : (
              <span
                aria-hidden="true"
                className="sc-washi-tape -top-2 left-1/2 h-3.5 w-12 -translate-x-1/2 rotate-[-5deg]"
              />
            )}
            <CollageObjectIcon kind={obj.kind} />
            <span className="sc-handwritten text-[15px] leading-none text-[#362415]">
              {obj.label}
            </span>
          </div>
        ))}

        {/* Torn handwritten notes overlapping */}
        {config.notes.map((note) => (
          <div
            key={note.text}
            style={{
              top: note.top,
              left: note.left,
              width: note.width,
              transform: `rotate(${note.tilt}deg)`,
            }}
            className="sc-torn-label absolute z-20 !px-3.5 !py-2 !text-[15px] !font-normal leading-snug"
          >
            {note.text}
          </div>
        ))}

        {/* Crimson wax seal accent */}
        <div
          aria-hidden="true"
          className="absolute bottom-[4%] left-[4%] z-20 flex h-9 w-9 items-center justify-center rounded-full bg-[#6b2d38] text-[9px] font-bold uppercase tracking-wider text-[#f5e7c8] shadow-md ring-2 ring-[#8a414d]/60"
        >
          {config.name[0]}
        </div>
      </div>

      {/* Original quote at foot of scrapbook */}
      <p
        className={`sc-handwritten border-t border-dashed border-[#8b5a2b]/35 pt-1.5 text-center text-[18px] italic text-[#3b2a18] ${
          spoilerHidden ? "blur-xs select-none" : ""
        }`}
      >
        “{config.quote}”
      </p>

      <FootprintTrailToNext />
      <div className="text-center text-[0.8em]">{pageNum}</div>
    </div>
  );
}
