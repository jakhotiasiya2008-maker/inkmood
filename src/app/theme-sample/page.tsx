import Link from "next/link";
import { USE_UPDATE } from "@/lib/feature-flags";

const SWATCHES = [
  { name: "Espresso", hex: "#261810", text: "#f5ebd6", note: "Backdrop & rim" },
  { name: "Coffee", hex: "#3e271a", text: "#f5ebd6", note: "Buttons & wood" },
  { name: "Caramel", hex: "#9c6639", text: "#fdf6e8", note: "Warm accents" },
  { name: "Cream Paper", hex: "#f5ebd6", text: "#22160f", note: "Pages & notes" },
  { name: "Candlelight", hex: "#f2cf83", text: "#22160f", note: "Soft lamp glow" },
  { name: "Autumn Rust", hex: "#8f3d24", text: "#fdf6e8", note: "Active & seals" },
  { name: "Pressed Leaf", hex: "#5d6949", text: "#fdf6e8", note: "Botanical hint" },
];

const CUTOUT_LETTERS = [
  { ch: "M", bg: "#f5ebd6", fg: "#261810", rot: "-4deg" },
  { ch: "O", bg: "#3e271a", fg: "#f2cf83", rot: "3deg" },
  { ch: "O", bg: "#8f3d24", fg: "#f5ebd6", rot: "-2deg" },
  { ch: "D", bg: "#e9d8b8", fg: "#22160f", rot: "4deg" },
  { ch: " ", bg: "transparent", fg: "transparent", rot: "0deg" },
  { ch: "B", bg: "#9c6639", fg: "#fdf6e8", rot: "-3deg" },
  { ch: "O", bg: "#f5ebd6", fg: "#22160f", rot: "2deg" },
  { ch: "A", bg: "#5d6949", fg: "#f5ebd6", rot: "-4deg" },
  { ch: "R", bg: "#261810", fg: "#f5ebd6", rot: "3deg" },
  { ch: "D", bg: "#e9d8b8", fg: "#8f3d24", rot: "-2deg" },
];

