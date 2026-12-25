"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { InkDoodleSvg } from "@/data/book-doodles";

interface MapPlace {
  id: string;
  name: string;
  note: string;
  left: string;
  top: string;
}

const HP_MAP_PLACES: MapPlace[] = [
  {
    id: "castle",
    name: "Hogwarts Castle",
    note: "A sprawling hilltop boarding school of shifting staircases, quiet courtyards, and warm autumn halls.",
    left: "39.5%",
    top: "12.5%",
  },
  {
    id: "library",
    name: "The Great Library",
    note: "Endless rows of leather-bound volumes, hushed tables, and dust motes drifting through tall arched windows.",
    left: "61.5%",
    top: "10.5%",
  },
  {
    id: "bridge",
    name: "Stone Bridge",
    note: "A worn stone arch spanning the ravine — the footpath linking the castle grounds to the outer slopes.",
    left: "60.5%",
    top: "49.5%",
  },
  {
    id: "owlery",
    name: "The Owlery",
    note: "A winding circular tower above the trees where morning post departs across the misty valley.",
    left: "90%",
    top: "39.5%",
  },
  {
    id: "common-room",
    name: "Common Room",
    note: "Deep armchairs, crackling hearth fires, and late-evening chatter over essays and warm tea.",
    left: "11%",
    top: "74%",
  },
  {
    id: "boathouse",
    name: "Boathouse",
    note: "Quiet lantern-lit timber docks where first-year arrivals cross the still dark water.",
    left: "41%",
    top: "91.5%",
  },
  {
    id: "hagrid",
    name: "Hagrid's Hut",
    note: "A cosy stone cottage with a tidy garden patch, oversized kettle, and a welcoming fire at the wood's edge.",
    left: "63%",
    top: "91.5%",
  },
];

export function HpBlendedMapSpread({
  zoomPct,
  pan,
  stopFlip,
}: {
  zoomPct: number;
  pan: { x: number; y: number };
  stopFlip: (e: React.SyntheticEvent) => void;
}) {
  const [activePlace, setActivePlace] = useState<MapPlace | null>(null);

  return (
    <div
      onPointerDown={stopFlip}
      onMouseDown={stopFlip}
      onTouchStart={stopFlip}
      onWheel={stopFlip}
      className="fixed inset-x-0 bottom-[58px] top-[52px] z-[170] flex items-center justify-center overflow-auto bg-[#ead8ae]"
      style={{
        touchAction: "pan-x pan-y pinch-zoom",
      }}
    >
      {/* Shared paper background so map blends seamlessly with zero white border or box */}
      <div
        className="relative flex h-full w-full items-center justify-center overflow-hidden"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoomPct / 100})`,
          transformOrigin: "center center",
        }}
      >
        <div className="relative aspect-[1.61/1] max-h-full w-full max-w-[1200px] overflow-hidden">
          {/* Printed artwork blended into the page paper (cropped to hide outer white margin) */}
          <img
            src="/maps/hp-map.png"
            alt="Illustrated map of Hogwarts grounds printed across both pages"
            draggable={false}
            className="h-full w-full object-cover select-none"
            style={{
              transform: "scale(1.035)",
              mixBlendMode: "multiply",
              opacity: 0.94,
              maskImage:
                "radial-gradient(ellipse at center, black 78%, transparent 100%)",
              WebkitMaskImage:
                "radial-gradient(ellipse at center, black 78%, transparent 100%)",
            }}
          />

          {/* Soft centre gutter shadow running right over the map */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 w-[10%] -translate-x-1/2"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, rgba(58,34,12,0.28) 46%, rgba(36,18,6,0.42) 50%, rgba(58,34,12,0.28) 54%, transparent 100%)",
            }}
          />

          {/* Original ink doodles tucked into the empty corner ovals */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[10.5%] top-[13%] flex -translate-x-1/2 -translate-y-1/2 items-center gap-0.5 text-[#4a2f18]/75"
          >
            <InkDoodleSvg kind="spectacles" className="h-5 w-5 sm:h-7 sm:w-7" />
            <InkDoodleSvg kind="wand" className="h-4 w-4 sm:h-6 sm:w-6" />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[88.5%] top-[13%] flex -translate-x-1/2 -translate-y-1/2 items-center gap-0.5 text-[#4a2f18]/75"
          >
            <InkDoodleSvg kind="owl" className="h-5 w-5 sm:h-7 sm:w-7" />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[88.5%] top-[85%] flex -translate-x-1/2 -translate-y-1/2 items-center gap-0.5 text-[#4a2f18]/75"
          >
            <InkDoodleSvg kind="broom" className="h-5 w-5 sm:h-7 sm:w-7" />
          </div>

          {/* Faint walking ink footprints along the curving paths */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1000 620"
            className="pointer-events-none absolute inset-0 h-full w-full text-[#6b2d38]/45"
            fill="currentColor"
          >
            {[
              [285, 385, -18],
              [315, 372, -14],
              [348, 355, -12],
              [382, 336, -15],
              [422, 314, -10],
              [462, 294, -8],
              [508, 286, 4],
              [552, 304, 18],
              [582, 342, 30],
              [602, 392, 22],
              [614, 444, 12],
              [632, 492, 16],
            ].map(([cx, cy, r], i) => (
              <ellipse
                key={i}
                cx={cx}
                cy={cy}
                rx="4.2"
                ry="2.2"
                transform={`rotate(${r} ${cx} ${cy})`}
                className="sc-footprint"
                style={{ animationDelay: `${i * 0.2}s` }}
              />
            ))}
          </svg>

          {/* Real sharp clickable place names printed on the map's blank banners */}
          {HP_MAP_PLACES.map((place) => (
            <button
              key={place.id}
              type="button"
              onClick={() => setActivePlace(place)}
              style={{ left: place.left, top: place.top }}
              className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer whitespace-nowrap bg-transparent px-1 py-0.5 font-serif-display text-[9px] font-bold tracking-[0.03em] text-[#2e1d10] transition hover:text-[#7a1f1f] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#7a1f1f] sm:text-[12px] md:text-[13px]"
            >
              {place.name}
            </button>
          ))}
        </div>
      </div>

      {/* Small calm info card when a place name is tapped */}
      {activePlace && (
        <div
          role="dialog"
          aria-label={activePlace.name}
          className="fixed bottom-16 left-1/2 z-[205] w-[calc(100vw-32px)] max-w-sm -translate-x-1/2 rounded-sm border border-[#6b2d38]/55 bg-[#f7ecd2]/96 p-3.5 text-[#2e1d10] shadow-xl"
        >
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-serif-display text-base font-bold text-[#6b2d38]">
              {activePlace.name}
            </h3>
            <button
              type="button"
              onClick={() => setActivePlace(null)}
              aria-label="Close place note"
              className="rounded p-0.5 text-[#4a2c18] hover:bg-[#8b5a2b]/15"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#3b2a18]">
            {activePlace.note}
          </p>
        </div>
      )}
    </div>
  );
}
