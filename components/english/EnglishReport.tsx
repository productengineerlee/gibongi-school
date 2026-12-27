import Link from "next/link";
import { Panel } from "@/components/tutor/TutorChrome";
import { ENGLISH_WORDS } from "@/content/english/words";
import { MASTERED, type WordState } from "@/lib/english/plan";
import { attended, pointsOf, weekStart, type EnglishDay } from "@/lib/english/rewards";
import { findReward } from "@/lib/ox/game";
import { WeekStamps } from "./EnglishRewards";

const SOFT = "break-keep text-sm leading-relaxed text-[var(--ink-soft)]";
const dayLabel = (day: number) => new Date(day * 86_400_000).toLocaleDateString("ko-KR", { timeZone: "UTC", month: "numeric", day: "numeric", weekday: "short" });
const usedLabel = (iso: string) => new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric" });

export type EnglishReportData = {
  nickname: string;
  today: number;
  /** 지난주 월요일부터의 하루 기록. missing: 표가 아직 없음, null: 불러오지 못함 */
  days: EnglishDay[] | "missing" | null;
  /** 단어 진도. null이면 불러오지 못함 */
  words: Record<string, WordState> | null;
  points: { balance: number; earned: number; english: number; spent: number };
  coupons: { reward: string; cost: number; used_at: string }[];
};

/** 부모 화면: 아이 한 명의 영어 출석, 단어, 점수 */
export function EnglishReport({ nickname, today, days, words, points, coupons }: EnglishReportData) {
  const start = weekStart(today);
  const list = Array.isArray(days) ? days : [];
  const week = list.filter((d) => d.day >= start);
  const last = list.filter((d) => d.day < start);
  const minutes = (ds: EnglishDay[]) => Math.floor(ds.reduce((n, d) => n + d.seconds, 0) / 60);
  const learned = words ? ENGLISH_WORDS.filter((w) => words[w.id]) : [];
  const hard = learned
    .filter((w) => words![w.id][0] < MASTERED && words![w.id][2] >= 2)
    .sort((a, b) => words![b.id][2] - words![a.id][2])
    .slice(0, 10);

  return (
    <Panel title={nickname}>
      <h3 className="font-bold text-[var(--ink)]">이번 주 출석</h3>
      {Array.isArray(days) ? (
        <>
          <WeekStamps start={start} today={today} days={week} minutes />
          <p className={SOFT}>
            이번 주 {week.filter(attended).length}일 출석, {minutes(week)}분 공부 · 지난주 {last.filter(attended).length}일 출석, {minutes(last)}분 공부
          </p>
          {list.length > 0 && (
            <details>
              <summary className="cursor-pointer text-sm font-semibold text-[var(--ink-soft)]">날짜별 점수 보기</summary>
              <ul className="mt-2 flex flex-col gap-1.5">
                {[...list].reverse().map((d) => {
                  const p = pointsOf(d);
                  return (
                    <li key={d.day} className={SOFT}>
                      <b className="text-[var(--ink)]">
                        {dayLabel(d.day)} · {p.total}점
                      </b>{" "}
                      {Math.floor(d.seconds / 60)}분 (학습 {p.learned}, 복습 {p.reviewed}, 말하기 {p.says}, 출석 {p.attended})
                    </li>
                  );
                })}
              </ul>
            </details>
          )}
        </>
      ) : (
        <p className={SOFT}>
          {days === "missing" ? (
            <>
              출석 표가 아직 없어요. Supabase SQL Editor에서 <code>supabase/tutor/15_english_days.sql</code>을 실행해 주세요.
            </>
          ) : (
            "출석 기록을 지금은 불러오지 못했어요. 잠시 뒤에 다시 열어 주세요."
          )}
        </p>
      )}

      <h3 className="font-bold text-[var(--ink)]">단어</h3>
      {words ? (
        <>
          <p className={SOFT}>
            배운 단어 <b className="text-[var(--ink)]">{learned.length}</b> / {ENGLISH_WORDS.length}개 · 복습까지 끝내 익힌 단어 <b className="text-[var(--prime)]">{learned.filter((w) => words[w.id][0] === MASTERED).length}</b>개
          </p>
          {hard.length > 0 ? (
            <div className="flex flex-col gap-2">
              <p className={SOFT}>두 번 이상 틀려서 집에서 같이 말해 보면 좋은 단어예요.</p>
              <ul className="flex flex-wrap gap-2">
                {hard.map((w) => (
                  <li key={w.id} className="rounded-full bg-[var(--surface-soft)] px-3 py-1.5 text-sm text-[var(--ink-soft)]">
                    <b lang="en" className="text-[var(--ink)]">
                      {w.id}
                    </b>{" "}
                    {w.ko} · {words[w.id][2]}번
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            learned.length > 0 && <p className={SOFT}>자주 틀리는 단어는 아직 없어요.</p>
          )}
        </>
      ) : (
        <p className={SOFT}>단어 기록을 지금은 불러오지 못했어요.</p>
      )}

      <h3 className="font-bold text-[var(--ink)]">점수와 쿠폰 · 지금 {points.balance}점</h3>
      <p className={SOFT}>
        모은 점수 {points.earned}점 (O,X 퀴즈 {points.earned - points.english}점 + 영어 {points.english}점) · 쓴 쿠폰 {points.spent}점
      </p>
      {coupons.length > 0 && (
        <ul className={SOFT}>
          {coupons.slice(0, 10).map((c, i) => (
            <li key={i}>
              {usedLabel(c.used_at)} · {findReward(c.reward)?.label ?? c.reward} (−{c.cost}점)
            </li>
          ))}
        </ul>
      )}
      <Link href="/ox/parent" className="w-fit text-sm font-semibold text-[var(--composite)] hover:underline">
        쿠폰 PIN 정하기 →
      </Link>
    </Panel>
  );
}
