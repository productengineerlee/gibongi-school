"use client";

import Link from "next/link";
import { useEffect } from "react";
import { READY } from "@/lib/attend/rules";
import { useAttend, useToday } from "@/lib/attend/store";
import { syncNow, useActiveChild } from "@/lib/learn/sync";

/**
 * 공부를 끝낸 화면: 오늘 도장을 아직 안 찍었으면 출석부로 가는 버튼.
 * childId: 서버에서 끝나는 공부(AI 튜터, O,X 퀴즈)를 한 아이. 출석이 서버에 적히므로 먼저 받아 온다.
 */
export function AttendNudge({ childId }: { childId?: string }) {
  const days = useAttend();
  const today = useToday();
  const child = useActiveChild();
  useEffect(() => {
    if (childId) void syncNow();
  }, [childId]);
  // 지금 고른 아이와 다른 아이가 공부했으면 이 기기의 출석부로는 찍었는지 알 수 없다.
  const other = Boolean(childId && child && child.id !== childId);
  if (today === null || (!other && days[today] !== READY)) return null;
  return (
    <Link href="/attend" className="hj-pop w-full rounded-2xl border-2 border-dashed border-[#E0483F] bg-[#FFF3C4] px-5 py-3.5 text-center text-[17px] font-bold text-[#A82F28]">
      🐲 오늘의 자룡이 도장 찍으러 가기
      {other && <span className="block break-keep text-xs font-semibold">출석부에서 ‘아이 바꾸기’를 먼저 눌러 주세요</span>}
    </Link>
  );
}
