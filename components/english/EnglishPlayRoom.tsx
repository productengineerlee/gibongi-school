"use client";

import Link from "next/link";
import { useState } from "react";
import { useGamePlays } from "@/lib/english/game-store";
import { canPlay, GAMES, ROOM_PLAYS, roomLeft, starsOf, type GameInfo } from "@/lib/english/games";
import { dayNumber, planDay } from "@/lib/english/plan";
import { useEnglish } from "@/lib/english/progress";
import { EnglishGame } from "./EnglishGames";
import { CARD, MAIN_BUTTON } from "./EnglishParts";

/** 놀이방: 오늘의 학습을 마치면 열리고, 하루에 정해진 판 수만 한다. */
export function EnglishPlayRoom() {
  const s = useEnglish();
  const plays = useGamePlays();
  const [game, setGame] = useState<GameInfo | null>(null);
  const day = dayNumber();
  const left = roomLeft(plays, day);

  if (game) return <EnglishGame game={game} onExit={() => setGame(null)} />;
  if (!planDay(s, day).done) {
    return (
      <div className={`flex flex-col items-center gap-4 text-center ${CARD}`}>
        <span className="text-6xl" aria-hidden="true">🔒</span>
        <p className="break-keep text-lg font-bold text-[var(--ink)]">오늘의 학습을 마치면 놀이방이 열려요.</p>
        <Link href="/english/today" className={MAIN_BUTTON}>오늘의 학습 하러 가기</Link>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <div className={`flex flex-wrap items-center justify-between gap-2 ${CARD}`}>
        <p className="text-lg font-bold text-[var(--ink)]">⭐ 모은 별 {starsOf(plays)}개</p>
        <p className="text-[var(--ink-soft)]">{left ? `오늘 ${left}판 더 할 수 있어요 (하루 ${ROOM_PLAYS}판)` : "오늘 게임은 다 했어요. 내일 또 만나요!"}</p>
      </div>
      {GAMES.map((g) => {
        const open = canPlay(s, g.id);
        return (
          <button key={g.id} type="button" disabled={!open || !left} onClick={() => setGame(g)} className={`flex items-center gap-4 text-left enabled:hover:border-[var(--prime)] disabled:opacity-50 ${CARD}`}>
            <span className="text-5xl" aria-hidden="true">{open ? g.emoji : "🔒"}</span>
            <span className="flex flex-col gap-1 break-keep">
              <span className="font-display text-xl font-bold text-[var(--ink)]">{g.title}</span>
              <span className="text-[var(--ink-soft)]">{open ? g.how : g.locked}</span>
            </span>
          </button>
        );
      })}
      <p className="break-keep text-sm text-[var(--ink-soft)]">별은 이 기기에만 저장돼요. 쿠폰 점수와는 달라요.</p>
    </div>
  );
}
