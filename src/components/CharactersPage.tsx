"use client";

import React, { useRef, useState } from "react";
import {
  ArrowBigUp,
  ArrowLeft,
  ImagePlus,
  Music,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import type {
  CaseArgument,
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
  what_if: "What if",
  letter: "Letter",
};

export function CharactersPage({
  characters,
  progressPct,
  spoilerMode,
  isFinished,
  onUpdateCharacters,
  onReportSpoiler,
}: {
  characters: CharacterRecord[];
  progressPct: number;
  spoilerMode: SpoilerMode;
  isFinished: boolean;
  onUpdateCharacters: (next: CharacterRecord[]) => void;
  onReportSpoiler: (id: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [stampNonce, setStampNonce] = useState(0);

  // Add character form
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState("");
  const [newSpoilerPct, setNewSpoilerPct] = useState(0);

  // Case File & Opinions forms
  const [argSide, setArgSide] = useState<"for" | "against">("for");
  const [argBody, setArgBody] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [opinionKind, setOpinionKind] =
    useState<CharacterOpinion["kind"]>("theory");
  const [opinionBody, setOpinionBody] = useState("");
  const [traitInput, setTraitInput] = useState("");
  const [quoteInput, setQuoteInput] = useState("");
  const [songTitle, setSongTitle] = useState("");
  const [songUrl, setSongUrl] = useState("");
  const [rightsChecked, setRightsChecked] = useState(false);
  const imgRef = useRef<HTMLInputElement>(null);

  const selected = characters.find((c) => c.id === selectedId) ?? null;

  const updateChar = (id: string, patch: Partial<CharacterRecord>) => {
    onUpdateCharacters(
      characters.map((c) => (c.id === id ? { ...c, ...patch } : c))
    );
  };

  const handleAddCharacter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const ch: CharacterRecord = {
      id: `char-${Date.now()}`,
      name: newName.trim(),
      roleNote: newRole.trim() || "Reader-added character",
      spoilerPct: Math.max(0, Math.min(100, newSpoilerPct)),
      sampleVotes: { hero: 0, villain: 0, misunderstood: 0 },
      myInitialVote: null,
      myFinalVote: null,
      traits: [],
      quotes: [],
      songLinks: [],
      images: [],
      caseFile: [],
      opinions: [],
    };
    onUpdateCharacters([ch, ...characters]);
    setNewName("");
    setNewRole("");
    setNewSpoilerPct(0);
    setSelectedId(ch.id);
  };

  const handleVote = (ch: CharacterRecord, verdict: CharacterVerdict) => {
    setStampNonce((n) => n + 1);
    if (isFinished && ch.myInitialVote) {
      updateChar(ch.id, { myFinalVote: verdict });
    } else {
      updateChar(ch.id, { myInitialVote: verdict });
    }
  };

  const handleAddArgument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !argBody.trim()) return;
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

  const handleAddReply = (argId: string) => {
    if (!selected) return;
    const text = (replyDrafts[argId] || "").trim();
    if (!text) return;
    updateChar(selected.id, {
      caseFile: selected.caseFile.map((a) =>
        a.id === argId
          ? {
              ...a,
              replies: [
                ...a.replies,
                { id: `r-${Date.now()}`, author: "You", body: text },
              ],
            }
          : a
      ),
    });
    setReplyDrafts((p) => ({ ...p, [argId]: "" }));
  };

  const handleAddOpinion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !opinionBody.trim()) return;
    const op: CharacterOpinion = {
      id: `op-${Date.now()}`,
      kind: opinionKind,
      author: "You",
      body: opinionBody.trim(),
      createdAt: new Date().toISOString(),
    };
    updateChar(selected.id, { opinions: [op, ...selected.opinions] });
    setOpinionBody("");
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selected) return;
    const file = e.target.files?.[0];
    if (!file) return;
    if (!rightsChecked) {
      alert("Please confirm you have the right to upload this image.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updateChar(selected.id, {
        images: [
          { id: `ci-${Date.now()}`, src: String(reader.result || ""), label: file.name },
          ...selected.images,
        ],
      });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // DETAIL VIEW FOR ONE CHARACTER
  if (selected) {
    const activeVote = selected.myFinalVote || selected.myInitialVote;
    const changedMind =
      selected.myInitialVote &&
      selected.myFinalVote &&
      selected.myInitialVote !== selected.myFinalVote;

    const voteCounts = {
      hero:
        selected.sampleVotes.hero + (activeVote === "hero" ? 1 : 0),
      villain:
        selected.sampleVotes.villain + (activeVote === "villain" ? 1 : 0),
      misunderstood:
        selected.sampleVotes.misunderstood +
        (activeVote === "misunderstood" ? 1 : 0),
    };

    return (
      <div className="space-y-4 text-[13px]">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="inline-flex items-center gap-1 font-semibold underline-offset-4 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All characters
          </button>
          <button
            type="button"
            onClick={() => onReportSpoiler(selected.id)}
            className="text-[11px] underline opacity-70 hover:opacity-100"
          >
            Report spoiler
          </button>
        </div>

        <div className="border-b border-[#8b5a2b]/30 pb-2">
          <h3 className="text-[1.4em] font-semibold leading-tight">
            {selected.name}
          </h3>
          <p className="text-[12px] italic opacity-75">
            {selected.roleNote}
            {selected.spoilerPct > 0 ? ` · Safe from ${selected.spoilerPct}%` : ""}
          </p>
        </div>

        {/* 1. VERDICT VOTE + STAMP ANIMATION */}
        <div className="space-y-2 rounded border border-[#8b5a2b]/30 bg-[#f6ebd0]/55 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold">
              1. Verdict Vote{" "}
              <span className="text-[11px] font-normal italic opacity-70">
                (sample tallies included)
              </span>
            </span>
            {activeVote && (
              <span key={stampNonce} className="verdict-stamp">
                {VERDICT_LABEL[activeVote]}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["hero", "villain", "misunderstood"] as CharacterVerdict[]).map(
              (v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => handleVote(selected, v)}
                  className="im-book-btn !px-2.5 !py-1 !text-[11px]"
                  style={{
                    background: activeVote === v ? "#6b2d38" : "#4a2c18",
                  }}
                >
                  {VERDICT_LABEL[v]} ({voteCounts[v]})
                </button>
              )
            )}
          </div>

          {/* Change of heart */}
          {isFinished && selected.myInitialVote && (
            <div className="border-t border-[#8b5a2b]/25 pt-2 text-[12px]">
              {selected.myFinalVote ? (
                <p>
                  <strong>Change of heart:</strong> First vote{" "}
                  <em>{VERDICT_LABEL[selected.myInitialVote]}</em> → After
                  finishing <em>{VERDICT_LABEL[selected.myFinalVote]}</em>
                  {changedMind ? " (your view shifted!)." : " (stood by it!)."}
                </p>
              ) : (
                <p className="italic">
                  You finished the book — tap a verdict above to record if your
                  view changed from{" "}
                  <strong>{VERDICT_LABEL[selected.myInitialVote]}</strong>.
                </p>
              )}
            </div>
          )}
        </div>

        {/* 2. CASE FILE (For & Against, upvotes, replies) */}
        <div className="space-y-2 rounded border border-[#8b5a2b]/30 bg-[#f6ebd0]/45 p-3">
          <p className="font-semibold">2. Case File</p>
          <form onSubmit={handleAddArgument} className="space-y-1.5">
            <div className="flex gap-1.5">
              {(["for", "against"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setArgSide(s)}
                  className="im-book-btn !px-2.5 !py-0.5 !text-[11px] capitalize"
                  style={{ background: argSide === s ? "#6b2d38" : "#4a2c18" }}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="flex gap-1.5">
              <input
                value={argBody}
                onChange={(e) => setArgBody(e.target.value)}
                placeholder={`Add an argument ${argSide}...`}
                className="flex-1 rounded border border-[#8b5a2b]/40 bg-[#f6ebd0]/85 px-2.5 py-1 text-[12px] outline-none"
              />
              <button type="submit" className="im-book-btn !px-2.5 !py-1 !text-[11px]">
                Add
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {selected.caseFile.map((a) => (
              <div
                key={a.id}
                className="rounded border border-[#8b5a2b]/25 bg-[#f9f1dc]/65 p-2 text-[12px]"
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
                    className="flex flex-col items-center text-[10px] font-semibold text-[#6b2d38]"
                  >
                    <ArrowBigUp className="h-3.5 w-3.5" />
                    {a.upvotes}
                  </button>
                  <div className="min-w-0 flex-1">
                    <span className="font-semibold uppercase text-[10px] tracking-wider text-[#6b2d38]">
                      {a.side}
                    </span>
                    {a.isSample && (
                      <span className="ml-1 text-[10px] italic opacity-70">
                        (Sample)
                      </span>
                    )}
                    <p>{a.body}</p>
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
                          className="flex-1 rounded border border-[#8b5a2b]/30 bg-[#f6ebd0]/90 px-2 py-0.5 text-[11px] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddReply(a.id)}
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

        {/* 3. MOOD BOARD (traits, quotes, song links, images) */}
        <div className="space-y-2 rounded border border-[#8b5a2b]/30 bg-[#f6ebd0]/45 p-3">
          <p className="font-semibold">3. Mood Board</p>
          <div className="flex flex-wrap gap-1">
            {selected.traits.map((t) => (
              <span
                key={t}
                className="rounded-full bg-[#64765c] px-2 py-0.5 text-[11px] text-[#faf5e9]"
              >
                {t}
              </span>
            ))}
          </div>
          <div className="flex gap-1.5">
            <input
              value={traitInput}
              onChange={(e) => setTraitInput(e.target.value)}
              placeholder="Add trait..."
              className="flex-1 rounded border border-[#8b5a2b]/40 bg-[#f6ebd0]/85 px-2 py-1 text-[11px] outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (!traitInput.trim()) return;
                updateChar(selected.id, {
                  traits: [...selected.traits, traitInput.trim()],
                });
                setTraitInput("");
              }}
              className="im-book-btn !px-2 !py-1 !text-[10px]"
            >
              + Trait
            </button>
          </div>
          <div className="flex gap-1.5">
            <input
              value={quoteInput}
              onChange={(e) => setQuoteInput(e.target.value)}
              placeholder="Add character quote..."
              className="flex-1 rounded border border-[#8b5a2b]/40 bg-[#f6ebd0]/85 px-2 py-1 text-[11px] outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (!quoteInput.trim()) return;
                updateChar(selected.id, {
                  quotes: [quoteInput.trim(), ...selected.quotes],
                });
                setQuoteInput("");
              }}
              className="im-book-btn !px-2 !py-1 !text-[10px]"
            >
              + Quote
            </button>
          </div>
          {selected.quotes.map((q, i) => (
            <p key={i} className="text-[12px] italic">
              “{q}”
            </p>
          ))}
          <div className="flex flex-wrap gap-1.5">
            <input
              value={songTitle}
              onChange={(e) => setSongTitle(e.target.value)}
              placeholder="Song title"
              className="flex-1 rounded border border-[#8b5a2b]/40 bg-[#f6ebd0]/85 px-2 py-1 text-[11px] outline-none"
            />
            <input
              value={songUrl}
              onChange={(e) => setSongUrl(e.target.value)}
              placeholder="Song URL"
              className="flex-1 rounded border border-[#8b5a2b]/40 bg-[#f6ebd0]/85 px-2 py-1 text-[11px] outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (!songTitle.trim() || !songUrl.trim()) return;
                updateChar(selected.id, {
                  songLinks: [
                    ...selected.songLinks,
                    { title: songTitle.trim(), url: songUrl.trim() },
                  ],
                });
                setSongTitle("");
                setSongUrl("");
              }}
              className="im-book-btn !px-2 !py-1 !text-[10px]"
            >
              + Song
            </button>
          </div>
          {selected.songLinks.map((s, i) => (
            <a
              key={i}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] underline"
            >
              <Music className="h-3 w-3" /> {s.title}
            </a>
          ))}
          <div className="flex items-center justify-between pt-1 text-[11px]">
            <label className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={rightsChecked}
                onChange={(e) => setRightsChecked(e.target.checked)}
              />
              <ShieldCheck className="h-3 w-3" /> Rights confirmed
            </label>
            <input
              ref={imgRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload}
            />
            <button
              type="button"
              onClick={() => imgRef.current?.click()}
              className="im-book-btn inline-flex items-center gap-1 !px-2 !py-0.5 !text-[10px]"
            >
              <ImagePlus className="h-3 w-3" /> Image
            </button>
          </div>
          {selected.images.length > 0 && (
            <div className="grid grid-cols-2 gap-1.5">
              {selected.images.map((im) => (
                <div key={im.id} className="relative">
                  <img
                    src={im.src}
                    alt={im.label || "Character mood"}
                    className="h-20 w-full rounded object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateChar(selected.id, {
                        images: selected.images.filter((x) => x.id !== im.id),
                      })
                    }
                    className="absolute right-1 top-1 rounded bg-[#2b1e14]/80 p-0.5 text-[#f3e4bd]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 4. OPINIONS (theories, what if, letters) */}
        <div className="space-y-2 rounded border border-[#8b5a2b]/30 bg-[#f6ebd0]/45 p-3">
          <p className="font-semibold">4. Opinions, What-Ifs &amp; Letters</p>
          <form onSubmit={handleAddOpinion} className="space-y-1.5">
            <div className="flex gap-1">
              {(["theory", "what_if", "letter"] as CharacterOpinion["kind"][]).map(
                (k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setOpinionKind(k)}
                    className="im-book-btn !px-2 !py-0.5 !text-[10px]"
                    style={{
                      background: opinionKind === k ? "#6b2d38" : "#4a2c18",
                    }}
                  >
                    {OPINION_LABEL[k]}
                  </button>
                )
              )}
            </div>
            <textarea
              value={opinionBody}
              onChange={(e) => setOpinionBody(e.target.value)}
              rows={2}
              placeholder={`Write a ${OPINION_LABEL[opinionKind].toLowerCase()}...`}
              className="w-full rounded border border-[#8b5a2b]/40 bg-[#f6ebd0]/85 px-2.5 py-1 text-[12px] outline-none"
            />
            <button type="submit" className="im-book-btn !px-2.5 !py-1 !text-[11px]">
              Save
            </button>
          </form>

          <div className="space-y-1.5">
            {selected.opinions.map((op) => (
              <div
                key={op.id}
                className="rounded border border-[#8b5a2b]/25 bg-[#f9f1dc]/65 p-2 text-[12px]"
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6b2d38]">
                  {OPINION_LABEL[op.kind]}
                </span>
                {op.isSample && (
                  <span className="ml-1 text-[10px] italic opacity-70">
                    (Sample)
                  </span>
                )}
                <p className={op.kind === "letter" ? "italic" : ""}>{op.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // LIST VIEW + ADD CHARACTER FORM
  return (
    <div className="space-y-3 text-[13px]">
      <form
        onSubmit={handleAddCharacter}
        className="space-y-1.5 rounded border border-[#8b5a2b]/30 bg-[#f6ebd0]/50 p-2.5"
      >
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Add a character name..."
          className="w-full rounded border border-[#8b5a2b]/40 bg-[#f6ebd0]/90 px-2.5 py-1 text-[12px] outline-none"
        />
        <div className="flex gap-1.5">
          <input
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            placeholder="Short role note"
            className="flex-1 rounded border border-[#8b5a2b]/40 bg-[#f6ebd0]/90 px-2.5 py-1 text-[12px] outline-none"
          />
          <input
            type="number"
            min={0}
            max={100}
            value={newSpoilerPct}
            onChange={(e) => setNewSpoilerPct(Number(e.target.value))}
            title="Spoiler percentage"
            className="w-16 rounded border border-[#8b5a2b]/40 bg-[#f6ebd0]/90 px-2 py-1 text-[12px] outline-none"
          />
          <button
            type="submit"
            className="im-book-btn inline-flex items-center gap-1 !px-2.5 !py-1 !text-[11px]"
          >
            <Plus className="h-3 w-3" /> Add
          </button>
        </div>
      </form>

      <div className="space-y-2">
        {characters.length === 0 ? (
          <p className="py-4 text-center italic opacity-75">
            No characters yet — add one above!
          </p>
        ) : (
          characters.map((ch) => {
            const isHiddenSpoiler =
              spoilerMode !== "all" &&
              ch.spoilerPct > 0 &&
              progressPct < ch.spoilerPct &&
              !revealedIds[ch.id];

            if (isHiddenSpoiler) {
              return (
                <div
                  key={ch.id}
                  className="flex items-center justify-between rounded border border-[#8b5a2b]/30 bg-[#f6ebd0]/45 p-2.5"
                >
                  <div>
                    <p className="font-semibold">
                      Hidden character ({ch.spoilerPct}%+ spoiler)
                    </p>
                    <p className="text-[11px] opacity-70">
                      Reaches this point later in the book.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedIds((p) => ({ ...p, [ch.id]: true }))
                    }
                    className="im-book-btn !px-2.5 !py-1 !text-[11px]"
                  >
                    {spoilerMode === "peek" ? "Peek" : "Reveal"}
                  </button>
                </div>
              );
            }

            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setSelectedId(ch.id)}
                className="flex w-full items-center justify-between rounded border border-[#8b5a2b]/30 bg-[#f6ebd0]/55 p-3 text-left transition hover:bg-[#f6ebd0]/85"
              >
                <div>
                  <p className="font-semibold">
                    {ch.name}{" "}
                    {ch.isSample && (
                      <span className="text-[10px] font-normal italic opacity-70">
                        (Sample)
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] opacity-75">{ch.roleNote}</p>
                </div>
                <span className="text-xs font-semibold text-[#6b2d38]">
                  Open →
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
