"use client";

import { useState } from "react";
import { monthCells, monthOf, READY, sameMonth, shiftMonth, stampCount } from "@/lib/attend/rules";
import { useAttend, useToday } from "@/lib/attend/store";
import { AttendCell, WEEKDAYS } from "./AttendCell";

const ARROW = "flex size-11 items-center justify-center rounded-xl border border-[var(--border)] text-xl font-bold text-[var(--ink-soft)] disabled:opacity-30";

/** 한 달 출석부 */
export function AttendBook() {
  const days = useAttend();
  const today = useToday();
  /** 이번 달에서 몇 달 앞뒤를 보는지 */
  const [shift, setShift] = useState(0);
  if (today === null) return <div className="h-[440px] rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)] sm:h-[740px]" />;

  const month = shiftMonth(monthOf(today), shift);
  const count = stampCount(days, month);
  const ready = monthCells(month).some((d) => d !== null && days[d] === READY);
  return (
    <section aria-label="한 달 출석부" className="flex flex-col gap-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)] sm:p-6">
      <div className="flex items-center justify-between">
        <button type="button" aria-label="지난달" onClick={() => setShift(shift - 1)} className={ARROW}>
          ‹
        </button>
        <h2 aria-live="polite" className="font-display text-2xl font-bold text-[var(--ink)]">
          {month.year}년 {month.month}월
        </h2>
        <button type="button" aria-label="다음 달" disabled={shift >= 0} onClick={() => setShift(shift + 1)} className={ARROW}>
          ›
        </button>
      </div>
      <p className="break-keep text-center text-[15px] text-[var(--ink-soft)]">
        {ready ? (
          "노란 칸을 누르면 자룡이가 찍혀요!"
        ) : count > 0 ? (
          <>
            도장을 <b className="text-[var(--ink)]">{count}번</b> 찍었어요!
          </>
        ) : sameMonth(month, monthOf(today)) ? (
          "공부를 하나 끝내면 첫 도장을 찍을 수 있어요."
        ) : (
          "이 달에는 도장이 없어요."
        )}
      </p>
      <div>
        <div aria-hidden="true" className="mb-1.5 grid grid-cols-7 gap-1.5 sm:gap-3 text-center text-xs font-semibold text-[var(--ink-soft)]">
          {WEEKDAYS.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>
        <ol className="grid grid-cols-7 gap-1.5 sm:gap-3">
          {monthCells(month).map((d, i) =>
            d === null ? (
              <li key={`b${i}`} aria-hidden="true" />
            ) : (
              <li key={d}>
                <AttendCell day={d} today={today} mark={days[d]} />
              </li>
            ),
          )}
        </ol>
      </div>
    </section>
  );
}
