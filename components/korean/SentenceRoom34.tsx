"use client";

import Link from "next/link";
import { useState } from "react";
import { AttendNudge } from "@/components/attend/AttendNudge";
import { CARD, MAIN_BUTTON, SUB_BUTTON } from "@/components/english/EnglishParts";
import type { SentenceLesson34 } from "@/content/korean/sentences34";
import { markAttend } from "@/lib/attend/store";
import { SentenceView34 } from "./SentenceView34";

/** 3·4학년 홈에서 고른 문장 공부 한 차시 */
export function SentenceRoom34({ lesson }: { lesson: SentenceLesson34 }) {
  const [score, setScore] = useState<number | null>(null);
  if (score === null) {
    return (
      <SentenceView34
        lesson={lesson}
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
        <span className="text-6xl" aria-hidden="true">{lesson.emoji}</span>
        <p className="font-display break-keep text-2xl font-bold text-[var(--ink)]">{lesson.title} · 다 했어요!</p>
        <p className="text-[var(--ink-soft)]">
          {lesson.items.length}문제 중 {score}문제를 한 번에 맞혔어요
        </p>
      </div>
      <AttendNudge />
      <button type="button" onClick={() => setScore(null)} className={SUB_BUTTON}>🔄 한 번 더 하기</button>
      <Link href="/korean" className={`text-center ${MAIN_BUTTON}`}>국어 홈으로</Link>
    </div>
  );
}
