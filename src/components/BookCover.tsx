"use client";

import React, { useState } from "react";
import { BookOpen } from "lucide-react";

export function BookCover({
  title,
  author,
  src,
  className = "h-20 w-14",
}: {
  title: string;
  author?: string;
  src?: string | null;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`${className} relative flex shrink-0 flex-col items-center justify-center overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[#ebe0c9] p-2.5 text-center text-[#2b2118] shadow-sm`}
    >
      {/* Always-present title placeholder behind the cover while loading or if missing */}
      <BookOpen className="mb-1 h-4 w-4 text-[#6B2D38] opacity-75" />
      <span className="font-serif-display line-clamp-3 text-[11px] font-semibold leading-tight">
        {title}
      </span>
      {author && (
        <span className="mt-1 line-clamp-1 text-[9px] text-[#6a5742]">
          {author}
        </span>
      )}

      {src && !failed && (
        <img
          src={src}
          alt={`Cover of ${title}`}
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
    </div>
  );
}
