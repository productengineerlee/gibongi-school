"use client";

import Link from "next/link";
import { monthOf, READY, stampCount, STAMPED, sundayOf } from "@/lib/attend/rules";
import { useAttend, useToday } from "@/lib/attend/store";
import { useActiveChild } from "@/lib/learn/sync";
import { AttendCell, WEEKDAYS } from "./AttendCell";

/** 첫 화면: 이번 주 출석 도장 */
export function AttendWeek() {
  const days = useAttend();
  const today = useToday();
  const child = useActiveChild();
  const mark = today === null ? undefined : days[today];
  // 기기의 기록을 읽기 전에는 자리만 잡아 둔다 (도장 없는 출석부가 잠깐 보였다 바뀌지 않게)
  const wait = today === null ? "invisible" : "";
  return (
    <section aria-labelledby="attend-week" className="flex flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="attend-week" className={`font-display text-xl font-bold text-[var(--ink)] ${wait}`}>
          {child ? `${child.nickname}의 출석부` : "자룡이 출석부"}
        </h2>
        <Link href="/attend" className="text-sm font-semibold text-[var(--composite)] hover:underline">
          한 달 보기 →
        </Link>
      </div>
      <p className={`break-keep text-[15px] text-[var(--ink-soft)] ${wait}`}>
        {mark === STAMPED
          ? `오늘 도장을 찍었어요! 이번 달 ${stampCount(days, monthOf(today!))}번 찍었어요.`
          : mark === READY
            ? "오늘 공부를 했어요. 오늘 칸을 눌러 도장을 찍어요!"
            : "어느 과목이든 공부를 하나 끝내면 자룡이 도장을 찍을 수 있어요."}
      </p>
      <ul className="grid grid-cols-7 gap-1.5 sm:gap-3">
        {WEEKDAYS.map((name, i) => (
          <li key={name} className="flex flex-col items-center gap-1">
            <span className="text-xs font-semibold text-[var(--ink-soft)]">{name}</span>
            {today === null ? <span className="aspect-[3/4] w-full rounded-xl sm:aspect-square bg-[var(--surface-soft)]" /> : <AttendCell day={sundayOf(today) + i} today={today} mark={days[sundayOf(today) + i]} />}
          </li>
        ))}
      </ul>
    </section>
  );
}
