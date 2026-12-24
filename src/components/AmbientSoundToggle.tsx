"use client";

import React, { useEffect, useRef, useState } from "react";
import { CloudRain, Flame, VolumeX } from "lucide-react";

type AmbientMode = "off" | "rain" | "fireplace";

/**
 * Optional ambient Rain or Fireplace sound generator using Web Audio API.
 * Strictly OFF by default, zero external audio assets needed.
 */
export function AmbientSoundToggle({ compact = false }: { compact?: boolean }) {
  const [mode, setMode] = useState<AmbientMode>("off");
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const stopSound = () => {
    try {
      sourceRef.current?.stop();
      sourceRef.current?.disconnect();
    } catch {
      // Ignore already stopped
    }
    sourceRef.current = null;
  };

  const startSound = (next: AmbientMode) => {
    stopSound();
    if (next === "off") return;
    if (typeof window === "undefined") return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Pink-ish noise base for cozy rain or soft warm crackle
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (next === "rain") {
        lastOut = (lastOut + 0.04 * white) / 1.04;
        data[i] = lastOut * 2.2;
      } else {
        // Warm low fireplace rumble + occasional gentle pop
        lastOut = (lastOut + 0.015 * white) / 1.015;
        const pop = Math.random() > 0.9994 ? (Math.random() - 0.5) * 0.55 : 0;
        data[i] = lastOut * 2.8 + pop;
      }
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = next === "rain" ? 1300 : 420;

    const gain = ctx.createGain();
    gain.gain.value = next === "rain" ? 0.14 : 0.22;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    sourceRef.current = source;
    gainRef.current = gain;
  };

  useEffect(() => {
    return () => {
      stopSound();
      ctxRef.current?.close().catch(() => {});
    };
  }, []);

  const cycle = () => {
    const next: AmbientMode =
      mode === "off" ? "rain" : mode === "rain" ? "fireplace" : "off";
    setMode(next);
    startSound(next);
  };

  const Icon =
    mode === "rain" ? CloudRain : mode === "fireplace" ? Flame : VolumeX;
  const label =
    mode === "rain"
      ? "Rain · On"
      : mode === "fireplace"
      ? "Fireplace · On"
      : "Sound · Off";

  return (
    <button
      type="button"
      onClick={cycle}
      aria-label={`Ambient sound: ${label}. Click to cycle off, rain, or fireplace.`}
      className={`inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-medium transition ${
        mode === "off"
          ? "bg-[var(--bg-elevated)] text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
          : "bg-[var(--accent-soft)] text-[var(--accent)]"
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
      {!compact && <span>{label}</span>}
    </button>
  );
}
