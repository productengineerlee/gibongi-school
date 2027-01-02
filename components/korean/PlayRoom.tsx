"use client";

import Link from "next/link";
import { useState } from "react";
import { AttendNudge } from "@/components/attend/AttendNudge";
import { CARD, MAIN_BUTTON, SUB_BUTTON } from "@/components/english/EnglishParts";
import { PLAY_ITEMS, PLAY_KINDS, type PlayItem, type PlayKind } from "@/content/korean/play";
import { markAttend } from "@/lib/attend/store";
import { shuffle } from "@/lib/review";
import { PlayView } from "./PlayView";

/** 한 판에 나오는 문제 수 */
const ROUND = 5;

/** 국어 홈에서 고른 말놀이 한 판 */
export function PlayRoom({ kind }: { kind: PlayKind }) {
  const [items, setItems] = useState<PlayItem[] | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const about = PLAY_KINDS.find((k) => k.kind === kind)!;
  const begin = () => {
    setScore(null);
    setItems(shuffle(PLAY_ITEMS.filter((p) => p.kind === kind)).slice(0, ROUND));
  };

  if (items && score === null) {
    return (
      <PlayView
        items={items}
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
        <span className="text-6xl" aria-hidden="true">{about.emoji}</span>
        <p className="font-display break-keep text-2xl font-bold text-[var(--ink)]">{score === null ? about.title : `${about.title} 끝!`}</p>
        <p className="break-keep text-[var(--ink-soft)]">{score === null ? about.ask : `${ROUND}문제 중 ${score}문제를 한 번에 맞혔어요`}</p>
        <button type="button" onClick={begin} className={`w-full ${score === null ? MAIN_BUTTON : SUB_BUTTON}`}>
          {score === null ? "시작하기" : "🔄 한 판 더 하기"}
        </button>
      </div>
      {score !== null && <AttendNudge />}
      <Link href="/korean" className={`text-center ${score === null ? SUB_BUTTON : MAIN_BUTTON}`}>국어 홈으로</Link>
    </div>
  );
}
