"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";

type Verdict = "HERO" | "VILLAIN" | "MISUNDERSTOOD";

interface Arg {
  id: string;
  side: "FOR" | "AGAINST";
  author: string;
  body: string;
  votes: number;
  sample?: boolean;
}

const INITIAL_ARGS: Arg[] = [
  {
    id: "a1",
    side: "FOR",
    author: "Sample Reader",
    body: "Tends to the statues, keeps meticulous journals, and meets lonely days with quiet gratitude.",
    votes: 11,
    sample: true,
  },
  {
    id: "a2",
    side: "FOR",
    author: "Sample Reader",
    body: "Records every tide faithfully without bitterness or envy toward the world outside the halls.",
    votes: 7,
    sample: true,
  },
  {
    id: "a3",
    side: "AGAINST",
    author: "Sample Reader",
    body: "Overlooks unsettling contradictions in the Other's accounts out of misplaced trust.",
    votes: 4,
    sample: true,
  },
];

const METERS: Array<{ key: string; label: string; initial: number }> = [
  { key: "loyalty", label: "Loyalty", initial: 5 },
  { key: "courage", label: "Courage", initial: 4 },
  { key: "charm", label: "Charm", initial: 4 },
  { key: "chaos", label: "Chaos", initial: 1 },
  { key: "redFlags", label: "Red Flags", initial: 0 },
];

