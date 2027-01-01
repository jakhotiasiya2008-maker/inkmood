"use client";

import React, { useEffect, useState } from "react";

interface PollDefinition {
  id: string;
  question: string;
  kind?: "normal" | "faceoff";
  options: Array<{ id: string; label: string; sampleVotes: number }>;
}

const POLLS_STORAGE_KEY = "shelf_mate_genre_polls_v1";

function getPollsForGenre(genreKey: string, genreLabel: string): PollDefinition[] {
  const byGenre: Record<
    string,
    {
      worlds: string[];
      faceoff: [string, string];
      bbb: string;
    }
  > = {
    fantasy: {
      worlds: ["Candlelit wizard academy", "Court of fae & politics", "Cozy seaside cottage village"],
      faceoff: ["Brooding shadow-mage", "Golden-hearted knight"],
      bbb: "A 700-page dragon-rider epic with a map inside",
    },
    romance: {
      worlds: ["Small-town autumn bookshop", "Rainy Parisian café", "Royal palace garden"],
      faceoff: ["Grumpy rival with a soft spot", "Childhood best friend"],
      bbb: "A slow-burn enemies-to-lovers paperback",
    },
    "mystery-thriller": {
      worlds: ["Foggy coastal manor", "Late-night detective office", "Isolated mountain lodge"],
      faceoff: ["Sharp-eyed detective", "Charming unreliable witness"],
      bbb: "A locked-room whodunnit everyone is debating",
    },
    horror: {
      worlds: ["Creaking Victorian house", "Abandoned lighthouse", "Midnight forest cabin"],
      faceoff: ["Calm paranormal archivist", "Skeptical neighbour with a torch"],
      bbb: "A haunted-house novella read at 2 a.m.",
    },
    "science-fiction": {
      worlds: ["Orbital garden station", "Neon rain-soaked colony", "Deep-space library ship"],
      faceoff: ["Stoic starship pilot", "Witty rogue engineer"],
      bbb: "A mind-bending first-contact trilogy",
    },
    "young-adult-contemporary-fiction": {
      worlds: ["Camp in the pines", "Late-night diner booth", "Golden summer boardwalk"],
      faceoff: ["Quiet overthinker with playlists", "Bold neighbour who knocks at 2:57 a.m."],
      bbb: "A bittersweet coming-of-age novel you'll annotate",
    },
    classics: {
      worlds: ["Candles & mahogany estate", "Foggy Victorian London", "Cliffside stone library"],
      faceoff: ["Witty sharp-tongued scholar", "Quiet romantic letter-writer"],
      bbb: "A clothbound annotated edition with gilded edges",
    },
  };

  const preset = byGenre[genreKey] || {
    worlds: [
      `Quiet ${genreLabel.toLowerCase()} bookshop`,
      `Sunlit reading room`,
      `Rainy mountain cabin`,
    ],
    faceoff: ["Warm-hearted optimist", "Guarded bookish thinker"],
    bbb: `This month's talked-about ${genreLabel.toLowerCase()} release`,
  };

  return [
    {
      id: "world",
      question: "Which world would you survive in?",
      options: preset.worlds.map((label, i) => ({
        id: `w-${i}`,
        label,
        sampleVotes: [14, 9, 18][i] || 5,
      })),
    },
    {
      id: "faceoff",
      question: "Knockout face-off: who wins your heart?",
      kind: "faceoff",
      options: [
        { id: "f-0", label: preset.faceoff[0], sampleVotes: 21 },
        { id: "f-1", label: preset.faceoff[1], sampleVotes: 17 },
      ],
    },
    {
      id: "bbb",
      question: `Burn, borrow or buy?`,
      options: [
        { id: "b-burn", label: `Burn — skip ${preset.bbb}`, sampleVotes: 3 },
        { id: "b-borrow", label: "Borrow — library loan first", sampleVotes: 16 },
        { id: "b-buy", label: "Buy — straight to my shelf", sampleVotes: 22 },
      ],
    },
  ];
}