export default function ThemeSamplePage() {
  if (!USE_UPDATE) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#261810] p-8 text-center text-[#f5ebd6]">
        <h1 className="text-3xl font-semibold">Theme preview is off</h1>
        <p className="mt-2 max-w-md text-[#dfccb0]">
          Set <code className="rounded bg-white/10 px-1.5 py-0.5">USE_UPDATE = true</code> in{" "}
          <code className="rounded bg-white/10 px-1.5 py-0.5">src/lib/feature-flags.ts</code> to preview the update.
        </p>
        <Link
          href="/"
          className="mt-6 rounded border border-[#a57c46] bg-[#4a2c18] px-4 py-2 text-sm font-semibold text-[#f3e4bd] hover:bg-[#5b3820]"
        >
          Back to library
        </Link>
      </main>
    );
  }

  return (
    <main className="im-v2 im-v2-candle-glow min-h-screen px-4 py-8 text-[#f5ebd6] sm:px-8 sm:py-12">
      <div className="mx-auto max-w-5xl space-y-10">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#f2cf83]/20 pb-5">
          <div>
            <p className="text-[12px] uppercase tracking-[0.24em] text-[#f2cf83]/85">
              Stage 1 · Theme Sample · USE_UPDATE = true
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#f5ebd6] sm:text-4xl">
              Coffee, Candlelight &amp; Cream Paper
            </h1>
          </div>
          <Link
            href="/"
            className="rounded border border-[#9c6639] bg-[#3e271a] px-4 py-2 text-[15px] font-semibold text-[#f5ebd6] transition hover:bg-[#513423]"
          >
            ← Back to Library
          </Link>
        </header>

        {/* Note about reference images */}
        <p className="rounded border border-[#f2cf83]/25 bg-[#3e271a]/55 px-4 py-3 text-[15.5px] leading-relaxed text-[#ecdcc1]">
          Note: No reference images were attached to this message, so this sample follows your written brief (coffee and caramel browns, cream paper, candlelight, autumn details, torn paper, pressed flowers, newspaper columns, ransom-note cutout letters for mood-board headings only, and dark academia collage). Bookshelves stay photographic.
        </p>

        {/* 1. Colour Palette */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-wide text-[#f2cf83]">
            Palette
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {SWATCHES.map((s) => (
              <div
                key={s.name}
                className="overflow-hidden rounded-[3px] border border-[#f5ebd6]/15 shadow-md"
              >
                <div
                  className="flex h-20 items-end p-2.5 text-[12px] font-semibold"
                  style={{ backgroundColor: s.hex, color: s.text }}
                >
                  {s.hex}
                </div>
                <div className="bg-[#f5ebd6] px-2.5 py-2 text-[#22160f]">
                  <p className="text-[14px] font-semibold leading-tight">{s.name}</p>
                  <p className="text-[12px] text-[#5e4736]">{s.note}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Torn Paper + Pressed Leaf + Newspaper Columns */}
        <section className="grid gap-6 md:grid-cols-12">
          <article className="im-v2-torn relative p-7 text-[#22160f] sm:p-9 md:col-span-7">
            {/* Simple original pressed botanical leaf SVG */}
            <svg
              aria-hidden="true"
              viewBox="0 0 80 120"
              className="pointer-events-none absolute right-4 top-3 h-20 w-14 text-[#5d6949]/45"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
            >
              <path d="M40 112 C42 75 40 42 42 10" />
              <path d="M41 84 C20 76 14 58 18 46 C28 50 38 62 41 84 Z" fill="currentColor" fillOpacity="0.16" />
              <path d="M41 64 C62 58 68 40 62 28 C52 34 44 46 41 64 Z" fill="currentColor" fillOpacity="0.16" />
              <path d="M41 44 C26 36 22 22 26 14 C34 18 40 28 41 44 Z" fill="currentColor" fillOpacity="0.12" />
            </svg>

            <p className="pr-14 text-[12px] uppercase tracking-[0.2em] text-[#8f3d24]">
              Newspaper Columns · Torn Paper
            </p>
            <h2 className="mt-1 border-b border-t border-[#3e271a]/45 py-2 text-2xl font-semibold sm:text-3xl">
              An Evening Table for Slow Readers
            </h2>
            <p className="im-v2-news-cols mt-4 text-[16.5px] leading-[1.62] text-[#2a1c13]">
              Every book carries its own room: the warmth of roasted coffee on a rainy afternoon, a quiet candle beside the armchair, and folded scraps left behind by earlier readers. Cream paper keeps long passages effortless to read, while autumn rust marks only what deserves your eye—active chapters, finished passport stamps, and sealed wax notes waiting further ahead.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#3e271a]/20 pt-4">
              <button
                type="button"
                className="rounded-[3px] border border-[#8f3d24] bg-[#8f3d24] px-4 py-1.5 text-[15px] font-semibold text-[#fdf6e8] transition hover:bg-[#76311c]"
              >
                Active Accent
              </button>
              <button
                type="button"
                className="rounded-[3px] border border-[#9c6639] bg-[#3e271a] px-4 py-1.5 text-[15px] font-semibold text-[#f5ebd6] transition hover:bg-[#523422]"
              >
                Primary Coffee
              </button>
              <button
                type="button"
                className="rounded-[3px] border border-[#3e271a]/35 bg-[#e9d8b8] px-4 py-1.5 text-[15px] font-semibold text-[#22160f] transition hover:bg-[#dfd0b2]"
              >
                Quiet Paper
              </button>
            </div>
          </article>

          {/* 3. Dark Academia Collage + Ransom-Note Cutout Heading (Mood Boards ONLY) */}
          <aside className="flex flex-col justify-between gap-5 rounded-[4px] border border-[#f2cf83]/20 bg-[#1e130c]/80 p-6 md:col-span-5">
            <div className="space-y-3">
              <p className="text-[12px] uppercase tracking-[0.2em] text-[#f2cf83]/80">
                Mood-Board Headings Only
              </p>
              <div
                aria-label="Mood board"
                className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2 text-[22px] sm:text-[24px]"
              >
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  {CUTOUT_LETTERS.slice(0, 4).map((l, idx) => (
                    <span
                      key={idx}
                      className="im-v2-cutout"
                      style={{
                        backgroundColor: l.bg,
                        color: l.fg,
                        transform: `rotate(${l.rot})`,
                      }}
                    >
                      {l.ch}
                    </span>
                  ))}
                </span>
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  {CUTOUT_LETTERS.slice(5).map((l, idx) => (
                    <span
                      key={idx}
                      className="im-v2-cutout"
                      style={{
                        backgroundColor: l.bg,
                        color: l.fg,
                        transform: `rotate(${l.rot})`,
                      }}
                    >
                      {l.ch}
                    </span>
                  ))}
                </span>
              </div>
              <p className="text-[15px] italic text-[#dfccb0]">
                Cutout letters stay strictly on mood-board headings—never on body text or navigation.
              </p>
            </div>

            {/* Layered Dark Academia Collage Preview (zero overlap on mobile) */}
            <div className="flex flex-col gap-3 rounded-[3px] border border-[#9c6639]/35 bg-[#2a1b12] p-4 shadow-inner">
              <div className="w-fit max-w-[85%] -rotate-2 rounded-[2px] border border-[#9c6639]/45 bg-[#f5ebd6] p-3 text-[#22160f] shadow-lg">
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#8f3d24]">
                  Keepsake
                </p>
                <p className="mt-1 font-handwritten text-[19px] leading-snug">
                  “Rain on leaded glass &amp; cedar.”
                </p>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span
                  aria-hidden="true"
                  className="mb-wax-seal ml-4"
                  style={{ background: "radial-gradient(circle at 35% 30%, #b35234, #7c311b 70%, #4d1b0d 100%)" }}
                >
                  40
                </span>
                <div className="max-w-[75%] rotate-1 rounded-[2px] border border-[#f2cf83]/30 bg-[#3e271a] p-3 text-[#f5ebd6] shadow-lg">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#f2cf83]">
                    Autumn Note
                  </p>
                  <p className="mt-1 text-[13.5px] italic text-[#e9d8b8]">
                    Warm coffee · Quiet chapter
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </section>

        {/* Next Stages Roadmap */}
        <footer className="border-t border-[#f2cf83]/20 pt-5 text-[14.5px] text-[#d6c2a5]">
          <strong className="text-[#f2cf83]">Up next (waiting for approval):</strong>{" "}
          Contents spread → Overview → Reviews → Chapter comments → Debates → Character sketches → Playlists → Mood boards → My Mementos.
        </footer>
      </div>
    </main>
  );
}
