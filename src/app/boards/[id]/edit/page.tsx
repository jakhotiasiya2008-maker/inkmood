"use client";

import React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useInkmood } from "@/components/InkmoodProvider";
import { MoodBoardEditor } from "@/components/MoodBoardEditor";

export default function EditBoardPage() {
  const params = useParams<{ id: string }>();
  const { boards, currentUser } = useInkmood();
  const board = boards.find((b) => b.id === params.id);

  if (!board) {
    return (
      <div className="py-20 text-center">
        <p className="font-serif-display text-2xl font-semibold">Board not found</p>
        <Link href="/" className="mt-4 inline-block text-sm text-[var(--accent)] hover:underline">
          Back to feed
        </Link>
      </div>
    );
  }

  if (currentUser && board.author_id !== currentUser.id) {
    return (
      <div className="py-20 text-center">
        <p className="font-serif-display text-2xl font-semibold">
          You can only edit your own boards
        </p>
        <Link href={`/boards/${board.id}`} className="mt-4 inline-block text-sm text-[var(--accent)] hover:underline">
          View board
        </Link>
      </div>
    );
  }

  return <MoodBoardEditor existingBoard={board} />;
}
