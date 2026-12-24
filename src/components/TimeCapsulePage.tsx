"use client";

import React, { useState } from "react";
import { Lock, LockOpen, Trash2 } from "lucide-react";
import type { CapsuleOutcome, TimeCapsuleEntry } from "@/lib/library-store";

const OUTCOME_LABEL: Record<CapsuleOutcome, string> = {
  right: "Right",
  partly_right: "Partly right",
  wrong: "Wrong",
};

export function TimeCapsulePage({
  capsules,
  currentPage,
  totalPages,
  onUpdateCapsules,
}: {
  capsules: TimeCapsuleEntry[];
  currentPage: number;
  totalPages: number;
  onUpdateCapsules: (next: TimeCapsuleEntry[]) => void;
}) {
  const [prediction, setPrediction] = useState("");
  const [openAt, setOpenAt] = useState<string>(
    String(Math.min(totalPages, Math.max(currentPage + 40, 100)))
  );

  const handleSeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prediction.trim()) return;
    const targetPage = Math.max(
      1,
      Math.min(totalPages || 9999, Number(openAt) || currentPage + 30)
    );
    const entry: TimeCapsuleEntry = {
      id: `tc-${Date.now()}`,
      prediction: prediction.trim(),
      sealedAtPage: currentPage,
      openAtPage: targetPage,
      outcome: null,
      createdAt: new Date().toISOString(),
    };
    onUpdateCapsules([entry, ...capsules]);
    setPrediction("");
  };

  const setOutcome = (id: string, outcome: CapsuleOutcome) => {
    onUpdateCapsules(
      capsules.map((c) => (c.id === id ? { ...c, outcome } : c))
    );
  };

  const removeCapsule = (id: string) => {
    onUpdateCapsules(capsules.filter((c) => c.id !== id));
  };

  return (
    <div className="space-y-3 text-[13px]">
      <form
        onSubmit={handleSeal}
        className="space-y-2 rounded border border-[#8b5a2b]/35 bg-[#f6ebd0]/55 p-3"
      >
        <p className="text-[12px] italic opacity-80">
          Write a prediction, seal it, and choose the page where it opens.
        </p>
        <textarea
          value={prediction}
          onChange={(e) => setPrediction(e.target.value)}
          rows={3}
          placeholder="What do you think will happen later in the book?"
          className="w-full rounded border border-[#8b5a2b]/40 bg-[#f7edd2] px-2.5 py-1.5 text-[13px] outline-none"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-1.5 text-[12px]">
            Open at page:
            <input
              type="number"
              min={1}
              max={totalPages || 9999}
              value={openAt}
              onChange={(e) => setOpenAt(e.target.value)}
              className="w-20 rounded border border-[#8b5a2b]/40 bg-[#f7edd2] px-2 py-1 text-[12px] outline-none"
            />
          </label>
          <button type="submit" className="im-book-btn !px-3 !py-1 !text-[12px]">
            Seal prediction
          </button>
        </div>
      </form>

      <div className="space-y-2.5">
        {capsules.length === 0 ? (
          <p className="py-4 text-center italic opacity-75">
            No sealed predictions yet — write one above!
          </p>
        ) : (
          capsules.map((c) => {
            const unlocked = currentPage >= c.openAtPage;
            return (
              <div
                key={c.id}
                className="rounded border border-[#8b5a2b]/30 bg-[#f6ebd0]/50 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#6b2d38]">
                    {unlocked ? (
                      <>
                        <LockOpen className="h-3.5 w-3.5" /> Opened · p.{" "}
                        {c.openAtPage}
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" /> Sealed until p.{" "}
                        {c.openAtPage}
                      </>
                    )}
                    {c.isSample && (
                      <span className="ml-1 font-normal lowercase italic opacity-75">
                        (sample)
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeCapsule(c.id)}
                    aria-label="Delete capsule"
                    className="opacity-60 hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {unlocked ? (
                  <div className="mt-2 space-y-2">
                    <p className="italic leading-relaxed">“{c.prediction}”</p>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="opacity-75">Was it right?</span>
                      {(
                        ["right", "partly_right", "wrong"] as CapsuleOutcome[]
                      ).map((o) => (
                        <button
                          key={o}
                          type="button"
                          onClick={() => setOutcome(c.id, o)}
                          className="im-book-btn !px-2.5 !py-0.5 !text-[11px]"
                          style={{
                            background: c.outcome === o ? "#6b2d38" : "#4a2c18",
                          }}
                        >
                          {OUTCOME_LABEL[o]}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 select-none text-[12px] italic opacity-70 blur-[3px]">
                    {c.prediction}
                  </p>
                )}

                <p className="mt-1.5 text-[10px] opacity-65">
                  Sealed on page {c.sealedAtPage} · Currently on page{" "}
                  {currentPage}
                </p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
