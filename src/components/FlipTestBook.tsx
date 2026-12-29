"use client";

import React, { useEffect, useRef, useState } from "react";
import { PageFlip } from "page-flip";

const PAGES = [
  {
    num: 1,
    title: "Page One",
    subtitle: "The First Leaf",
    body: "Drag the bottom-right corner slowly toward the center fold. You should see this single soft sheet lift, curl over, cast a moving shadow, and reveal Page Three beneath it while the rest of the book stays completely still.",
    note: "Front side · Soft paper (data-density='soft')",
  },
  {
    num: 2,
    title: "Page Two",
    subtitle: "The Right Hand Page",
    body: "This is the right-hand page of the first spread. Grab its outer corner or click Next to curl this single leaf over the spine to reveal the next spread.",
    note: "Right leaf · 1000ms flip duration",
  },
  {
    num: 3,
    title: "Page Three",
    subtitle: "Beneath the Curl",
    body: "You turned into the second spread. The aged yellowed paper, brown foxing spots, worn darker edges, and center shadow stay crisp during the entire curl.",
    note: "Second spread · Left leaf",
  },
  {
    num: 4,
    title: "Page Four",
    subtitle: "Across the Gutter",
    body: "Try clicking the jump buttons (Pages 1–6) at the top or pressing the Left and Right arrow keys. Every jump uses StPageFlip's real curl animation — never a fade, slide, or instant snap.",
    note: "Second spread · Right leaf",
  },
  {
    num: 5,
    title: "Page Five",
    subtitle: "Near the Closing",
    body: "Resize the browser window or rotate a phone and the book recalculates its exact width and height to keep filling 100vw by 100dvh edge to edge.",
    note: "Third spread · Left leaf",
  },
  {
    num: 6,
    title: "Page Six",
    subtitle: "The Final Leaf",
    body: "Drag the outer left corner backward or click Previous to curl back toward Page One. Once you approve this curl test, we will put this exact engine into the real Shelf Mate open book.",
    note: "Third spread · Right leaf",
  },
];

