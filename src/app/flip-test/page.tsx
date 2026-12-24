"use client";

import dynamic from "next/dynamic";

const FlipTestBook = dynamic(() => import("@/components/FlipTestBook"), {
  ssr: false,
});

export default function FlipTestPage() {
  return <FlipTestBook />;
}
