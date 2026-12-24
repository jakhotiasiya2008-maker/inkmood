"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MoodBoardEditor } from "@/components/MoodBoardEditor";

function CreateInner() {
  const searchParams = useSearchParams();
  const bookKey = searchParams.get("book");
  return <MoodBoardEditor initialBookKey={bookKey} />;
}

export default function CreateBoardPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-[var(--ink-muted)]">Loading studio...</div>}>
      <CreateInner />
    </Suspense>
  );
}
