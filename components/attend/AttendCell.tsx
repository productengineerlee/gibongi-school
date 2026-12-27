"use client";

import { useState } from "react";
import { dateOf, poseOf, READY, STAMPED, type AttendMark } from "@/lib/attend/rules";
import { stampDay } from "@/lib/attend/store";
import { playCorrect } from "@/lib/sound";
import { AttendStamp } from "./AttendStamp";

export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;

/** 출석부 한 칸. 공부한 날은 누르면 자룡이가 찍힌다. 빠진 날은 X 없이 빈칸으로만 둔다. */
export function AttendCell({ day, today, mark }: { day: number; today: number; mark?: AttendMark }) {
  const [fresh, setFresh] = useState(false);
  const date = dateOf(day);
  const isToday = day === today;
  const box = `flex aspect-[3/4] w-full sm:aspect-square flex-col items-center gap-0.5 rounded-xl border-2 px-0.5 pb-0.5 pt-1 ${isToday ? "border-[var(--prime)]" : "border-[var(--border)]"}`;
  const number = `font-mono-num text-xs leading-none ${isToday ? "font-bold" : ""}`;

  if (mark === READY) {
    return (
      <button
        type="button"
        aria-label={`${date}일 도장 찍기`}
        onClick={() => {
          setFresh(true);
          stampDay(day);
          playCorrect();
        }}
        className={`${box} at-ready !border-dashed !border-[#E0483F] bg-[#FFF3C4] font-bold text-[#A82F28]`}
      >
        <span className={number}>{date}</span>
        <span className="flex flex-1 items-center text-[17px]">쾅!</span>
      </button>
    );
  }
  if (mark === STAMPED) {
    return (
      <span className={`${box} bg-[var(--surface)]`}>
        <span className="sr-only">{date}일 출석</span>
        <span aria-hidden="true" className={`${number} text-[var(--ink-soft)]`}>
          {date}
        </span>
        <span className="relative w-full flex-1">
          <AttendStamp pose={poseOf(day)} className={`absolute inset-0 size-full ${fresh ? "at-stamp" : ""}`} />
        </span>
      </span>
    );
  }
  const tone = isToday ? "text-[var(--prime)]" : day > today ? "text-[var(--ink-faint)]" : "text-[var(--ink-soft)]";
  return (
    <span className={`${box} bg-[var(--surface-soft)]`}>
      <span className={`${number} ${tone}`}>{date}</span>
    </span>
  );
}