export default function FlipTestBook() {
  const hostRef = useRef<HTMLDivElement>(null);
  const pfRef = useRef<PageFlip | null>(null);
  const [pageIdx, setPageIdx] = useState(0);
  const [stateLabel, setStateLabel] = useState("read");
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  useEffect(() => {
    const updateSize = () => {
      setSize({ w: window.innerWidth, h: window.innerHeight });
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    window.addEventListener("orientationchange", updateSize);

    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      window.removeEventListener("resize", updateSize);
      window.removeEventListener("orientationchange", updateSize);
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
    };
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || size.w === 0 || size.h === 0) return;

    const isPortrait = size.w < 768;
    const pageW = isPortrait ? size.w : Math.floor(size.w / 2);
    const pageH = size.h;

    // Build pure imperative DOM nodes so React Strict Mode never collides with StPageFlip
    const flipRoot = document.createElement("div");
    flipRoot.style.width = "100%";
    flipRoot.style.height = "100%";

    PAGES.forEach((p, idx) => {
      const el = document.createElement("div");
      el.setAttribute("data-density", "soft");
      const isLeft = idx % 2 === 0;
      el.className = `old-paper-page ${
        isLeft ? "old-paper-left" : "old-paper-right"
      }`;
      el.style.width = `${pageW}px`;
      el.style.height = `${pageH}px`;
      el.style.boxSizing = "border-box";
      el.style.overflow = "hidden";
      el.style.userSelect = "none";

      el.innerHTML = `
        <div style="height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:${
          isPortrait ? "72px 28px 82px" : "80px 56px 86px"
        };">
          <div>
            <div style="font-family:ui-monospace,monospace;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#7a522c;">
              Test Folio · ${String(p.num).padStart(2, "0")} / 06
            </div>
            <h1 style="font-family:var(--font-cormorant),Georgia,serif;font-size:${
              isPortrait ? "42px" : "58px"
            };line-height:1.05;font-weight:600;margin:14px 0 4px;color:#23180f;">
              ${p.title}
            </h1>
            <p style="font-family:var(--font-cormorant),Georgia,serif;font-style:italic;font-size:20px;color:#6b4c2d;margin:0 0 28px;">
              ${p.subtitle}
            </p>
            <div style="width:48px;height:1px;background:rgba(91,65,37,0.35);margin-bottom:24px;"></div>
            <p style="font-size:${
              isPortrait ? "15px" : "17px"
            };line-height:1.75;color:#2e2217;max-width:44ch;">
              ${p.body}
            </p>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;border-top:1px solid rgba(91,65,37,0.22);padding-top:14px;font-family:ui-monospace,monospace;font-size:11px;color:#6f573d;">
            <span>${p.note}</span>
            <span style="font-size:16px;font-weight:700;color:#23180f;">${p.num}</span>
          </div>
        </div>
      `;
      flipRoot.appendChild(el);
    });

    host.innerHTML = "";
    host.appendChild(flipRoot);

    const pf = new PageFlip(flipRoot, {
      width: pageW,
      height: pageH,
      size: "fixed",
      showCover: false,
      usePortrait: isPortrait,
      drawShadow: true,
      maxShadowOpacity: 0.65,
      flippingTime: 1000,
      useMouseEvents: true,
      swipeDistance: 24,
      showPageCorners: true,
      disableFlipByClick: false,
      startPage: Math.min(pageIdx, PAGES.length - 1),
    });

    pf.loadFromHTML(flipRoot.querySelectorAll<HTMLElement>("[data-density]"));

    pf.on("flip", (e) => {
      setPageIdx(Number(e.data));
    });
    pf.on("changeState", (e) => {
      setStateLabel(String(e.data));
    });

    pfRef.current = pf;

    return () => {
      try {
        pf.destroy();
      } catch {
        // Ignore teardown
      }
      pfRef.current = null;
      host.innerHTML = "";
    };
    // Only recreate when viewport size changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.w, size.h]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") pfRef.current?.flipNext("bottom");
      if (e.key === "ArrowLeft") pfRef.current?.flipPrev("bottom");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200,
        width: "100vw",
        height: "100dvh",
        overflow: "hidden",
        backgroundColor: "#261910",
      }}
    >
      {/* Minimal top jump controls */}
      <div className="fixed inset-x-0 top-0 z-[220] flex items-center justify-between gap-2 px-3 pt-3">
        <div className="flex gap-1 overflow-x-auto">
          {PAGES.map((p, idx) => (
            <button
              key={p.num}
              type="button"
              onClick={() => pfRef.current?.flip(idx, "bottom")}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold shadow transition ${
                pageIdx === idx
                  ? "bg-[#6b2d38] text-[#faf5e9]"
                  : "bg-[#f3e8cb]/92 text-[#2b2118] hover:bg-[#faf3e2]"
              }`}
            >
              P{p.num}
            </button>
          ))}
        </div>
        <span className="shrink-0 rounded-full bg-[#2b1e14]/85 px-3 py-1 font-mono-note text-[10px] text-[#f3e8cb]">
          state: {stateLabel}
        </span>
      </div>

      {/* StPageFlip Mount Container */}
      <div ref={hostRef} style={{ width: "100%", height: "100%" }} />

      {/* Minimal bottom prev / next */}
      <div className="fixed bottom-4 left-1/2 z-[220] flex -translate-x-1/2 items-center gap-3">
        <button
          type="button"
          onClick={() => pfRef.current?.flipPrev("bottom")}
          className="rounded-full border border-[#5b4125]/35 bg-[#f3e8cb]/95 px-4 py-1.5 text-xs font-semibold text-[#2b2118] shadow-md hover:bg-[#faf3e2]"
        >
          ← Prev
        </button>
        <span className="whitespace-nowrap rounded-full bg-[#2b1e14]/85 px-3 py-1.5 font-mono-note text-[10px] text-[#f3e8cb]">
          {pageIdx + 1} / 6
        </span>
        <button
          type="button"
          onClick={() => pfRef.current?.flipNext("bottom")}
          className="rounded-full border border-[#5b4125]/35 bg-[#f3e8cb]/95 px-4 py-1.5 text-xs font-semibold text-[#2b2118] shadow-md hover:bg-[#faf3e2]"
        >
          Next →
        </button>
      </div>
    </div>
  );
}