export function GenrePollsCard({
  genreKey,
  genreLabel,
}: {
  genreKey: string;
  genreLabel: string;
}) {
  const [votes, setVotes] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(POLLS_STORAGE_KEY);
      if (raw) {
        const all = JSON.parse(raw) as Record<string, Record<string, string>>;
        setVotes(all[genreKey] || {});
      } else {
        setVotes({});
      }
    } catch {
      setVotes({});
    }
  }, [genreKey]);

  const handleVote = (pollId: string, optionId: string) => {
    if (votes[pollId]) return; // one vote per browser per poll
    const nextGenreVotes = { ...votes, [pollId]: optionId };
    setVotes(nextGenreVotes);
    try {
      const raw = window.localStorage.getItem(POLLS_STORAGE_KEY);
      const all = raw ? (JSON.parse(raw) as Record<string, Record<string, string>>) : {};
      all[genreKey] = nextGenreVotes;
      window.localStorage.setItem(POLLS_STORAGE_KEY, JSON.stringify(all));
    } catch {
      // Ignore storage errors
    }
  };

  const polls = getPollsForGenre(genreKey, genreLabel);

  return (
    <div className="gc-rail-card space-y-4 rounded-sm p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#e4c580]">
          Community Polls
        </p>
        <span className="rounded-full border border-[#c9a45c]/35 bg-[#331e11] px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-[#e4c580]">
          Sample
        </span>
      </div>

      {polls.map((poll) => {
        const myChoice = votes[poll.id];
        const hasVoted = Boolean(myChoice);
        const totalVotes =
          poll.options.reduce((acc, o) => acc + o.sampleVotes, 0) +
          (hasVoted ? 1 : 0);

        return (
          <div
            key={poll.id}
            className="space-y-2 border-t border-[#c9a45c]/20 pt-3 first:border-t-0 first:pt-0"
          >
            <p className="font-serif-display text-[15px] font-semibold leading-snug text-[#f7ecd2]">
              {poll.question}
            </p>

            {poll.kind === "faceoff" ? (
              <div className="grid grid-cols-1 gap-1.5">
                {poll.options.map((opt, idx) => {
                  const isMine = myChoice === opt.id;
                  const count = opt.sampleVotes + (isMine ? 1 : 0);
                  const pct =
                    totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={hasVoted}
                      onClick={() => handleVote(poll.id, opt.id)}
                      className={`relative overflow-hidden rounded-[2px] border px-2.5 py-2 text-left text-xs transition ${
                        isMine
                          ? "border-[#e4c580] bg-[#4a2b14] text-[#fdf2da]"
                          : "border-[#c9a45c]/30 bg-[#170d08]/85 text-[#e6d5b2] hover:border-[#e4c580]/70 disabled:hover:border-[#c9a45c]/30"
                      }`}
                    >
                      {hasVoted && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 bg-[#c9a45c]/25 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      )}
                      <span className="relative z-10 flex items-center justify-between gap-2">
                        <span className="font-medium">
                          {idx === 0 ? "A: " : "B: "}
                          {opt.label}
                        </span>
                        {hasVoted && (
                          <span className="shrink-0 text-[11px] font-bold text-[#f0d08a]">
                            {pct}%
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-1.5">
                {poll.options.map((opt) => {
                  const isMine = myChoice === opt.id;
                  const count = opt.sampleVotes + (isMine ? 1 : 0);
                  const pct =
                    totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={hasVoted}
                      onClick={() => handleVote(poll.id, opt.id)}
                      className={`relative w-full overflow-hidden rounded-[2px] border px-2.5 py-1.5 text-left text-xs transition ${
                        isMine
                          ? "border-[#e4c580] bg-[#4a2b14] text-[#fdf2da]"
                          : "border-[#c9a45c]/30 bg-[#170d08]/85 text-[#e6d5b2] hover:border-[#e4c580]/70 disabled:hover:border-[#c9a45c]/30"
                      }`}
                    >
                      {hasVoted && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 bg-[#c9a45c]/25 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      )}
                      <span className="relative z-10 flex items-center justify-between gap-2">
                        <span>{opt.label}</span>
                        {hasVoted && (
                          <span className="shrink-0 text-[11px] font-bold text-[#f0d08a]">
                            {pct}%
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <p className="text-[10px] italic text-[#cbb691]">
              {hasVoted
                ? `Voted · ${totalVotes} sample votes`
                : "One vote per browser · results show after voting"}
            </p>
          </div>
        );
      })}
    </div>
  );
}
