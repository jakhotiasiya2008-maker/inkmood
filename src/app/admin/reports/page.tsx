"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, ShieldAlert, Trash2, XCircle } from "lucide-react";
import { useInkmood } from "@/components/InkmoodProvider";

export default function AdminReportsPage() {
  const {
    currentUser,
    reports,
    profiles,
    boards,
    comments,
    updateReportStatus,
    deleteReportedContent,
  } = useInkmood();

  if (!currentUser?.is_admin) {
    return (
      <div className="mx-auto max-w-lg py-20 text-center">
        <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-[var(--danger)]" />
        <h1 className="font-serif-display text-2xl font-semibold">
          Admin access required
        </h1>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">
          This moderation queue is restricted to accounts with{" "}
          <code className="font-mono-note">is_admin = true</code>.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--accent-ink)]"
        >
          Back to feed
        </Link>
      </div>
    );
  }

  const getTargetInfo = (type: string, id: string) => {
    if (type === "board") {
      const b = boards.find((x) => x.id === id);
      return b
        ? { label: b.title, href: `/boards/${b.id}`, exists: true }
        : { label: "(Deleted board)", href: null, exists: false };
    }
    if (type === "comment") {
      const c = comments.find((x) => x.id === id);
      return c
        ? { label: c.body.slice(0, 70), href: null, exists: true }
        : { label: "(Deleted comment)", href: null, exists: false };
    }
    const u = profiles.find((x) => x.id === id);
    return u
      ? {
          label: `${u.display_name} (@${u.username})`,
          href: `/profile/${u.username}`,
          exists: true,
        }
      : { label: "(Removed user)", href: null, exists: false };
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-1">
        <p className="font-mono-note text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
          Moderation Queue
        </p>
        <h1 className="font-serif-display text-3xl font-semibold">
          Community Reports
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Review flagged mood boards, comments, and accounts.
        </p>
      </header>

      <div className="space-y-3">
        {reports.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[var(--border-strong)] p-12 text-center text-sm text-[var(--ink-muted)]">
            All clear — no reports in the queue.
          </div>
        ) : (
          reports.map((report) => {
            const reporter = profiles.find((p) => p.id === report.reporter_id);
            const target = getTargetInfo(report.target_type, report.target_id);
            return (
              <div
                key={report.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-note rounded-full bg-[var(--surface)] px-2.5 py-0.5 text-[10px] font-semibold uppercase">
                        {report.target_type}
                      </span>
                      <span
                        className={`font-mono-note rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                          report.status === "open"
                            ? "bg-[var(--danger)]/15 text-[var(--danger)]"
                            : "bg-[var(--surface)] text-[var(--ink-muted)]"
                        }`}
                      >
                        {report.status}
                      </span>
                      <span className="text-xs font-semibold">
                        {report.reason}
                      </span>
                    </div>

                    <p className="text-sm">
                      Target:{" "}
                      {target.href ? (
                        <Link
                          href={target.href}
                          className="font-medium text-[var(--accent)] hover:underline"
                        >
                          {target.label}
                        </Link>
                      ) : (
                        <span className="text-[var(--ink-muted)]">
                          {target.label}
                        </span>
                      )}
                    </p>

                    {report.details && (
                      <p className="text-xs text-[var(--ink-muted)]">
                        “{report.details}”
                      </p>
                    )}

                    <p className="text-[11px] text-[var(--ink-faint)]">
                      Reported by {reporter?.display_name || "Unknown"} ·{" "}
                      {new Date(report.created_at).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateReportStatus(report.id, "dismissed")}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--surface)]"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Dismiss
                    </button>
                    <button
                      type="button"
                      onClick={() => updateReportStatus(report.id, "resolved")}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--success)] hover:bg-[var(--surface)]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Resolve
                    </button>
                    {report.target_type !== "user" && target.exists && (
                      <button
                        type="button"
                        onClick={() => deleteReportedContent(report)}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--danger)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete content
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
