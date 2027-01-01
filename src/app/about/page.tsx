import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Why I made Shelf Mate — Shelf Mate",
  description: "Why I made Shelf Mate.",
};

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)] transition hover:text-[var(--ink)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Library
      </Link>

      <article className="mt-6 rounded-sm border border-[var(--border)] bg-[var(--bg-elevated)] p-7 shadow-sm sm:p-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--plum)]">
          About Us
        </p>
        <h1 className="mt-2 font-serif-display text-3xl font-semibold leading-tight text-[var(--ink)] sm:text-4xl">
          Why I made Shelf Mate
        </h1>

        <div className="mt-6 space-y-4 text-[16px] leading-relaxed text-[var(--ink)] sm:text-[17px]">
          <p>First of all, I love reading books.</p>

          <p>
            And when you like a book so much that you can&apos;t move on from it,
            you need someone to talk to about it.
          </p>

          <p>
            I searched Reddit, I searched Goodreads. There are so many threads
            and so many discussions going on that you don&apos;t know where to
            join in, or where to find accurate information about a book.
          </p>

          <p>
            And I love talking about books, but I don&apos;t have friends who are
            readers. I need people I can yap to about them.
          </p>

          <p>So I created Shelf Mate.</p>

          <p className="pt-2 font-serif-display text-lg font-semibold italic text-[var(--ink)]">
            - Siya
          </p>
        </div>
      </article>
    </main>
  );
}
