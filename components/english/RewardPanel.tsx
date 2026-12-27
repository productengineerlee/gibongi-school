"use client";

import Link from "next/link";
import { useRewards } from "@/lib/english/activity";
import { dayNumber } from "@/lib/english/plan";
import { ATTEND_SECONDS, attended, DAY_MAX, pointsOf, type EnglishDay } from "@/lib/english/rewards";
import { useActiveChild } from "@/lib/learn/sync";
import { nextReward, OX_REWARDS } from "@/lib/ox/game";
import { CARD } from "./EnglishParts";
import { PointList } from "./EnglishRewards";

const blank = (day: number): EnglishDay => ({ day, seconds: 0, says: 0, learned: false, reviewed: false });

/** 영어 홈: 오늘 점수, O,X 퀴즈와 합친 점수. 출석 도장은 출석부(/attend)에 모은다. */
export function RewardPanel() {
  const child = useActiveChild();
  const r = useRewards();
  const today = dayNumber();
  const now = r.days.find((d) => d.day === today) ?? blank(today);
  const goal = nextReward(r.balance);

  return (
    <section className={`flex flex-col gap-4 ${CARD}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl font-bold text-[var(--ink)]">오늘의 영어 점수</h2>
        <Link href="/attend" className="text-sm font-semibold text-[var(--composite)] hover:underline">
          출석부 보기 →
        </Link>
      </div>
      {!child || r.phase === "signed_out" || r.phase === "no_child" ? (
        <p className="break-keep text-[15px] leading-relaxed text-[var(--ink-soft)]">로그인하고 아이를 고르면 점수가 쌓여요. 점수는 O,X 퀴즈 점수와 합쳐서 쿠폰으로 바꿀 수 있어요.</p>
      ) : r.phase === "not_ready" ? (
        <p className="text-[15px] text-[var(--ink-soft)]">점수는 준비하고 있어요.</p>
      ) : (
        <>
          <p className="break-keep text-[15px] text-[var(--ink-soft)]">
            {attended(now)
              ? `오늘 출석했어요! ${Math.floor(now.seconds / 60)}분 공부했어요.`
              : `오늘 ${Math.floor(now.seconds / 60)}분 공부했어요. ${ATTEND_SECONDS / 60}분을 채우거나 오늘의 학습을 마치면 출석이에요.`}
          </p>
          <div className="flex flex-col gap-2 rounded-2xl bg-[var(--surface-soft)] p-4">
            <p className="font-bold text-[var(--ink)]">
              오늘 영어 점수 {pointsOf(now).total} / {DAY_MAX}점
            </p>
            <PointList day={now} />
          </div>
          {r.phase === "ready" ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="break-keep text-[15px] text-[var(--ink-soft)]">
                <b className="text-lg text-[var(--ink)]">지금 점수 {r.balance}점</b> (O,X 퀴즈와 합친 점수)
                <br />
                {goal ? `${goal.label}까지 ${goal.cost - r.balance}점 남았어요.` : "모든 보상을 받을 수 있어요!"}
              </p>
              <Link href={`/ox/${child.id}#rewards`} className="font-semibold text-[var(--composite)] underline underline-offset-2">
                {r.balance >= OX_REWARDS[0].cost ? "🎁 쿠폰 쓰러 가기" : "🎁 보상 보기"}
              </Link>
            </div>
          ) : (
            <p role="status" className="break-keep text-sm text-[var(--ink-soft)]">
              {r.phase === "loading" ? "점수를 불러오고 있어요…" : "지금은 점수를 불러오지 못했어요. 오늘 기록은 이 기기에 두었다가 연결되면 올려요."}
            </p>
          )}
        </>
      )}
    </section>
  );
}

/** 오늘의 학습을 마친 화면: 오늘 받은 점수 */
export function TodayPoints() {
  const child = useActiveChild();
  const r = useRewards();
  const now = r.days.find((d) => d.day === dayNumber());
  if (!child || !now || !["loading", "ready", "error"].includes(r.phase)) return null;
  return (
    <div className={`flex flex-col gap-3 ${CARD}`}>
      <p className="font-display text-xl font-bold text-[var(--ink)]">⭐ 오늘 {pointsOf(now).total}점</p>
      <PointList day={now} />
      {r.phase === "ready" && <p className="text-[15px] text-[var(--ink-soft)]">지금 점수는 모두 {r.balance}점이에요.</p>}
    </div>
  );
}
