"use client";

import Link from "next/link";
import { useState } from "react";
import { AttendNudge } from "@/components/attend/AttendNudge";
import { CARD, MAIN_BUTTON, SUB_BUTTON } from "@/components/english/EnglishParts";
import type { Reading } from "@/content/korean/readings";
import { markAttend } from "@/lib/attend/store";
import { ReadingView } from "./ReadingView";

/** 이야기책에서 고른 글 한 편 읽기 */
export function ReadingRoom({ reading }: { reading: Reading }) {
  const [score, setScore] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  if (score === null) {
    return (
      <ReadingView
        key={round}
        reading={reading}
        onDone={(n) => {
          markAttend();
          setScore(n);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <div className={`flex flex-col items-center gap-3 text-center ${CARD}`}>
        <span className="text-6xl" aria-hidden="true">{reading.emoji}</span>
        <p className="font-display break-keep text-2xl font-bold text-[var(--ink)]">{reading.title} · 다 읽었어요!</p>
        <p className="text-[var(--ink-soft)]">
          {reading.questions.length}문제 중 {score}문제를 한 번에 맞혔어요
        </p>
      </div>
      <AttendNudge />
      <button
        type="button"
        onClick={() => {
          setScore(null);
          setRound(round + 1);
        }}
        className={SUB_BUTTON}
      >
        🔄 한 번 더 읽기
      </button>
      <Link href="/korean" className={`text-center ${MAIN_BUTTON}`}>국어 홈으로</Link>
    </div>
  );
}
