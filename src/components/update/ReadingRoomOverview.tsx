"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Music, ShoppingBag } from "lucide-react";
import type { Book } from "@/lib/types";
import { renderAsteriskItalics } from "@/lib/summer-of-seventeen";
import {
  safeExternalHttpUrl,
  type BeforeYouReadData,
  type BookRecord,
  type InlineComment,
  type LibraryStoreData,
  type ReadingShelfStatus,
} from "@/lib/library-store";
import { BRAND_MASTHEAD } from "@/lib/brand";
import { getBuyBookUrl } from "@/lib/goodreads";
import {
  InlineCommentBubble,
  InlineCommentsDrawer,
} from "./InlineCommentsDrawer";

const stopFlip = (e: React.SyntheticEvent) => e.stopPropagation();

const DEFAULT_BYR: BeforeYouReadData = {
  happyEnding: { counts: { Yes: 0, No: 0, Bittersweet: 0 }, myAnswer: null },
  thirdPartyRift: { counts: { Yes: 0, No: 0 }, myAnswer: null },
  cliffhanger: { counts: { Yes: 0, No: 0 }, myAnswer: null },
};

const BYR_QUESTIONS: Array<{
  key: keyof BeforeYouReadData;
  prompt: string;
  options: string[];
}> = [
  { key: "happyEnding", prompt: "Is the ending happy?", options: ["Yes", "No", "Bittersweet"] },
  { key: "thirdPartyRift", prompt: "Does someone cause a rift between the leads?", options: ["Yes", "No"] },
  { key: "cliffhanger", prompt: "Does it end on a cliffhanger?", options: ["Yes", "No"] },
];

function upgradeCoverUrl(src: string | null): string | null {
  if (!src) return null;
  if (src.includes("covers.openlibrary.org")) {
    return src.replace(/-[SM]\.jpg(\?.*)?$/i, "-L.jpg$1");
  }
  return src;
}

