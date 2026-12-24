"use client";

import React, { useRef, useState } from "react";
import { ArrowBigUp, ArrowLeft, Music, Plus, Trash2 } from "lucide-react";
import type {
  CaseArgument,
  CharacterMeters,
  CharacterOpinion,
  CharacterRecord,
  CharacterVerdict,
  SpoilerMode,
} from "@/lib/library-store";

const VERDICT_LABEL: Record<CharacterVerdict, string> = {
  hero: "Hero",
  villain: "Villain",
  misunderstood: "Misunderstood",
};

const OPINION_LABEL: Record<CharacterOpinion["kind"], string> = {
  theory: "Theory",
  what_if: "Opinion / What if",
  letter: "Letter",
};

const METER_ROWS: Array<{ key: keyof CharacterMeters; label: string }> = [
  { key: "loyalty", label: "Loyalty" },
  { key: "courage", label: "Courage" },
  { key: "charm", label: "Charm" },
  { key: "chaos", label: "Chaos" },
  { key: "redFlags", label: "Red flags" },
];

function getInitials(name: string) {
  return name
    .replace(/^The\s+/i, "")
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function VintagePortrait({
  name,
  image,
  size = "sm",
}: {
  name: string;
  image?: string;
  size?: "sm" | "lg";
}) {
  const cls = size === "lg" ? "h-28 w-22" : "h-16 w-12";
  if (image) {
    return (
      <div
        className={`portrait-frame ${cls} shrink-0 overflow-hidden rounded-t-full rounded-b-sm`}
      >
        <img src={image} alt={name} className="h-full w-full object-cover" />
      </div>
    );
  }
  return (
    <div
      className={`portrait-frame ${cls} relative flex shrink-0 flex-col items-center justify-end overflow-hidden rounded-t-full rounded-b-sm`}
    >
      <svg
        viewBox="0 0 80 100"
        className="h-full w-full text-[#4d3520]/42"
        fill="currentColor"
        aria-hidden="true"
      >
        <circle cx="40" cy="37" r="14" />
        <path d="M16 95 C16 66, 26 57, 40 57 C54 57, 64 66, 64 95 Z" />
      </svg>
      <span
        className={`absolute top-1.5 font-semibold tracking-[0.14em] text-[#4a3119] ${
          size === "lg" ? "text-[11px]" : "text-[9px]"
        }`}
      >
        {getInitials(name)}
      </span>
    </div>
  );
}

function CornerFlourish({ position }: { position: "tl" | "tr" | "bl" | "br" }) {
  const posClass =
    position === "tl"
      ? "-left-2 -top-2"
      : position === "tr"
      ? "-right-2 -top-2 -scale-x-100"
      : position === "bl"
      ? "-bottom-2 -left-2 -scale-y-100"
      : "-bottom-2 -right-2 -scale-x-100 -scale-y-100";
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute select-none text-[11px] opacity-35 ${posClass}`}
    >
      ❦
    </span>
  );
}

function BackToCastButton({ onBack }: { onBack: () => void }) {
  return (
    <button
      type="button"
      onClick={onBack}
      className="inline-flex items-center gap-1 text-xs font-semibold text-[#5b4125] underline-offset-4 hover:text-[#6b2d38] hover:underline"
    >
      <ArrowLeft className="h-3.5 w-3.5" /> Back to cast
    </button>
  );
}

/**
 * SCREEN 1: GALLERY (LEFT PAGE)
 * When a character is selected, switches to SCREEN 2: CHARACTER SPREAD (LEFT).
 */
export function CastLeftPage({
  characters,
  selectedId,
  progressPct,
  spoilerMode,
  onSelect,
  onUpdateCharacters,
}: {
  characters: CharacterRecord[];
  selectedId: string | null;
  progressPct: number;
  spoilerMode: SpoilerMode;
  onSelect: (id: string | null) => void;
  onUpdateCharacters: (next: CharacterRecord[]) => void;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState("");
  const [newSpoilerPct, setNewSpoilerPct] = useState(0);
  const [newImage, setNewImage] = useState<string | undefined>(undefined);
  const [wordInput, setWordInput] = useState("");
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const imgInputRef = useRef<HTMLInputElement>(null);

  const selected = characters.find((c) => c.id === selectedId) ?? null;

  const updateChar = (id: string, patch: Partial<CharacterRecord>) => {
    onUpdateCharacters(
      characters.map((c) => (c.id === id ? { ...c, ...patch } : c))
    );
  };

  const handleNewImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setNewImage(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const handleAddChar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created: CharacterRecord = {
      id: `char-${Date.now()}`,
      name: newName.trim(),
      roleNote: newRole.trim() || "Short line pending",
      spoilerPct: Math.max(0, Math.min(100, newSpoilerPct)),
      sampleVotes: { hero: 0, villain: 0, misunderstood: 0 },
      myInitialVote: null,
      myFinalVote: null,
      meters: { loyalty: 3, courage: 3, charm: 3, chaos: 2, redFlags: 1 },
      impressions: [],
      traits: [],
      quotes: [],
      songLinks: [],
      images: newImage
        ? [{ id: `ci-${Date.now()}`, src: newImage, label: newName.trim() }]
        : [],
      caseFile: [],
      opinions: [],
    };
    onUpdateCharacters([...characters, created]);
    setNewName("");
    setNewRole("");
    setNewSpoilerPct(0);
    setNewImage(undefined);
    setAddOpen(false);
  };

  // SCREEN 2 — LEFT PAGE (STYLED)
  if (selected) {
    const meters: CharacterMeters = selected.meters || {
      loyalty: 3,
      courage: 3,
      charm: 3,
      chaos: 2,
      redFlags: 1,
    };
    const impressions = selected.impressions || [];
    const maxReached = impressions.length >= 3;

    return (
      <div className="relative flex flex-1 flex-col gap-3.5 text-[13px]">
        <CornerFlourish position="tl" />
        <CornerFlourish position="br" />

        <div className="flex items-center justify-between">
          <BackToCastButton onBack={() => onSelect(null)} />
          <span className="text-[11px] opacity-60">🌿</span>
        </div>

        <div className="flex items-center gap-4 border-b border-[#8b5a2b]/25 pb-3.5">
          <VintagePortrait
            name={selected.name}
            image={selected.images[0]?.src}
            size="lg"
          />
          <div className="min-w-0 space-y-1">
            <p className="font-mono-note text-[9px] uppercase tracking-[0.22em] text-[#7a522c]">
              Character Dossier
            </p>
            <h2 className="text-[1.55em] font-semibold leading-tight text-[#2a1c10]">
              {selected.name}
            </h2>
            <p className="text-[12px] italic leading-snug text-[#5b4125]">
              {selected.roleNote}
            </p>
          </div>
        </div>

        {/* Up to 3 one-word impressions as handwritten notes */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="font-mono-note text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7a522c]">
              One-word impressions
            </p>
            <span className="font-mono-note text-[10px] opacity-65">
              {impressions.length}/3
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {impressions.map((w, i) => (
              <span
                key={`${w}-${i}`}
                style={{ transform: `rotate(${i % 2 === 0 ? -2 : 2}deg)` }}
                className="font-handwritten inline-flex items-center gap-1 rounded border border-[#8b5a2b]/25 bg-[#faf3de]/85 px-2.5 py-0.5 text-[19px] leading-tight text-[#3b2a18] shadow-xs"
              >
                {w}
                <button
                  type="button"
                  onClick={() =>
                    updateChar(selected.id, {
                      impressions: impressions.filter((_, idx) => idx !== i),
                    })
                  }
                  aria-label={`Remove ${w}`}
                  className="font-sans text-[10px] opacity-45 hover:opacity-100"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          {!maxReached && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const word = wordInput.trim().split(/\s+/)[0];
                if (!word || impressions.length >= 3) return;
                updateChar(selected.id, { impressions: [...impressions, word] });
                setWordInput("");
              }}
              className="flex gap-1.5"
            >
              <input
                value={wordInput}
                onChange={(e) => setWordInput(e.target.value)}
                placeholder="One word..."
                className="flex-1 rounded border border-[#8b5a2b]/35 bg-[#faf3e2] px-2.5 py-1 text-[12px] outline-none"
              />
              <button
                type="submit"
                className="im-book-btn !px-2.5 !py-1 !text-[11px]"
              >
                Add
              </button>
            </form>
          )}
        </div>

        {/* Ink-style 1-5 meters */}
        <div className="space-y-2 border-t border-[#8b5a2b]/25 pt-3">
          <p className="font-mono-note text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7a522c]">
            Ink Character Meters
          </p>
          {METER_ROWS.map((row) => {
            const val = meters[row.key];
            return (
              <div
                key={row.key}
                className="flex items-center justify-between text-[12px]"
              >
                <span className="w-20 font-medium text-[#3b2a18]">
                  {row.label}
                </span>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() =>
                        updateChar(selected.id, {
                          meters: { ...meters, [row.key]: n },
                        })
                      }
                      aria-label={`${row.label} ${n} of 5`}
                      className={`h-4 w-4 rounded-full border border-[#3b2a18]/55 transition ${
                        val >= n
                          ? row.key === "redFlags"
                            ? "bg-[#6b2d38]"
                            : "bg-[#3b2a18]"
                          : "bg-transparent hover:bg-[#3b2a18]/20"
                      }`}
                    />
                  ))}
                </div>
                <span className="font-mono-note w-7 text-right text-[10px] opacity-65">
                  {val}/5
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // SCREEN 1 — GALLERY (LEFT HALF, STYLED)
  const leftCards = characters.filter((_, i) => i % 2 === 0);

  return (
    <div className="relative flex flex-1 flex-col gap-3 text-[13px]">
      <CornerFlourish position="tl" />

      <div className="flex items-center justify-between border-b border-[#8b5a2b]/25 pb-2.5">
        <div>
          <p className="font-mono-note text-[9px] uppercase tracking-[0.22em] text-[#7a522c]">
            Dramatis Personae
          </p>
          <h2 className="text-[1.45em] font-semibold leading-tight text-[#2a1c10]">
            Cast of characters
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen((o) => !o)}
          className="im-book-btn inline-flex items-center gap-1 !px-2.5 !py-1 !text-[11px]"
        >
          <Plus className="h-3 w-3" /> Add character
        </button>
      </div>

      {addOpen && (
        <form
          onSubmit={handleAddChar}
          className="space-y-1.5 rounded border border-[#8b5a2b]/40 bg-[#faf3de]/85 p-2.5 text-[12px] shadow-xs"
        >
          <input
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Character name"
            className="w-full rounded border border-[#8b5a2b]/35 bg-[#fffaf0] px-2.5 py-1 outline-none"
          />
          <input
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            placeholder="Short one-line description"
            className="w-full rounded border border-[#8b5a2b]/35 bg-[#fffaf0] px-2.5 py-1 outline-none"
          />
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1 text-[11px]">
              First appears (%):
              <input
                type="number"
                min={0}
                max={100}
                value={newSpoilerPct}
                onChange={(e) => setNewSpoilerPct(Number(e.target.value))}
                className="w-14 rounded border border-[#8b5a2b]/35 bg-[#fffaf0] px-2 py-0.5 outline-none"
              />
            </label>
            <input
              ref={imgInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleNewImage}
            />
            <button
              type="button"
              onClick={() => imgInputRef.current?.click()}
              className="text-[11px] underline"
            >
              {newImage ? "Image added" : "Upload image"}
            </button>
          </div>
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="text-[11px] underline"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="im-book-btn !px-2.5 !py-0.5 !text-[11px]"
            >
              Save character
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5 pt-0.5">
        {leftCards.map((ch) => {
          const hidden =
            spoilerMode !== "all" &&
            ch.spoilerPct > 0 &&
            progressPct < ch.spoilerPct &&
            !revealedIds[ch.id];
          if (hidden) {
            return (
              <div
                key={ch.id}
                className="flex items-center justify-between rounded border border-dashed border-[#8b5a2b]/35 bg-[#f6ebd0]/50 p-2.5"
              >
                <span className="text-[12px] italic">
                  Hidden character ({ch.spoilerPct}%+ spoiler)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setRevealedIds((p) => ({ ...p, [ch.id]: true }))
                  }
                  className="im-book-btn !px-2 !py-0.5 !text-[10px]"
                >
                  Reveal
                </button>
              </div>
            );
          }
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => onSelect(ch.id)}
              className="group flex w-full items-center gap-3.5 rounded-md border border-[#8b5a2b]/28 bg-[#f9f0d8]/65 p-2.5 text-left transition hover:-translate-y-0.5 hover:bg-[#faf3de] hover:shadow-xs"
            >
              <VintagePortrait name={ch.name} image={ch.images[0]?.src} />
              <div className="min-w-0">
                <p className="font-semibold leading-tight text-[#2a1c10] group-hover:text-[#6b2d38]">
                  {ch.name}{" "}
                  {ch.isSample && (
                    <span className="text-[10px] font-normal italic opacity-65">
                      (Sample)
                    </span>
                  )}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[11px] italic leading-snug text-[#5b4125]">
                  {ch.roleNote}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * SCREEN 1: GALLERY (RIGHT PAGE)
 * When a character is selected, switches to SCREEN 2: RIGHT PAGE (Wax-seal Verdict + Case File).
 */
export function CastRightPage({
  characters,
  selectedId,
  progressPct,
  spoilerMode,
  isFinished,
  onSelect,
  onUpdateCharacters,
}: {
  characters: CharacterRecord[];
  selectedId: string | null;
  progressPct: number;
  spoilerMode: SpoilerMode;
  isFinished: boolean;
  onSelect: (id: string | null) => void;
  onUpdateCharacters: (next: CharacterRecord[]) => void;
}) {
  const [stampNonce, setStampNonce] = useState(0);
  const [argSide, setArgSide] = useState<"for" | "against">("for");
  const [argBody, setArgBody] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const selected = characters.find((c) => c.id === selectedId) ?? null;

  const updateChar = (id: string, patch: Partial<CharacterRecord>) => {
    onUpdateCharacters(
      characters.map((c) => (c.id === id ? { ...c, ...patch } : c))
    );
  };

  // SCREEN 2 — RIGHT PAGE (VERDICT WAX SEAL + CASE FILE)
  if (selected) {
    const activeVote = selected.myFinalVote || selected.myInitialVote;
    const handleVote = (v: CharacterVerdict) => {
      setStampNonce((n) => n + 1);
      if (isFinished && selected.myInitialVote) {
        updateChar(selected.id, { myFinalVote: v });
      } else {
        updateChar(selected.id, { myInitialVote: v });
      }
    };

    const counts = {
      hero: selected.sampleVotes.hero + (activeVote === "hero" ? 1 : 0),
      villain: selected.sampleVotes.villain + (activeVote === "villain" ? 1 : 0),
      misunderstood:
        selected.sampleVotes.misunderstood +
        (activeVote === "misunderstood" ? 1 : 0),
    };

    const handleAddArg = (e: React.FormEvent) => {
      e.preventDefault();
      if (!argBody.trim()) return;
      const arg: CaseArgument = {
        id: `arg-${Date.now()}`,
        side: argSide,
        author: "You",
        body: argBody.trim(),
        upvotes: 1,
        replies: [],
      };
      updateChar(selected.id, { caseFile: [arg, ...selected.caseFile] });
      setArgBody("");
    };

    const handleReply = (argId: string) => {
      const txt = (replyDrafts[argId] || "").trim();
      if (!txt) return;
      updateChar(selected.id, {
        caseFile: selected.caseFile.map((a) =>
          a.id === argId
            ? {
                ...a,
                replies: [
                  ...a.replies,
                  { id: `r-${Date.now()}`, author: "You", body: txt },
                ],
              }
            : a
        ),
      });
      setReplyDrafts((p) => ({ ...p, [argId]: "" }));
    };

    return (
      <div className="relative flex flex-1 flex-col gap-3 text-[13px]">
        <CornerFlourish position="tr" />
        <CornerFlourish position="bl" />

        <BackToCastButton onBack={() => onSelect(null)} />

        {/* Verdict Vote with Crimson Wax Seal */}
        <div className="flex items-center justify-between gap-3 rounded-md border border-[#8b5a2b]/30 bg-[#f9f0d8]/70 p-3">
          <div className="space-y-1.5">
            <p className="font-mono-note text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7a522c]">
              Verdict{" "}
              <span className="font-sans font-normal lowercase italic opacity-75">
                (sample tallies)
              </span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(["hero", "villain", "misunderstood"] as CharacterVerdict[]).map(
                (v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => handleVote(v)}
                    className="im-book-btn !px-2.5 !py-1 !text-[11px]"
                    style={{
                      background: activeVote === v ? "#6b2d38" : "#4a2c18",
                    }}
                  >
                    {VERDICT_LABEL[v]} ({counts[v]})
                  </button>
                )
              )}
            </div>
            {isFinished && selected.myInitialVote && (
              <p className="text-[11px] italic text-[#5b4125]">
                {selected.myFinalVote
                  ? `View changed: ${VERDICT_LABEL[selected.myInitialVote]} → ${VERDICT_LABEL[selected.myFinalVote]}`
                  : "Book finished — cast your second vote above."}
              </p>
            )}
          </div>

          {activeVote ? (
            <div key={stampNonce} className="wax-seal shrink-0">
              {VERDICT_LABEL[activeVote]}
            </div>
          ) : (
            <div className="flex h-[66px] w-[66px] shrink-0 items-center justify-center rounded-full border border-dashed border-[#8b5a2b]/45 text-center text-[10px] italic opacity-65">
              No seal
            </div>
          )}
        </div>

        {/* Case File */}
        <div className="space-y-2">
          <p className="font-mono-note text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7a522c]">
            The Case File
          </p>
          <form onSubmit={handleAddArg} className="flex flex-col gap-1.5">
            <div className="flex gap-1.5">
              {(["for", "against"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setArgSide(s)}
                  className="im-book-btn !px-2.5 !py-0.5 !text-[10px] uppercase tracking-wider"
                  style={{
                    background: argSide === s ? "#6b2d38" : "#4a2c18",
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="flex gap-1.5">
              <input
                value={argBody}
                onChange={(e) => setArgBody(e.target.value)}
                placeholder={`Argument ${argSide}...`}
                className="flex-1 rounded border border-[#8b5a2b]/35 bg-[#faf3e2] px-2.5 py-1 text-[12px] outline-none"
              />
              <button
                type="submit"
                className="im-book-btn !px-2.5 !py-1 !text-[11px]"
              >
                Post
              </button>
            </div>
          </form>

          <div className="space-y-1.5">
            {selected.caseFile.map((a) => (
              <div
                key={a.id}
                className="rounded-md border border-[#8b5a2b]/25 bg-[#faf2dc]/75 p-2.5 text-[12px]"
              >
                <div className="flex items-start gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateChar(selected.id, {
                        caseFile: selected.caseFile.map((x) =>
                          x.id === a.id ? { ...x, upvotes: x.upvotes + 1 } : x
                        ),
                      })
                    }
                    className="flex flex-col items-center font-mono-note text-[11px] font-bold text-[#6b2d38]"
                  >
                    <ArrowBigUp className="h-3.5 w-3.5" />
                    {a.upvotes}
                  </button>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6b2d38]">
                      {a.side}
                    </span>
                    <p className="leading-snug">{a.body}</p>
                    <div className="mt-1 space-y-1 border-l border-[#8b5a2b]/30 pl-2 text-[11px]">
                      {a.replies.map((r) => (
                        <p key={r.id}>
                          <strong>{r.author}:</strong> {r.body}
                        </p>
                      ))}
                      <div className="flex gap-1">
                        <input
                          value={replyDrafts[a.id] || ""}
                          onChange={(e) =>
                            setReplyDrafts((p) => ({
                              ...p,
                              [a.id]: e.target.value,
                            }))
                          }
                          placeholder="Reply..."
                          className="flex-1 rounded border border-[#8b5a2b]/30 bg-[#fffaf0] px-2 py-0.5 text-[11px] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleReply(a.id)}
                          className="im-book-btn !px-2 !py-0.5 !text-[10px]"
                        >
                          Reply
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // SCREEN 1 — GALLERY (RIGHT HALF, STYLED)
  const rightCards = characters.filter((_, i) => i % 2 === 1);

  return (
    <div className="relative flex flex-1 flex-col gap-3 text-[13px]">
      <CornerFlourish position="tr" />

      <div className="border-b border-[#8b5a2b]/25 pb-2.5">
        <p className="font-mono-note text-[9px] uppercase tracking-[0.22em] text-[#7a522c]">
          Select a Portrait
        </p>
        <h2 className="text-[1.45em] font-semibold leading-tight text-[#2a1c10]">
          Characters
        </h2>
      </div>

      <div className="space-y-2.5 pt-0.5">
        {rightCards.length === 0 ? (
          <p className="font-handwritten py-8 text-center text-2xl text-[#5b4125]">
            Tap any portrait to open their dossier spread.
          </p>
        ) : (
          rightCards.map((ch) => {
            const hidden =
              spoilerMode !== "all" &&
              ch.spoilerPct > 0 &&
              progressPct < ch.spoilerPct &&
              !revealedIds[ch.id];
            if (hidden) {
              return (
                <div
                  key={ch.id}
                  className="flex items-center justify-between rounded border border-dashed border-[#8b5a2b]/35 bg-[#f6ebd0]/50 p-2.5"
                >
                  <span className="text-[12px] italic">
                    Hidden character ({ch.spoilerPct}%+ spoiler)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedIds((p) => ({ ...p, [ch.id]: true }))
                    }
                    className="im-book-btn !px-2 !py-0.5 !text-[10px]"
                  >
                    Reveal
                  </button>
                </div>
              );
            }
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelect(ch.id)}
                className="group flex w-full items-center gap-3.5 rounded-md border border-[#8b5a2b]/28 bg-[#f9f0d8]/65 p-2.5 text-left transition hover:-translate-y-0.5 hover:bg-[#faf3de] hover:shadow-xs"
              >
                <VintagePortrait name={ch.name} image={ch.images[0]?.src} />
                <div className="min-w-0">
                  <p className="font-semibold leading-tight text-[#2a1c10] group-hover:text-[#6b2d38]">
                    {ch.name}{" "}
                    {ch.isSample && (
                      <span className="text-[10px] font-normal italic opacity-65">
                        (Sample)
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] italic leading-snug text-[#5b4125]">
                    {ch.roleNote}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>

      <p className="font-handwritten mt-auto pt-4 text-center text-xl text-[#6b4f32] opacity-80">
        Tap a portrait to read their ink meters &amp; verdict.
      </p>
    </div>
  );
}

/**
 * NEXT SPREAD — LEFT PAGE: MOOD BOARD (images, quotes, song links)
 */
export function CastMoodBoardPage({
  characters,
  selectedId,
  onBack,
  onUpdateCharacters,
}: {
  characters: CharacterRecord[];
  selectedId: string | null;
  onBack: () => void;
  onUpdateCharacters: (next: CharacterRecord[]) => void;
}) {
  const [quote, setQuote] = useState("");
  const [songTitle, setSongTitle] = useState("");
  const [songUrl, setSongUrl] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const selected =
    characters.find((c) => c.id === selectedId) ?? characters[0] ?? null;

  if (!selected) {
    return (
      <div className="flex flex-1 items-center justify-center text-xs italic opacity-70">
        Select a character to see their mood board.
      </div>
    );
  }

  const updateChar = (patch: Partial<CharacterRecord>) =>
    onUpdateCharacters(
      characters.map((c) => (c.id === selected.id ? { ...c, ...patch } : c))
    );

  return (
    <div className="relative flex flex-1 flex-col gap-3 text-[13px]">
      <CornerFlourish position="tl" />

      <BackToCastButton onBack={onBack} />
      <div className="border-b border-[#8b5a2b]/25 pb-1.5">
        <p className="font-mono-note text-[9px] uppercase tracking-[0.22em] text-[#7a522c]">
          Character Mood Board
        </p>
        <h2 className="text-[1.35em] font-semibold text-[#2a1c10]">
          {selected.name}
        </h2>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!quote.trim()) return;
          updateChar({ quotes: [quote.trim(), ...selected.quotes] });
          setQuote("");
        }}
        className="flex gap-1.5"
      >
        <input
          value={quote}
          onChange={(e) => setQuote(e.target.value)}
          placeholder="Add quote..."
          className="flex-1 rounded border border-[#8b5a2b]/35 bg-[#faf3e2] px-2.5 py-1 text-[12px] outline-none"
        />
        <button type="submit" className="im-book-btn !px-2.5 !py-1 !text-[11px]">
          Add
        </button>
      </form>

      <div className="flex flex-wrap gap-1.5">
        <input
          value={songTitle}
          onChange={(e) => setSongTitle(e.target.value)}
          placeholder="Song title"
          className="flex-1 rounded border border-[#8b5a2b]/35 bg-[#faf3e2] px-2 py-1 text-[11px] outline-none"
        />
        <input
          value={songUrl}
          onChange={(e) => setSongUrl(e.target.value)}
          placeholder="Song URL"
          className="flex-1 rounded border border-[#8b5a2b]/35 bg-[#faf3e2] px-2 py-1 text-[11px] outline-none"
        />
        <button
          type="button"
          onClick={() => {
            if (!songTitle.trim() || !songUrl.trim()) return;
            updateChar({
              songLinks: [
                ...selected.songLinks,
                { title: songTitle.trim(), url: songUrl.trim() },
              ],
            });
            setSongTitle("");
            setSongUrl("");
          }}
          className="im-book-btn !px-2 py-1 !text-[11px]"
        >
          + Song
        </button>
      </div>

      <div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const r = new FileReader();
            r.onload = () =>
              updateChar({
                images: [
                  {
                    id: `img-${Date.now()}`,
                    src: String(r.result || ""),
                    label: f.name,
                  },
                  ...selected.images,
                ],
              });
            r.readAsDataURL(f);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="im-book-btn !px-2.5 !py-1 !text-[11px]"
        >
          + Upload image
        </button>
      </div>

      <div className="space-y-2">
        {selected.quotes.map((q, i) => (
          <p
            key={i}
            className="rounded-md border border-[#8b5a2b]/25 bg-[#faf2dc]/75 p-2.5 italic leading-relaxed"
          >
            “{q}”
          </p>
        ))}
        {selected.songLinks.map((s, i) => (
          <a
            key={i}
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[12px] underline underline-offset-4 hover:text-[#6b2d38]"
          >
            <Music className="h-3.5 w-3.5" /> {s.title}
          </a>
        ))}
        {selected.images.length > 0 && (
          <div className="grid grid-cols-2 gap-2">
            {selected.images.map((im) => (
              <div
                key={im.id}
                className="relative overflow-hidden rounded border border-[#8b5a2b]/35 p-1 bg-[#faf3de]"
              >
                <img
                  src={im.src}
                  alt={im.label || "Mood"}
                  className="h-20 w-full rounded-xs object-cover"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateChar({
                      images: selected.images.filter((x) => x.id !== im.id),
                    })
                  }
                  className="absolute right-2 top-2 rounded bg-[#2b1e14]/80 p-0.5 text-[#f3e4bd]"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * NEXT SPREAD — RIGHT PAGE: OPINIONS, THEORIES & LETTERS
 */
export function CastOpinionsPage({
  characters,
  selectedId,
  onBack,
  onUpdateCharacters,
}: {
  characters: CharacterRecord[];
  selectedId: string | null;
  onBack: () => void;
  onUpdateCharacters: (next: CharacterRecord[]) => void;
}) {
  const [kind, setKind] = useState<CharacterOpinion["kind"]>("theory");
  const [body, setBody] = useState("");
  const selected =
    characters.find((c) => c.id === selectedId) ?? characters[0] ?? null;

  if (!selected) {
    return (
      <div className="flex flex-1 items-center justify-center text-xs italic opacity-70">
        Select a character to read opinions &amp; letters.
      </div>
    );
  }

  const updateChar = (patch: Partial<CharacterRecord>) =>
    onUpdateCharacters(
      characters.map((c) => (c.id === selected.id ? { ...c, ...patch } : c))
    );

  return (
    <div className="relative flex flex-1 flex-col gap-3 text-[13px]">
      <CornerFlourish position="tr" />

      <BackToCastButton onBack={onBack} />
      <div className="border-b border-[#8b5a2b]/25 pb-1.5">
        <p className="font-mono-note text-[9px] uppercase tracking-[0.22em] text-[#7a522c]">
          Margins &amp; Correspondence
        </p>
        <h2 className="text-[1.35em] font-semibold text-[#2a1c10]">
          {selected.name} · Opinions
        </h2>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!body.trim()) return;
          const op: CharacterOpinion = {
            id: `op-${Date.now()}`,
            kind,
            author: "You",
            body: body.trim(),
            createdAt: new Date().toISOString(),
          };
          updateChar({ opinions: [op, ...selected.opinions] });
          setBody("");
        }}
        className="space-y-1.5"
      >
        <div className="flex gap-1">
          {(["theory", "what_if", "letter"] as CharacterOpinion["kind"][]).map(
            (k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className="im-book-btn !px-2 !py-0.5 !text-[10px]"
                style={{ background: kind === k ? "#6b2d38" : "#4a2c18" }}
              >
                {OPINION_LABEL[k]}
              </button>
            )
          )}
        </div>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={2}
          placeholder={`Write a ${OPINION_LABEL[kind].toLowerCase()}...`}
          className="w-full rounded border border-[#8b5a2b]/35 bg-[#faf3e2] px-2.5 py-1 text-[12px] outline-none"
        />
        <button type="submit" className="im-book-btn !px-2.5 !py-1 !text-[11px]">
          Save
        </button>
      </form>

      <div className="space-y-2">
        {selected.opinions.map((op) => (
          <div
            key={op.id}
            className="rounded-md border border-[#8b5a2b]/25 bg-[#faf2dc]/75 p-2.5 text-[12px]"
          >
            <span className="font-mono-note text-[9px] font-semibold uppercase tracking-[0.16em] text-[#6b2d38]">
              {OPINION_LABEL[op.kind]}
            </span>
            {op.isSample && (
              <span className="ml-1 text-[10px] italic opacity-70">
                (Sample)
              </span>
            )}
            <p
              className={`mt-1 leading-relaxed ${
                op.kind === "letter" ? "font-handwritten text-[19px]" : ""
              }`}
            >
              {op.body}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