export default function CataloguePreviewPage() {
  const [mobilePage, setMobilePage] = useState<9 | 10>(9);
  const [verdict, setVerdict] = useState<Verdict>("HERO");
  const [secondVote, setSecondVote] = useState<Verdict | null>(null);
  const [ratings, setRatings] = useState<Record<string, number>>(
    Object.fromEntries(METERS.map((m) => [m.key, m.initial]))
  );
  const [impressions, setImpressions] = useState<string[]>([
    "Gentle",
    "Observant",
    "Luminous",
  ]);
  const [wordInput, setWordInput] = useState("");
  const [args, setArgs] = useState<Arg[]>(INITIAL_ARGS);
  const [argSide, setArgSide] = useState<"FOR" | "AGAINST">("FOR");
  const [argBody, setArgBody] = useState("");
  const [portraitSrc, setPortraitSrc] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const forArgs = args.filter((a) => a.side === "FOR");
  const againstArgs = args.filter((a) => a.side === "AGAINST");

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPortraitSrc(String(reader.result || ""));
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleFileArg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!argBody.trim()) return;
    setArgs((prev) => [
      {
        id: `arg-${Date.now()}`,
        side: argSide,
        author: "You",
        body: argBody.trim(),
        votes: 1,
      },
      ...prev,
    ]);
    setArgBody("");
  };

  return (
    <div className="min-h-screen bg-[#26180f] px-2 py-4 sm:px-6 sm:py-6">
      {/* Subtle Top Preview Bar */}
      <div className="mx-auto mb-3 flex max-w-[1220px] flex-wrap items-center justify-between gap-2 text-xs text-[#f0e0b6]">
        <div className="flex items-center gap-3">
          <Link href="/" className="underline underline-offset-4 hover:text-white">
            Back to Library
          </Link>
          <span className="font-mono-note opacity-75">
            1890s Printed Catalogue Preview — Characters Spread
          </span>
        </div>

        {/* Phone single-page switcher */}
        <div className="flex gap-1.5 md:hidden">
          <button
            type="button"
            onClick={() => setMobilePage(9)}
            className={`border px-3 py-1 font-mono-note text-[11px] uppercase ${
              mobilePage === 9
                ? "border-[#f0e0b6] bg-[#7a1f1f] text-[#f4ead2]"
                : "border-[#a57c46] bg-[#3a2415] text-[#f0e0b6]"
            }`}
          >
            Page 9 · Dossier
          </button>
          <button
            type="button"
            onClick={() => setMobilePage(10)}
            className={`border px-3 py-1 font-mono-note text-[11px] uppercase ${
              mobilePage === 10
                ? "border-[#f0e0b6] bg-[#7a1f1f] text-[#f4ead2]"
                : "border-[#a57c46] bg-[#3a2415] text-[#f0e0b6]"
            }`}
          >
            Page 10 · Case File
          </button>
        </div>
      </div>

      {/* TWO-PAGE OPEN CATALOGUE SPREAD (12-column grid per page) */}
      <div className="mx-auto grid max-w-[1220px] grid-cols-1 border-4 border-[#3a2518] shadow-2xl md:grid-cols-2">
        {/* ================= PAGE 9 (LEFT): CHARACTER DOSSIER ================= */}
        <article
          className={`cat-sheet cat-sheet-left relative flex min-h-[700px] flex-col p-6 sm:p-8 ${
            mobilePage === 9 ? "flex" : "hidden md:flex"
          }`}
        >
          {/* Running Header */}
          <header className="space-y-1">
            <div className="flex items-baseline justify-between font-mono-note text-[10px] uppercase tracking-[0.2em] text-[#4a3623]">
              <span>Shelf Mate Book Catalogue</span>
              <span>Section IV · Cast</span>
              <span>No. 01</span>
            </div>
            <div className="cat-double-rule" />
          </header>

          {/* 12-Column Grid Body */}
          <div className="mt-4 grid flex-1 grid-cols-12 gap-x-4 gap-y-4">
            {/* Headline spanning full 12 cols */}
            <div className="col-span-12 border-b border-[#211710]/60 pb-2 text-center">
              <p className="font-mono-note text-[10px] uppercase tracking-[0.24em] text-[#7a1f1f]">
                Keeper of the Journals · Spoiler-Safe Entry
              </p>
              <h1 className="cat-condensed mt-1 text-5xl font-bold text-[#211710] sm:text-6xl">
                Piranesi
              </h1>
              <p className="mt-1 text-xs italic text-[#4a3623]">
                From the volume by Susanna Clarke — Sample Catalogue Plate
              </p>
            </div>

            {/* Main Framed Illustration Plate (7 cols) */}
            <div className="col-span-12 sm:col-span-7">
              <div className="cat-box flex flex-col p-2">
                <div className="relative flex aspect-[4/5] w-full flex-col items-center justify-center overflow-hidden border border-[#211710]/55 bg-[#e6d5b2] p-4 text-center">
                  {portraitSrc ? (
                    <img
                      src={portraitSrc}
                      alt="Piranesi portrait plate"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <>
                      <div className="flex h-full w-full flex-col items-center justify-center border border-dashed border-[#211710]/45 px-4">
                        <p className="font-mono-note text-[10px] uppercase tracking-[0.22em] text-[#5a422c]">
                          Fig. 1 · Plate Reserved
                        </p>
                        <p className="cat-condensed mt-2 text-4xl font-bold tracking-[0.14em] text-[#211710]">
                          P
                        </p>
                        <p className="mt-2 max-w-[180px] text-[11px] italic leading-snug text-[#4a3623]">
                          Add a user image or verified public-domain engraving in{" "}
                          <code className="font-mono-note text-[10px]">
                            /public/engravings
                          </code>
                          .
                        </p>
                      </div>
                    </>
                  )}
                </div>

                <div className="mt-2 flex items-center justify-between gap-2 text-[10px]">
                  <span className="font-mono-note uppercase tracking-wider text-[#4a3623]">
                    First Appears: 0% (Opening)
                  </span>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleUpload}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="cat-btn !px-2 !py-0.5 !text-[10px]"
                  >
                    Upload Plate
                  </button>
                </div>
              </div>
            </div>

            {/* Narrow Right Spec Column (5 cols) */}
            <div className="col-span-12 flex flex-col justify-between gap-3 sm:col-span-5">
              {/* Synopsis Column */}
              <div className="space-y-1.5 border-b border-[#211710]/40 pb-3">
                <h2 className="cat-condensed text-sm font-bold text-[#7a1f1f]">
                  Particulars
                </h2>
                <p className="text-[13px] leading-snug">
                  Catalogues the infinite marble halls, the rise and fall of the
                  tides, and the nesting birds with unfailing devotion and quiet
                  wonder.
                </p>
              </div>

              {/* Ruled Ratings Box */}
              <div className="cat-box space-y-2 p-2.5">
                <h2 className="cat-condensed border-b border-[#211710]/40 pb-1 text-xs font-bold">
                  Disposition Index (1–5)
                </h2>
                {METERS.map((m) => {
                  const val = ratings[m.key] ?? 0;
                  return (
                    <div
                      key={m.key}
                      className="flex items-center justify-between gap-1 text-[11px]"
                    >
                      <span className="w-16 font-semibold">{m.label}</span>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() =>
                              setRatings((p) => ({ ...p, [m.key]: n }))
                            }
                            aria-label={`${m.label} ${n} of 5`}
                            className={`h-3 w-3 border border-[#211710] transition ${
                              val >= n
                                ? m.key === "redFlags"
                                  ? "border-[#7a1f1f] bg-[#7a1f1f]"
                                  : "bg-[#211710]"
                                : "bg-transparent hover:bg-[#211710]/20"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="font-mono-note w-6 text-right text-[10px]">
                        {val}/5
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* One-Word Impressions */}
              <div className="cat-box space-y-1.5 p-2.5">
                <div className="flex items-center justify-between border-b border-[#211710]/40 pb-1">
                  <h2 className="cat-condensed text-xs font-bold">
                    Impressions
                  </h2>
                  <span className="font-mono-note text-[9px]">
                    {impressions.length}/3
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {impressions.map((w, i) => (
                    <span
                      key={`${w}-${i}`}
                      className="border border-[#211710]/65 px-2 py-0.5 text-[11px] font-semibold italic"
                    >
                      {w}
                    </span>
                  ))}
                </div>
                {impressions.length < 3 && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const word = wordInput.trim().split(/\s+/)[0];
                      if (!word) return;
                      setImpressions((p) => [...p, word]);
                      setWordInput("");
                    }}
                    className="flex gap-1 pt-1"
                  >
                    <input
                      value={wordInput}
                      onChange={(e) => setWordInput(e.target.value)}
                      placeholder="One word..."
                      className="cat-input !text-[11px]"
                    />
                    <button type="submit" className="cat-btn !px-2 !py-0.5">
                      Add
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>

          {/* Running Footer / Folio */}
          <footer className="mt-5 flex items-center justify-between border-t border-[#211710]/60 pt-2 font-mono-note text-[10px] uppercase tracking-wider text-[#4a3623]">
            <span>Sample Entry · Safe</span>
            <span className="text-sm font-bold text-[#211710]">9</span>
            <span>Piranesi</span>
          </footer>
        </article>

        {/* ================= PAGE 10 (RIGHT): VERDICT & CASE FILE ================= */}
        <article
          className={`cat-sheet cat-sheet-right relative flex min-h-[700px] flex-col p-6 sm:p-8 ${
            mobilePage === 10 ? "flex" : "hidden md:flex"
          }`}
        >
          {/* Running Header */}
          <header className="space-y-1">
            <div className="flex items-baseline justify-between font-mono-note text-[10px] uppercase tracking-[0.2em] text-[#4a3623]">
              <span>Public Record</span>
              <span>Verdict &amp; Case File</span>
              <span>Piranesi</span>
            </div>
            <div className="cat-double-rule" />
          </header>

          {/* 12-Column Grid Body */}
          <div className="mt-4 grid flex-1 grid-cols-12 gap-x-4 gap-y-4">
            <div className="col-span-12 border-b border-[#211710]/60 pb-2 text-center">
              <p className="font-mono-note text-[10px] uppercase tracking-[0.24em] text-[#7a1f1f]">
                Reader Determination
              </p>
              <h2 className="cat-condensed mt-1 text-4xl font-bold text-[#211710] sm:text-5xl">
                The Case File
              </h2>
            </div>

            {/* Ruled Verdict Stamp Box (12 cols) */}
            <div className="cat-box col-span-12 flex flex-wrap items-center justify-between gap-3 p-3.5">
              <div className="space-y-2">
                <p className="cat-condensed text-xs font-bold tracking-[0.12em]">
                  Cast Official Verdict{" "}
                  <span className="font-sans text-[10px] font-normal lowercase italic opacity-75">
                    (sample tallies included)
                  </span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(["HERO", "VILLAIN", "MISUNDERSTOOD"] as Verdict[]).map((v) => {
                    const active = (secondVote || verdict) === v;
                    return (
                      <button
                        key={v}
                        type="button"
                        onClick={() =>
                          verdict && secondVote !== null
                            ? setSecondVote(v)
                            : setVerdict(v)
                        }
                        className={`cat-btn ${active ? "cat-btn-accent" : ""}`}
                      >
                        {v}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] italic text-[#4a3623]">
                  {secondVote
                    ? `View recorded: ${verdict} -> ${secondVote}.`
                    : "After finishing this book, vote again to record any change of heart."}
                </p>
              </div>

              <div className="cat-ink-stamp">{secondVote || verdict}</div>
            </div>

            {/* Narrow Two-Column Ruled Arguments: FOR (6 cols) | AGAINST (6 cols) */}
            <div className="col-span-12 grid grid-cols-1 gap-3 sm:col-span-12 sm:grid-cols-2">
              <div className="cat-box flex flex-col p-3">
                <h3 className="cat-condensed mb-2 border-b-2 border-[#211710] pb-1 text-sm font-bold">
                  Arguments For ({forArgs.length})
                </h3>
                <div className="space-y-2.5 divide-y divide-[#211710]/25">
                  {forArgs.map((a) => (
                    <div key={a.id} className="pt-2 first:pt-0">
                      <p className="text-[12.5px] leading-snug">{a.body}</p>
                      <div className="mt-1.5 flex items-center justify-between font-mono-note text-[10px]">
                        <span className="opacity-70">
                          {a.author}
                          {a.sample ? " (sample)" : ""}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setArgs((prev) =>
                              prev.map((x) =>
                                x.id === a.id ? { ...x, votes: x.votes + 1 } : x
                              )
                            )
                          }
                          className="border border-[#211710]/60 px-1.5 py-0.5 hover:bg-[#211710] hover:text-[#f4ead2]"
                        >
                          + {a.votes}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="cat-box flex flex-col p-3">
                <h3 className="cat-condensed mb-2 border-b-2 border-[#7a1f1f] pb-1 text-sm font-bold text-[#7a1f1f]">
                  Arguments Against ({againstArgs.length})
                </h3>
                <div className="space-y-2.5 divide-y divide-[#211710]/25">
                  {againstArgs.map((a) => (
                    <div key={a.id} className="pt-2 first:pt-0">
                      <p className="text-[12.5px] leading-snug">{a.body}</p>
                      <div className="mt-1.5 flex items-center justify-between font-mono-note text-[10px]">
                        <span className="opacity-70">
                          {a.author}
                          {a.sample ? " (sample)" : ""}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setArgs((prev) =>
                              prev.map((x) =>
                                x.id === a.id ? { ...x, votes: x.votes + 1 } : x
                              )
                            )
                          }
                          className="border border-[#7a1f1f]/60 px-1.5 py-0.5 text-[#7a1f1f] hover:bg-[#7a1f1f] hover:text-[#f4ead2]"
                        >
                          + {a.votes}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Printed-in Filing Form (12 cols) */}
            <form
              onSubmit={handleFileArg}
              className="cat-box col-span-12 space-y-2 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="cat-condensed text-xs font-bold">
                  File a New Argument
                </span>
                <div className="flex gap-1">
                  {(["FOR", "AGAINST"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setArgSide(s)}
                      className={`cat-btn !px-2 !py-0.5 !text-[10px] ${
                        argSide === s ? "cat-btn-accent" : ""
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <input
                  value={argBody}
                  onChange={(e) => setArgBody(e.target.value)}
                  placeholder={`Record your statement ${argSide.toLowerCase()}...`}
                  className="cat-input"
                />
                <button type="submit" className="cat-btn cat-btn-accent shrink-0">
                  Submit
                </button>
              </div>
            </form>
          </div>

          {/* Running Footer / Folio */}
          <footer className="mt-5 flex items-center justify-between border-t border-[#211710]/60 pt-2 font-mono-note text-[10px] uppercase tracking-wider text-[#4a3623]">
            <span>Printed Record</span>
            <span className="text-sm font-bold text-[#211710]">10</span>
            <span>End of Dossier</span>
          </footer>
        </article>
      </div>
    </div>
  );
}
