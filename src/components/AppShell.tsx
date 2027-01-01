"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Lamp, Library, Sparkles, Sun } from "lucide-react";
import { BRAND_NAME } from "@/lib/brand";
import { useInkmood } from "./InkmoodProvider";

const SITE_THEME_KEY = "shelf_mate_site_theme_v1";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { globalMode, toggleGlobalMode } = useInkmood();
  const [siteTheme, setSiteTheme] = useState<"classic" | "royal-scrapbook">("classic");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SITE_THEME_KEY);
      if (saved === "royal-scrapbook") {
        setSiteTheme("royal-scrapbook");
        document.documentElement.setAttribute("data-site-theme", "royal-scrapbook");
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleSiteTheme = () => {
    const next = siteTheme === "classic" ? "royal-scrapbook" : "classic";
    setSiteTheme(next);
    if (next === "royal-scrapbook") {
      document.documentElement.setAttribute("data-site-theme", "royal-scrapbook");
    } else {
      document.documentElement.removeAttribute("data-site-theme");
    }
    try {
      window.localStorage.setItem(SITE_THEME_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      {/* Clean Minimal Top Bar (No login, opens straight into the library) */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-1 px-2.5 sm:gap-2 sm:px-8">
          <Link href="/" className="group flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--plum)] text-[#FAF7F1] transition group-hover:scale-105 sm:h-9 sm:w-9">
              <Library className="h-3.5 w-3.5 sm:h-4.5 sm:w-4.5" />
            </span>
            <div className="whitespace-nowrap">
              <span className="font-serif-display block text-[15px] font-semibold leading-none tracking-tight sm:text-2xl">
                {BRAND_NAME}
              </span>
              <span className="hidden text-[10px] uppercase tracking-[0.2em] text-[var(--ink-faint)] sm:block">
                Private Library
              </span>
            </div>
          </Link>

          <nav className="flex shrink-0 items-center gap-1 sm:gap-2.5" aria-label="Primary">
            <Link
              href="/"
              className={`hidden rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition sm:inline-block sm:px-3.5 sm:text-xs ${
                pathname === "/"
                  ? "bg-[var(--surface)] text-[var(--ink)]"
                  : "text-[var(--ink-muted)] hover:bg-[var(--surface)]/70 hover:text-[var(--ink)]"
              }`}
            >
              Library
            </Link>
            <Link
              href="/books"
              aria-label="Search books"
              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-[11px] font-semibold transition sm:px-3.5 sm:text-xs ${
                pathname === "/books"
                  ? "bg-[var(--surface)] text-[var(--ink)]"
                  : "text-[var(--ink-muted)] hover:bg-[var(--surface)]/70 hover:text-[var(--ink)]"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
            </Link>
            <Link
              href="/authors"
              className={`rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition sm:px-3 sm:text-xs ${
                pathname?.startsWith("/authors")
                  ? "bg-[var(--surface)] text-[var(--ink)]"
                  : "text-[var(--ink-muted)] hover:bg-[var(--surface)]/70 hover:text-[var(--ink)]"
              }`}
            >
              Authors
            </Link>
            <Link
              href="/about"
              className={`rounded-full px-1.5 py-1.5 text-[10.5px] font-semibold transition sm:px-3.5 sm:text-xs ${
                pathname === "/about"
                  ? "bg-[var(--surface)] text-[var(--ink)]"
                  : "text-[var(--ink-muted)] hover:bg-[var(--surface)]/70 hover:text-[var(--ink)]"
              }`}
            >
              <span className="hidden sm:inline">About Us</span>
              <span className="sm:hidden">About</span>
            </Link>
            <button
              type="button"
              onClick={toggleSiteTheme}
              aria-pressed={siteTheme === "royal-scrapbook"}
              title="Switch site theme between Classic and Royal Scrapbook"
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-1.5 text-[11px] font-semibold transition sm:px-2.5 sm:text-[11.5px] ${
                siteTheme === "royal-scrapbook"
                  ? "border-[#c7a252] bg-[#6b2230] text-[#fdf6ea]"
                  : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {siteTheme === "royal-scrapbook" ? "Royal Scrapbook" : "Classic"}
              </span>
              <span className="sr-only sm:hidden">
                {siteTheme === "royal-scrapbook" ? "Royal" : "Classic"}
              </span>
            </button>
            <button
              type="button"
              onClick={toggleGlobalMode}
              className="rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] p-1.5 text-[var(--ink-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--ink)] sm:p-2"
              aria-label={`Switch to ${globalMode === "cream" ? "lamp-lit dark" : "ivory"} mode`}
              title={globalMode === "cream" ? "Lamp-lit dark mode" : "Ivory mode"}
            >
              {globalMode === "cream" ? (
                <Lamp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              ) : (
                <Sun className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              )}
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-8 sm:pt-10">
        {children}
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--bg)]/95 py-6 text-xs text-[var(--ink-muted)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-8">
          <p className="font-serif-display text-sm font-semibold text-[var(--ink)]">
            {BRAND_NAME}
          </p>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-5">
            <Link href="/" className="hover:text-[var(--ink)] hover:underline">
              Library
            </Link>
            <Link href="/community" className="hover:text-[var(--ink)] hover:underline">
              Community
            </Link>
            <Link href="/authors" className="hover:text-[var(--ink)] hover:underline">
              Authors
            </Link>
            <Link href="/about" className="font-semibold hover:text-[var(--ink)] hover:underline">
              About Us
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
