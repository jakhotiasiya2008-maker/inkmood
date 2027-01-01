"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Users } from "lucide-react";
import { GenreCommunityPanel } from "@/components/GenreCommunityPanel";

const LIBRARY_GENRES = [
  "Adventure",
  "Biography",
  "Classics",
  "Fantasy",
  "Graphic Novels",
  "Historical Fiction",
  "Horror",
  "Mystery & Thriller",
  "Non-fiction",
  "Philosophy",
  "Poetry",
  "Romance",
  "Science Fiction",
  "Self-help",
  "Young Adult Contemporary Fiction",
] as const;

export default function CommunityPage() {
  const [activeGenre, setActiveGenre] = useState<string>(LIBRARY_GENRES[0]);

  return (
    <div className="im-warm-wall relative -mb-16 -mt-6 ml-[calc(50%-50vw)] mr-[calc(50%-50vw)] min-h-[100dvh] w-screen pb-16 pt-6 text-[#f3e6cb] sm:-mt-10 sm:pt-8">
      <main className="mx-auto max-w-5xl space-y-6 px-3 sm:px-6">
        <div className="border-b border-[#b58b42]/35 pb-5">
          <Link
            href="/"
            className="brass-plate inline-flex min-h-[38px] items-center gap-1.5 rounded-[2px] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Library
          </Link>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <Users className="h-6 w-6 text-[#d9b468]" aria-hidden="true" />
            <h1 className="font-serif-display text-3xl font-semibold text-[#f7ecd2] sm:text-4xl">
              Community
            </h1>
          </div>
          <p className="mt-1.5 max-w-2xl text-sm text-[#d9c5a0]">
            Choose a genre and Spill the Ink. Posts are currently saved only in
            this browser — spoilers stay hidden until you tap.
          </p>

          {/* Genre list matching the library bookcase */}
          <div
            role="tablist"
            aria-label="Genre communities"
            className="mt-4 flex flex-wrap gap-2"
          >
            {LIBRARY_GENRES.map((genre) => {
              const selected = activeGenre === genre;
              return (
                <button
                  key={genre}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveGenre(genre)}
                  className={`min-h-[38px] rounded-[2px] border px-3.5 py-1.5 text-xs font-semibold tracking-wide transition ${
                    selected
                      ? "brass-plate"
                      : "border-[#b58b42]/45 bg-[#22130b] text-[#e9d8b6] hover:bg-[#311d11]"
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>
        </div>

        {/* Shared GenreCommunityPanel — exact same localStorage threads as each genre shelf's Community button */}
        <div className="-mx-3 sm:-mx-6">
          <GenreCommunityPanel genreLabel={activeGenre} />
        </div>
      </main>
    </div>
  );
}
