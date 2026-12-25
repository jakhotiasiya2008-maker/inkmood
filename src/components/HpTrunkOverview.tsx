"use client";

import React, { useState } from "react";

const HOUSE_KEY = "inkmood_hp_house";
const METOO_KEY = "inkmood_hp_note_metoo";

export function HpTrunkOverview({
  onJoinTalk,
  zoomPct,
  stopFlip,
}: {
  onJoinTalk: () => void;
  zoomPct: number;
  stopFlip: (e: React.SyntheticEvent) => void;
}) {
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [envelopeOpen, setEnvelopeOpen] = useState(false);
  const [ticketFlipped, setTicketFlipped] = useState(false);
  const [house, setHouse] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem(HOUSE_KEY);
    } catch {
      return null;
    }
  });
  const [meToo, setMeToo] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem(METOO_KEY) === "1";
    } catch {
      return false;
    }
  });

  const handleOpenTrunk = () => {
    if (step === 0) setStep(1);
    else if (step === 1) setStep(2);
    else if (step === 2) setStep(3);
  };

  const handleSkip = () => {
    setStep(3);
    setEnvelopeOpen(true);
    setTicketFlipped(true);
  };

  const pickHouse = (h: string) => {
    setHouse(h);
    try {
      window.localStorage.setItem(HOUSE_KEY, h);
    } catch {
      // Ignore storage errors
    }
  };

  const toggleMeToo = () => {
    const next = !meToo;
    setMeToo(next);
    try {
      window.localStorage.setItem(METOO_KEY, next ? "1" : "0");
    } catch {
      // Ignore storage errors
    }
  };

  const isOpen = step >= 1;

  return (
    <div
      onPointerDown={stopFlip}
      onMouseDown={stopFlip}
      onTouchStart={stopFlip}
      onWheel={stopFlip}
      className="fixed inset-x-0 bottom-[64px] top-[52px] z-[170] flex flex-col items-center justify-start overflow-y-auto bg-[#ead8ae] px-4 py-6 text-[#2f2012]"
      style={{
        backgroundImage:
          "radial-gradient(ellipse at center, #f3e6c5 30%, #e6d19f 100%)",
      }}
    >
      <div
        className="flex w-full max-w-2xl flex-col items-center gap-6 transition-transform duration-200 motion-reduce:transition-none"
        style={{
          transform: `scale(${Math.min(1, zoomPct / 100)})`,
          transformOrigin: "center center",
        }}
      >
        {/* Top Skip button (quiet, unobtrusive) */}
        {step < 3 && (
          <div className="flex w-full justify-end">
            <button
              type="button"
              onClick={handleSkip}
              className="rounded border border-[#8b5a2b]/45 bg-[#f6ecd0]/80 px-3 py-1 font-serif-display text-xs font-semibold text-[#4a2c18] transition hover:bg-[#f9f1dc] motion-reduce:transition-none"
            >
              Skip
            </button>
          </div>
        )}

        {/* Single Originally Drawn Closed/Opening Travelling Trunk */}
        <button
          type="button"
          onClick={handleOpenTrunk}
          aria-label={isOpen ? "Reveal next keepsake from trunk" : "Open the trunk"}
          className="group relative flex flex-col items-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6b2d38]"
        >
          <svg
            viewBox="0 0 260 170"
            className="h-auto w-[210px] sm:w-[250px]"
            fill="none"
            aria-hidden="true"
          >
            {/* Soft ground shadow */}
            <ellipse cx="130" cy="156" rx="108" ry="8" fill="#5e3e1e" opacity="0.2" />

            {/* Hinged Lid (rotates gently open on tap) */}
            <g
              className="origin-[32px_76px] transition-transform duration-500 ease-out motion-reduce:transition-none"
              style={{
                transform: isOpen ? "rotate(-28deg) translateY(-6px)" : "rotate(0deg)",
              }}
            >
              <path
                d="M32 76 L38 44 Q40 36 48 36 L212 36 Q220 36 222 44 L228 76 Z"
                fill="#5e3720"
                stroke="#3a2012"
                strokeWidth="2"
              />
              {/* Brass lid straps */}
              <rect x="66" y="36" width="12" height="40" fill="#b48a46" stroke="#3a2012" strokeWidth="1.2" />
              <rect x="182" y="36" width="12" height="40" fill="#b48a46" stroke="#3a2012" strokeWidth="1.2" />
              {/* Center brass clasp top */}
              <rect x="122" y="64" width="16" height="14" rx="2" fill="#cfa459" stroke="#3a2012" strokeWidth="1.2" />
            </g>

            {/* Dark open interior visible when lid lifts */}
            {isOpen && (
              <rect x="36" y="70" width="188" height="16" rx="2" fill="#2b170b" />
            )}

            {/* Trunk Base */}
            <rect
              x="30"
              y="76"
              width="200"
              height="74"
              rx="4"
              fill="#6e4126"
              stroke="#3a2012"
              strokeWidth="2"
            />
            {/* Leather straps */}
            <rect x="66" y="76" width="12" height="74" fill="#b48a46" stroke="#3a2012" strokeWidth="1.2" />
            <rect x="182" y="76" width="12" height="74" fill="#b48a46" stroke="#3a2012" strokeWidth="1.2" />
            {/* Corner brass guards */}
            <path d="M30 134 h16 v16 h-12 a4 4 0 0 1 -4 -4 z" fill="#b48a46" stroke="#3a2012" strokeWidth="1.2" />
            <path d="M230 134 h-16 v16 h12 a4 4 0 0 0 4 -4 z" fill="#b48a46" stroke="#3a2012" strokeWidth="1.2" />
            {/* Lock plate */}
            <rect x="120" y="76" width="20" height="18" rx="2" fill="#cfa459" stroke="#3a2012" strokeWidth="1.2" />
            <circle cx="130" cy="85" r="2.2" fill="#3a2012" />
          </svg>
          <span className="mt-1 font-serif-display text-sm italic text-[#5c432b]">
            {step === 0
              ? "Tap the trunk to open"
              : step < 3
              ? "Tap the trunk for the next item"
              : "All items revealed"}
          </span>
        </button>

        {/* Revealed items — strictly one at a time, plain paper aesthetic */}
        <div className="flex w-full flex-col items-center gap-4">
          {/* 1. Sealed envelope with three-line story summary in new words */}
          {step >= 1 && (
            <div className="w-full max-w-md rounded-sm border border-[#8b5a2b]/45 bg-[#f8efd7] p-4 shadow-sm transition-opacity duration-300 motion-reduce:transition-none">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-note text-[10px] uppercase tracking-[0.18em] text-[#6b2d38]">
                  1. Sealed Envelope
                </span>
                <button
                  type="button"
                  onClick={() => setEnvelopeOpen((v) => !v)}
                  className="rounded-full bg-[#6b2d38] px-3 py-0.5 text-[11px] font-semibold text-[#f7ecd2]"
                >
                  {envelopeOpen ? "Close" : "Break seal"}
                </button>
              </div>
              {envelopeOpen && (
                <div className="mt-3 space-y-1 font-serif-display text-[15px] leading-relaxed text-[#2f2012]">
                  <p>A lonely boy receives a letter that changes where he belongs.</p>
                  <p>Beyond a hidden station lies a castle full of lessons and new friends.</p>
                  <p>Beneath the warmth of the autumn term waits a secret no one speaks of.</p>
                </div>
              )}
            </div>
          )}

          {/* 2. Ticket that flips to ask "Which house would you choose?" */}
          {step >= 2 && (
            <div className="w-full max-w-md rounded-sm border border-dashed border-[#6b2d38]/60 bg-[#f4e6c2] p-4 text-left shadow-sm transition-transform duration-300 motion-reduce:transition-none">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-note text-[10px] uppercase tracking-[0.18em] text-[#6b2d38]">
                  2. Platform Ticket
                </span>
                <button
                  type="button"
                  onClick={() => setTicketFlipped((v) => !v)}
                  className="text-[11px] font-semibold italic text-[#5c432b] underline-offset-2 hover:underline"
                >
                  {ticketFlipped ? "Flip back" : "Flip ticket"}
                </button>
              </div>
              {!ticketFlipped ? (
                <button
                  type="button"
                  onClick={() => setTicketFlipped(true)}
                  className="mt-2 block w-full text-center font-serif-display text-base font-semibold text-[#2f2012]"
                >
                  London — Platform 9¾ · One Way
                </button>
              ) : (
                <div className="mt-2 space-y-2.5 text-center">
                  <p className="font-serif-display text-base font-semibold text-[#6b2d38]">
                    Which house would you choose?
                  </p>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {["Gryffindor", "Hufflepuff", "Ravenclaw", "Slytherin"].map(
                      (h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => pickHouse(h)}
                          className={`rounded-sm border px-2.5 py-1 text-xs font-semibold transition ${
                            house === h
                              ? "border-[#6b2d38] bg-[#6b2d38] text-[#f8edd1]"
                              : "border-[#8b5a2b]/45 bg-[#f9f1dc] text-[#3b2a18]"
                          }`}
                        >
                          {h}
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. Folded sample reader note with "Me too" and "Join the talk" */}
          {step >= 3 && (
            <div className="w-full max-w-md rounded-sm border border-[#8b5a2b]/45 bg-[#f8efd7] p-4 shadow-sm">
              <p className="font-mono-note text-[10px] uppercase tracking-[0.18em] text-[#6b2d38]">
                3. Sample Reader Note
              </p>
              <p className="mt-2 font-serif-display text-[15px] italic leading-relaxed text-[#2f2012]">
                “The moment the train leaves the ordinary world behind, everything feels quietly possible again.”
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={toggleMeToo}
                  aria-pressed={meToo}
                  className={`rounded-sm border px-3 py-1 text-xs font-semibold transition ${
                    meToo
                      ? "border-[#6b2d38] bg-[#6b2d38] text-[#f8edd1]"
                      : "border-[#8b5a2b]/45 bg-[#f2e4c1] text-[#3b2a18]"
                  }`}
                >
                  Me too {meToo ? "(1)" : "(0)"}
                </button>
                <button
                  type="button"
                  onClick={onJoinTalk}
                  className="im-book-btn !px-3 !py-1 !text-xs"
                >
                  Join the talk
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