function useSummaryText(book: Book, record: BookRecord) {
  const [workDesc, setWorkDesc] = useState<string | null>(null);

  useEffect(() => {
    setWorkDesc(null);
    if (book.metadata?.description?.trim()) return;
    if (!book.open_library_key || !/^OL\d+W$/i.test(book.open_library_key)) return;
    let cancelled = false;
    fetch(`https://openlibrary.org/works/${book.open_library_key}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const raw =
          typeof data.description === "string"
            ? data.description
            : typeof data.description?.value === "string"
            ? data.description.value
            : null;
        if (raw && raw.trim()) setWorkDesc(raw.trim());
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [book.open_library_key, book.metadata?.description]);

  const readerText = record.readerSummary?.trim() || "";
  const olText = book.metadata?.description?.trim() || workDesc?.trim() || "";
  const fullText = readerText || olText;
  const isCustomBook =
    Boolean(book.open_library_key) && !/^OL\d+W$/i.test(book.open_library_key);
  const source = readerText
    ? "Reader-added"
    : isCustomBook && book.metadata?.description?.trim()
    ? "Author-provided"
    : olText
    ? "Open Library"
    : null;

  // Split long summary cleanly so overflow continues on the right page (no scrollbars!)
  const LEFT_MAX = 480;
  let leftText = fullText;
  let rightText = "";
  if (fullText.length > LEFT_MAX) {
    const cut = fullText.lastIndexOf(" ", LEFT_MAX);
    const idx = cut > 220 ? cut : LEFT_MAX;
    leftText = fullText.slice(0, idx).trim();
    rightText = fullText.slice(idx).trim();
  }

  return { fullText, leftText, rightText, source };
}

function SmallFullCover({
  title,
  author,
  src,
  className = "",
}: {
  title: string;
  author: string;
  src: string | null;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const resolved = upgradeCoverUrl(src);

  useEffect(() => setFailed(false), [resolved]);

  if (!resolved || failed) {
    return (
      <div
        className={`flex aspect-[2/3] flex-col items-center justify-center rounded-[2px] border border-[#6e4724]/55 bg-[#3e271a] p-2 text-center text-[#f5ebd6] ${className}`}
      >
        <span className="line-clamp-3 text-[12px] font-semibold leading-tight">{title}</span>
        <span className="mt-1 line-clamp-1 text-[10px] italic text-[#dfcaa0]">{author}</span>
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={`${title} cover`}
      decoding="async"
      onError={() => setFailed(true)}
      className={`rounded-[2px] border border-[#6e4724]/40 bg-[#f6ecd2] object-contain shadow-md ${className}`}
    />
  );
}

export function ReadingRoomLeftPage({
  book,
  record,
  patch,
}: {
  book: Book;
  record: BookRecord;
  patch: (next: Partial<BookRecord>) => void;
}) {
  const { leftText, source } = useSummaryText(book, record);
  const [showSummaryEdit, setShowSummaryEdit] = useState(false);
  const [summaryDraft, setSummaryDraft] = useState(record.readerSummary || "");
  const [revealByr, setRevealByr] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const byr = record.beforeYouRead || DEFAULT_BYR;
  const answerByr = (qKey: keyof BeforeYouReadData, option: string) => {
    const q = byr[qKey];
    const nextCounts = { ...q.counts };
    const prev = q.myAnswer;
    const nextAnswer = prev === option ? null : option;
    if (prev && nextCounts[prev] > 0) nextCounts[prev] -= 1;
    if (nextAnswer) nextCounts[nextAnswer] = (nextCounts[nextAnswer] || 0) + 1;
    patch({
      beforeYouRead: {
        ...byr,
        [qKey]: { ...q, counts: nextCounts, myAnswer: nextAnswer },
      },
    });
  };

  const inlineMap = record.inlineComments || {};
  const leftComments = inlineMap["summary-p-0"] || [];

  const addComment = (body: string) => {
    const entry: InlineComment = {
      id: `ic-${Date.now()}`,
      author: "You",
      body,
      createdAt: new Date().toISOString(),
    };
    patch({
      inlineComments: { ...inlineMap, "summary-p-0": [...leftComments, entry] },
    });
  };

  return (
    <div
      onPointerDown={stopFlip}
      onPointerUp={stopFlip}
      onMouseDown={stopFlip}
      onMouseUp={stopFlip}
      onClick={stopFlip}
      onTouchStart={stopFlip}
      onWheel={stopFlip}
      className="mb-page-inner !overflow-hidden gap-3 !py-4"
    >
      {/* Masthead on one line with double rule below */}
      <div className="flex items-baseline justify-between gap-3 whitespace-nowrap text-[10.5px] uppercase tracking-[0.2em] text-[#8f3d24]">
        <span className="font-semibold">{BRAND_MASTHEAD}</span>
        <span className="truncate text-[#5e4736]">
          {book.metadata?.genre || "Fiction"}
          {book.first_publish_year ? ` · ${book.first_publish_year}` : ""}
        </span>
      </div>
      <div className="ed-double-rule -mt-1.5" />

      {/* Much larger title headline, author underneath */}
      <header className="text-center">
        <h2 className="text-[clamp(28px,4.2vh,44px)] font-bold leading-[1.06] tracking-[-0.015em] text-[#22160f]">
          {book.title}
        </h2>
        <p className="mt-1 text-[16px] italic text-[#5e4736]">
          by{" "}
          {book.metadata?.author_slug ? (
            <Link
              href={`/authors/${book.metadata.author_slug}`}
              className="underline decoration-[#8f3d24]/50 underline-offset-2 hover:text-[#8f3d24]"
            >
              {book.author}
            </Link>
          ) : (
            book.author
          )}
        </p>
        {(book.metadata?.format || book.metadata?.isbn) && (
          <p className="mt-0.5 text-[11.5px] text-[#6e523a]">
            {[
              book.metadata?.format,
              book.metadata?.isbn ? `ISBN ${book.metadata.isbn}` : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}
      </header>

      {/* Compact Before You Read */}
      <section className="rounded-[2px] border border-[#3e271a]/25 bg-[#f7ebd2]/75 px-3 py-1.5 text-[12.5px]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#8f3d24]">
            Before you read
          </span>
          <button
            type="button"
            onClick={() => setRevealByr((v) => !v)}
            className="text-[12px] font-semibold text-[#8f3d24] underline underline-offset-2"
          >
            {revealByr ? "Hide" : "Reveal answers"}
          </button>
        </div>
        {revealByr && (
          <div className="mt-1.5 space-y-1.5 border-t border-[#3e271a]/15 pt-1.5">
            {BYR_QUESTIONS.map((q) => {
              const st = byr[q.key];
              const answered = q.options.filter((o) => (st.counts[o] || 0) > 0);
              const total = q.options.reduce((a, o) => a + (st.counts[o] || 0), 0);
              const disagree = answered.length >= 2;
              return (
                <div key={q.key} className="flex flex-wrap items-center justify-between gap-1">
                  <span className="font-semibold text-[#22160f]">{q.prompt}</span>
                  <div className="flex flex-wrap items-center gap-1">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        aria-pressed={st.myAnswer === opt}
                        onClick={() => answerByr(q.key, opt)}
                        className={`rounded-[2px] border px-1.5 py-0.5 text-[11px] ${
                          st.myAnswer === opt
                            ? "border-[#8f3d24] bg-[#8f3d24] text-[#fdf6e8]"
                            : "border-[#3e271a]/25 bg-[#faf1da] text-[#3e271a]"
                        }`}
                      >
                        {opt} ({st.counts[opt] || 0})
                      </button>
                    ))}
                    <span className="text-[10.5px] italic text-[#8f3d24]">
                      {total === 0 ? "Not known yet" : disagree ? "Readers disagree" : ""}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Full uncropped cover (~40% width) with wrapped summary, drop cap & 2 justified columns */}
      <div className="min-h-0 flex-1 overflow-hidden">
        {!leftText ? (
          <div className="flex items-start gap-4">
            <SmallFullCover
              title={book.title}
              author={book.author}
              src={book.cover_url}
              className="w-[40%] max-w-[190px] shrink-0"
            />
            <div className="space-y-2 pt-2">
              <p className="text-[15px] italic text-[#5e4736]">
                No spoiler-free summary available yet.
              </p>
              <button
                type="button"
                onClick={() => setShowSummaryEdit((v) => !v)}
                className="mb-btn !px-3 !py-1 !text-[13px]"
              >
                {showSummaryEdit ? "Cancel" : "Add summary"}
              </button>
              {showSummaryEdit && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    patch({ readerSummary: summaryDraft.trim() });
                    setShowSummaryEdit(false);
                  }}
                  className="space-y-1.5"
                >
                  <textarea
                    value={summaryDraft}
                    onChange={(e) => setSummaryDraft(e.target.value)}
                    rows={4}
                    placeholder="Write a spoiler-free summary..."
                    className="w-full rounded-[2px] border border-[#3e271a]/35 bg-[#faf1da] p-2 text-[13.5px] outline-none"
                  />
                  <button type="submit" className="mb-btn mb-btn-active !px-3 !py-1 !text-[12.5px]">
                    Save
                  </button>
                </form>
              )}
            </div>
          </div>
        ) : (
          <div className="im-v2-news-cols text-justify text-[15px] leading-[1.54] text-[#281b10]">
            <SmallFullCover
              title={book.title}
              author={book.author}
              src={book.cover_url}
              className="float-left mb-2 mr-3.5 w-[40%] max-w-[175px]"
            />
            <p className="ed-dropcap">
              {renderAsteriskItalics(leftText)}
              <InlineCommentBubble
                count={leftComments.length}
                label="summary"
                onClick={() => setDrawerOpen(true)}
              />
            </p>
            {source && (
              <p className="mt-2 clear-left text-left text-[11.5px] italic text-[#5e4736]">
                Source: {source}
              </p>
            )}
          </div>
        )}
      </div>

      <p className="pt-0.5 text-center text-[13px] text-[#5e442c]">3</p>

      <InlineCommentsDrawer
        open={drawerOpen}
        title="Summary"
        comments={leftComments}
        onClose={() => setDrawerOpen(false)}
        onAddComment={addComment}
      />
    </div>
  );
}

export function ReadingRoomRightPage({
  book,
  record,
  store,
  shieldOn,
  patch,
  onAddCharacter,
}: {
  book: Book;
  record: BookRecord;
  store: LibraryStoreData;
  shieldOn: boolean;
  patch: (next: Partial<BookRecord>) => void;
  onAddCharacter?: () => void;
}) {
  const { rightText } = useSummaryText(book, record);
  const [quoteDrawerOpen, setQuoteDrawerOpen] = useState(false);
  const [linksOpen, setLinksOpen] = useState(false);
  const [grInput, setGrInput] = useState(
    record.goodreadsUrl || book.metadata?.goodreads_url || ""
  );
  const [azInput, setAzInput] = useState(
    record.amazonUrl || book.metadata?.amazon_url || ""
  );
  const [linkError, setLinkError] = useState<string | null>(null);

  useEffect(() => {
    setGrInput(record.goodreadsUrl || book.metadata?.goodreads_url || "");
    setAzInput(record.amazonUrl || book.metadata?.amazon_url || "");
  }, [
    book.open_library_key,
    record.goodreadsUrl,
    record.amazonUrl,
    book.metadata?.goodreads_url,
    book.metadata?.amazon_url,
  ]);

  const websiteUrl = safeExternalHttpUrl(book.metadata?.website_url);
  const goodreadsUrl = safeExternalHttpUrl(
    record.goodreadsUrl || book.metadata?.goodreads_url
  );
  const amazonUrl = safeExternalHttpUrl(
    record.amazonUrl || book.metadata?.amazon_url
  );
  const namyaSetuUrl = safeExternalHttpUrl(book.metadata?.namya_setu_url);

  const handleSaveBookLinks = (e: React.FormEvent) => {
    e.preventDefault();
    const grTrim = grInput.trim();
    const azTrim = azInput.trim();
    if (grTrim && !safeExternalHttpUrl(grTrim)) {
      setLinkError("Goodreads link must start with https:// or http://");
      return;
    }
    if (azTrim && !safeExternalHttpUrl(azTrim)) {
      setLinkError("Amazon link must start with https:// or http://");
      return;
    }
    setLinkError(null);
    patch({
      goodreadsUrl: grTrim || undefined,
      amazonUrl: azTrim || undefined,
    });
    setLinksOpen(false);
  };

  const buyUrl =
    book.metadata?.buy_url ||
    getBuyBookUrl({
      title: book.title,
      author: book.author,
      isbn: book.metadata?.isbn,
    });

  const bookGenre = (book.metadata?.genre || "").toLowerCase().trim();
  const bookTags = new Set(
    (book.metadata?.tags || []).map((t) => t.toLowerCase().trim())
  );
  const similar = store.books
    .filter((b) => b.open_library_key !== book.open_library_key)
    .map((b) => {
      const sameAuthor =
        b.author &&
        book.author &&
        b.author.toLowerCase() === book.author.toLowerCase();
      const sharedTags = (b.metadata?.tags || []).filter((t) =>
        bookTags.has(t.toLowerCase().trim())
      );
      const bGenre = (b.metadata?.genre || "").toLowerCase().trim();
      const sameGenre = Boolean(bookGenre && bGenre && bookGenre === bGenre);
      let reason = "";
      if (sameAuthor) reason = `Same author`;
      else if (sharedTags.length > 0) reason = sharedTags[0];
      else if (sameGenre) reason = b.metadata?.genre || "";
      return { book: b, reason };
    })
    .filter((x) => x.reason)
    .slice(0, 3);

  const firstSong = (record.soundtrack || [])[0];
  const characters = record.characters || [];
  const inlineMap = record.inlineComments || {};
  const quoteComments = inlineMap["saved-quote"] || [];

  const addQuoteComment = (body: string) => {
    const entry: InlineComment = {
      id: `ic-${Date.now()}`,
      author: "You",
      body,
      createdAt: new Date().toISOString(),
    };
    patch({
      inlineComments: { ...inlineMap, "saved-quote": [...quoteComments, entry] },
    });
  };

  return (
    <div
      onPointerDown={stopFlip}
      onPointerUp={stopFlip}
      onMouseDown={stopFlip}
      onMouseUp={stopFlip}
      onClick={stopFlip}
      onTouchStart={stopFlip}
      onWheel={stopFlip}
      className="mb-page-inner !overflow-hidden gap-3 !py-4"
    >
      {/* Continue article here if summary is long */}
      {rightText && (
        <div className="border-b border-[#3e271a]/25 pb-2.5">
          <p className="mb-1 text-[10.5px] uppercase tracking-[0.18em] text-[#8f3d24]">
            Continued
          </p>
          <p className="line-clamp-5 text-justify text-[14.5px] leading-[1.52] text-[#281b10]">
            {renderAsteriskItalics(rightText)}
          </p>
        </div>
      )}

      {/* Character sketches as small framed portraits — ONLY ONE "Add a character" button */}
      <section className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#5e4736]">
            Characters
          </p>
          {onAddCharacter && (
            <button
              type="button"
              onClick={onAddCharacter}
              className="text-[12px] font-semibold text-[#8f3d24] underline underline-offset-2"
            >
              Add a character
            </button>
          )}
        </div>
        {characters.length === 0 ? (
          <p className="text-[13px] italic text-[#5e4736]">
            No character portraits yet.
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {characters.slice(0, 3).map((ch) => {
              const hidden = shieldOn && ch.spoilerPct > 0;
              const img = ch.images?.[0]?.src;
              const initials = ch.name
                .split(/\s+/)
                .map((w) => w[0])
                .slice(0, 2)
                .join("");
              return (
                <div
                  key={ch.id}
                  className="flex flex-col items-center rounded-[2px] border border-[#6e4724]/35 bg-[#faf1da] p-1.5 text-center"
                >
                  <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 border-[#6e4724]/50 bg-[#e8d5ac]">
                    {img && !hidden ? (
                      <img src={img} alt={ch.name} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-[13px] font-semibold text-[#4a2c18]">
                        {hidden ? "?" : initials}
                      </span>
                    )}
                  </div>
                  <p className={`mt-1 w-full truncate text-[12px] font-semibold text-[#22160f] ${hidden ? "blur-[3px]" : ""}`}>
                    {ch.name}
                  </p>
                  <p className={`w-full truncate text-[10.5px] italic text-[#5e4736] ${hidden ? "blur-[3px]" : ""}`}>
                    {ch.roleNote}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Favourite quote as a large pull quote between two rules */}
      <figure className="border-y-2 border-[#3e271a]/35 py-2.5 text-center">
        <input
          type="text"
          value={record.favoriteQuote || ""}
          onChange={(e) => patch({ favoriteQuote: e.target.value })}
          placeholder="“Add a favourite pull quote…”"
          className="w-full bg-transparent text-center font-handwritten text-[24px] leading-snug text-[#22160f] outline-none placeholder:italic placeholder:text-[#7a6149]"
        />
        <div className="mt-0.5 flex items-center justify-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#8f3d24]">
          <span>Favourite Quote</span>
          <InlineCommentBubble
            count={quoteComments.length}
            label="pull quote"
            onClick={() => setQuoteDrawerOpen(true)}
          />
        </div>
      </figure>

      {/* Playlist as one slim line */}
      <div className="flex items-center gap-2 border-b border-[#3e271a]/20 pb-1.5 text-[13px]">
        <Music className="h-3.5 w-3.5 shrink-0 text-[#8f3d24]" aria-hidden="true" />
        <span className="truncate font-semibold text-[#22160f]">
          {firstSong ? firstSong.title : "No playlist added yet"}
        </span>
        <span className="ml-auto shrink-0 text-[11px] italic text-[#5e4736]">
          never autoplays
        </span>
      </div>

      {/* Similar books as a row of three covers */}
      {similar.length > 0 && (
        <section className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#5e4736]">
            Similar Books
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {similar.map(({ book: sim, reason }) => (
              <div key={sim.open_library_key} className="flex flex-col items-center text-center">
                <SmallFullCover
                  title={sim.title}
                  author={sim.author}
                  src={sim.cover_url}
                  className="aspect-[2/3] h-[86px] w-auto"
                />
                <p className="mt-1 w-full truncate text-[11.5px] font-semibold text-[#22160f]">
                  {sim.title}
                </p>
                <p className="w-full truncate text-[10px] italic text-[#8f3d24]">
                  {reason}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Compact status + buy link pinned neatly at bottom */}
      <div className="mt-auto space-y-1.5 border-t border-[#3e271a]/25 pt-2">
        <div className="flex flex-wrap gap-1">
          {(
            [
              ["want_to_read", "Want to read"],
              ["reading", "Reading"],
              ["paused", "Paused"],
              ["finished", "Finished"],
            ] as Array<[ReadingShelfStatus, string]>
          ).map(([val, label]) => {
            const active = !record.dnf && record.status === val;
            return (
              <button
                key={val}
                type="button"
                aria-pressed={active}
                onClick={() => patch({ status: val, dnf: false })}
                className={`mb-btn !px-2.5 !py-0.5 !text-[12px] ${
                  active ? "mb-btn-active" : ""
                }`}
              >
                {label}
              </button>
            );
          })}
          <button
            type="button"
            aria-pressed={Boolean(record.dnf)}
            onClick={() => patch({ dnf: !record.dnf })}
            className={`mb-btn !px-2.5 !py-0.5 !text-[12px] ${
              record.dnf ? "mb-btn-active" : ""
            }`}
          >
            DNF
          </button>
          <a
            href={buyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto inline-flex items-center gap-1 text-[12px] font-semibold text-[#8f3d24] underline"
          >
            <ShoppingBag className="h-3 w-3" aria-hidden="true" />
            Buy
            <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
          </a>
        </div>

        {/* Optional author-supplied links (empty ones stay hidden) */}
        <div className="flex flex-wrap items-center gap-1.5">
          {websiteUrl && (
            <a
              href={websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mb-btn mb-btn-active inline-flex items-center gap-1 !px-2.5 !py-0.5 !text-[11.5px]"
            >
              Visit book website
              <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
            </a>
          )}
          {amazonUrl && (
            <a
              href={amazonUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mb-btn inline-flex items-center gap-1 !px-2.5 !py-0.5 !text-[11.5px]"
            >
              Get on Amazon
              <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
            </a>
          )}
          {goodreadsUrl && (
            <a
              href={goodreadsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mb-btn inline-flex items-center gap-1 !px-2.5 !py-0.5 !text-[11.5px]"
            >
              View on Goodreads
              <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
            </a>
          )}
          {namyaSetuUrl && (
            <a
              href={namyaSetuUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mb-btn inline-flex items-center gap-1 !px-2.5 !py-0.5 !text-[11.5px]"
            >
              View on Namya Setu
              <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
            </a>
          )}
          <button
            type="button"
            onClick={() => setLinksOpen((v) => !v)}
            aria-expanded={linksOpen}
            className="text-[11px] font-medium text-[#6e523a] underline hover:text-[#3e271a]"
          >
            {goodreadsUrl || amazonUrl ? "Edit links" : "Add book links"}
          </button>
        </div>

        {linksOpen && (
          <form
            onSubmit={handleSaveBookLinks}
            className="space-y-1.5 rounded-sm border border-[#3e271a]/25 bg-[#fbf4e4] p-2 text-[11.5px]"
          >
            <input
              type="url"
              value={grInput}
              onChange={(e) => setGrInput(e.target.value)}
              placeholder="Goodreads URL (optional)"
              aria-label="Goodreads URL"
              className="w-full rounded-[2px] border border-[#3e271a]/30 bg-white/85 px-2 py-1 text-[11.5px] text-[#22160f]"
            />
            <input
              type="url"
              value={azInput}
              onChange={(e) => setAzInput(e.target.value)}
              placeholder="Amazon URL (optional)"
              aria-label="Amazon URL"
              className="w-full rounded-[2px] border border-[#3e271a]/30 bg-white/85 px-2 py-1 text-[11.5px] text-[#22160f]"
            />
            {linkError && (
              <p className="text-[11px] text-[#8f2424]">{linkError}</p>
            )}
            <div className="flex gap-1.5">
              <button
                type="submit"
                className="mb-btn mb-btn-active !px-2.5 !py-0.5 !text-[11px]"
              >
                Save links
              </button>
              <button
                type="button"
                onClick={() => {
                  setLinksOpen(false);
                  setLinkError(null);
                }}
                className="mb-btn !px-2.5 !py-0.5 !text-[11px]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <p className="text-center text-[12.5px] text-[#5e442c]">4</p>
      </div>

      <InlineCommentsDrawer
        open={quoteDrawerOpen}
        title="Favourite Quote"
        comments={quoteComments}
        onClose={() => setQuoteDrawerOpen(false)}
        onAddComment={addQuoteComment}
      />
    </div>
  );
}
