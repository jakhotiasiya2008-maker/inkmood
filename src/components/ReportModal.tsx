"use client";

import React, { useState } from "react";
import { Flag, X } from "lucide-react";
import { useInkmood } from "./InkmoodProvider";
import type { Report } from "@/lib/types";

const REASONS = [
  "Unmarked spoiler",
  "Copyright / unauthorized image",
  "Harassment or unkind behavior",
  "Spam or off-topic",
  "Other",
];

export function ReportModal({
  open,
  onClose,
  targetType,
  targetId,
  targetLabel,
}: {
  open: boolean;
  onClose: () => void;
  targetType: Report["target_type"];
  targetId: string;
  targetLabel: string;
}) {
  const { submitReport } = useInkmood();
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitReport({ targetType, targetId, reason, details });
    setDetails("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2">
            <Flag className="h-4.5 w-4.5 text-[var(--danger)]" />
            <h3 className="font-serif-display text-lg font-semibold">
              Report {targetType}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-[var(--ink-muted)] hover:bg-[var(--surface)]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          Reporting: <span className="font-medium text-[var(--ink)]">{targetLabel}</span>
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-muted)]">
              Reason
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
            >
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-muted)]">
              Details (optional)
            </label>
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={3}
              placeholder="Share a quick note for moderators..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-4 py-2 text-xs font-semibold text-[var(--ink-muted)] hover:bg-[var(--surface)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[var(--danger)] px-5 py-2 text-xs font-semibold text-white transition hover:opacity-90"
            >
              Submit Report
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
