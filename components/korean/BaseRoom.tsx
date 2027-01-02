"use client";

import Link from "next/link";
import { useState } from "react";
import { AttendNudge } from "@/components/attend/AttendNudge";
import { CARD, MAIN_BUTTON, SUB_BUTTON } from "@/components/english/EnglishParts";
import type { BaseLesson } from "@/content/korean/base";
import { markAttend } from "@/lib/attend/store";
import { baseTotal } from "@/lib/korean/plan";
import { BaseLessonView } from "./BaseLessonView";

/** 국어 홈에서 고른 한글 기초 한 차시 */
export function BaseRoom({ lesson }: { lesson: BaseLesson }) {
  const [score, setScore] = useState<number | null>(null);
  if (score === null) {
    return (
      <BaseLessonView
        lesson={lesson}
        onDone={(n) => {
          markAttend();
          setScore(n);
        }}
      />
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <div className={`flex flex-col items-center gap-3 text-center ${CARD}`}>
        <span className="text-6xl" aria-hidden="true">🔤</span>
        <p className="font-display break-keep text-2xl font-bold text-[var(--ink)]">한글 기초 {lesson.no} 끝!</p>
        <p className="text-[var(--ink-soft)]">
          {baseTotal(lesson)}문제 중 {score}문제를 한 번에 맞혔어요
        </p>
      </div>
      <AttendNudge />
      <button type="button" onClick={() => setScore(null)} className={SUB_BUTTON}>🔄 한 번 더 하기</button>
      <Link href="/korean" className={`text-center ${MAIN_BUTTON}`}>국어 홈으로</Link>
    </div>
  );
}
