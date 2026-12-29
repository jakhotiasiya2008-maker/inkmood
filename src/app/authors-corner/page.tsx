"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Feather, HeartHandshake } from "lucide-react";
import { GenreCommunityPanel } from "@/components/GenreCommunityPanel";

const CORNER_SECTIONS = [
  {
    id: "authors-corner-introductions",
    label: "Introductions",
    subtitle: "Say hello, share what you write, and meet fellow authors and coaches.",
    emptyMessage: "Pull up a chair and introduce yourself to the table.",
  },
  {
    id: "authors-corner-writing-talk",
    label: "Writing talk",
    subtitle: "Craft, pacing, drafting habits, and quiet encouragement.",
    emptyMessage: "Share a drafting question or a small win from your desk.",
  },
  {
    id: "authors-corner-publishing",
    label: "Publishing and promotion",
    subtitle: "Launch notes, milestones, and thoughtful book promotion.",
    emptyMessage: "Share your release or publishing milestone here.",
  },
  {
    id: "authors-corner-open-table",
    label: "Open table",
    subtitle: "Unhurried conversations about books, creative life, and everything between.",
    emptyMessage: "Start the first conversation at the open table.",
  },
] as const;

export default function AuthorsCornerPage() {
  const [activeId, setActiveId] = useState<string>(CORNER_SECTIONS[0].id);
  const active =
    CORNER_SECTIONS.find((s) => s.id === activeId) || CORNER_SECTIONS[0];

  return (
    <div className="im-warm-wall relative -mb-16 -mt-6 ml-[calc(50%-50vw)] mr-[calc(50%-50vw)] min-h-[100dvh] w-screen pb-16 pt-6 text-[#f3e6cb] sm:-mt-10 sm:pt-8">
      <main className="mx-auto max-w-4xl space-y-6 px-3 sm:px-6">
        {/* Heading */}
        <div className="border-b border-[#b58b42]/35 pb-5">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/authors"
              className="brass-plate inline-flex min-h-[38px] items-center gap-1.5 rounded-[2px] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Authors
            </Link>
            <Link
              href="/"
              className="text-xs font-semibold text-[#e4c580] underline underline-offset-2 hover:text-[#f7ecd2]"
            >
              Library Home
            </Link>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <Feather
              className="h-6 w-6 text-[#d9b468]"
              aria-hidden="true"
            />
            <h1 className="font-serif-display text-3xl font-semibold text-[#f7ecd2] sm:text-4xl">
              Author&apos;s Corner
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-[#d9c5a0]">
            A simple, warm discussion forum where authors and writing coaches
            connect. No ratings, rankings, or swap board.
          </p>

          {/* Short community guidelines note */}
          <div
            role="note"
            aria-label="Community guidelines"
            className="mt-4 flex items-start gap-2.5 rounded-sm border border-[#c9a45c]/45 bg-[#22130b]/90 px-4 py-3 text-xs leading-relaxed text-[#f0e2c6]"
          >
            <HeartHandshake
              className="mt-0.5 h-4 w-4 shrink-0 text-[#e4c580]"
              aria-hidden="true"
            />
            <p>
              <strong className="font-semibold text-[#f7ecd2]">
                Community guidelines:
              </strong>{" "}
              be kind, give feedback only when asked, promote only in{" "}
              <em>Publishing and promotion</em>, and no unsolicited pitching.
            </p>
          </div>
        </div>

        {/* Four section tabs */}
        <div
          role="tablist"
          aria-label="Author's Corner sections"
          className="flex flex-wrap gap-2"
        >
          {CORNER_SECTIONS.map((sec) => {
            const selected = sec.id === active.id;
            return (
              <button
                key={sec.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveId(sec.id)}
                className={`min-h-[40px] rounded-[2px] border px-4 py-1.5 text-xs font-semibold tracking-wide transition ${
                  selected
                    ? "brass-plate"
                    : "border-[#b58b42]/45 bg-[#22130b] text-[#e9d8b6] hover:bg-[#311d11]"
                }`}
              >
                {sec.label}
              </button>
            );
          })}
        </div>

        {/* Reused GenreCommunityPanel with role picker & report button */}
        <div className="-mx-3 sm:-mx-6">
          <GenreCommunityPanel
            genreLabel={active.label}
            storageKeyOverride={active.id}
            subtitle={active.subtitle}
            emptyMessage={active.emptyMessage}
            enableRolePicker
            enableReportButton
            hideBookTag
          />
        </div>
      </main>
    </div>
  );
}
