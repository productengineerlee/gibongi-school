"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DAY_COUNT, hanjaForDay, label, type Hanja } from "@/lib/hanja/data";
import { fetchRecentDaily, type DailyRow } from "@/lib/hanja/sets";
import { dateKey, parseRecords, useMounted, useRecordsRaw, type QuizRecord } from "@/lib/hanja/store";
import { Loading } from "./Tutor";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

function dateLabel(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return `${m}월 ${d}일 (${WEEKDAYS[new Date(y, m - 1, d).getDay()]})`;
}

type Row = {
  key: string;
  title: string;
  href: string;
  set: Hanja[];
  isToday: boolean;
  records: QuizRecord[];
};

const charsOf = (set: Hanja[]) => set.map((h) => h.char).join("");

/** 날짜별(관리자가 고른 날)·기본 한자 묶음을 한눈에 보고, 퀴즈 기록을 함께 보여 준다. */
export function HanjaDays() {
  const mounted = useMounted();
  const records = parseRecords(useRecordsRaw());
  const [daily, setDaily] = useState<DailyRow[] | null>(null);
  const [upcoming, setUpcoming] = useState<DailyRow[]>([]);

  useEffect(() => {
    let alive = true;
    fetchRecentDaily(90).then((rows) => alive && setDaily(rows));
    fetchRecentDaily(7, { upcoming: true }).then((rows) => alive && setUpcoming(rows));
    return () => {
      alive = false;
    };
  }, []);

  if (!mounted || daily === null) return <Loading />;

  const today = dateKey();
  const dated: Row[] = daily.map((d) => ({
    key: d.date,
    title: dateLabel(d.date),
    href: d.date === today ? "/hanja" : `/hanja?date=${d.date}`,
    set: d.chars,
    isToday: d.date === today,
    records: records.filter((r) => r.chars === charsOf(d.chars)),
  }));
  const builtIn: Row[] = Array.from({ length: DAY_COUNT }, (_, d) => {
    const set = hanjaForDay(d);
    return {
      key: `day-${d}`,
      title: `기본 ${d + 1}`,
      href: `/hanja?day=${d}`,
      set,
      isToday: false,
      records: records.filter((r) => (r.chars ? r.chars === charsOf(set) : r.day === d)),
    };
  });

  const studied = [...dated, ...builtIn].filter((r) => r.records.length > 0);
  const learnedChars = new Set(studied.flatMap((r) => r.set.map((h) => h.char)));
  const bests = studied.map((r) => Math.max(...r.records.map((x) => x.total)));
  const avgBest = bests.length ? Math.round(bests.reduce((a, b) => a + b, 0) / bests.length) : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">날짜별 한자</h1>
        <Link href="/hanja" className="rounded-full border border-[var(--border)] px-3 py-1 text-sm text-[var(--ink-soft)]">
          ‹ 오늘의 한자
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat label="퀴즈 푼 묶음" value={`${studied.length}개`} />
        <Stat label="만난 한자" value={`${learnedChars.size}자`} />
        <Stat label="최고 점수 평균" value={avgBest === null ? "-" : `${avgBest}점`} />
      </div>

      {upcoming.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-bold text-[var(--ink-soft)]">곧 만날 한자</h2>
          <ul className="flex flex-col gap-2">
            {upcoming.map((d) => (
              <UpcomingRow key={d.date} date={d.date} count={d.chars.length} />
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-bold text-[var(--ink-soft)]">날짜별</h2>
        {dated.length === 0 ? (
          <p className="text-sm text-[var(--ink-faint)]">아직 날짜별로 고른 한자가 없어요.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {dated.map((r) => (
              <DayRow key={r.key} row={r} />
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-bold text-[var(--ink-soft)]">기본 한자</h2>
        <ul className="flex flex-col gap-2">
          {builtIn.map((r) => (
            <DayRow key={r.key} row={r} />
          ))}
        </ul>
      </section>
    </div>
  );
}

/** 아직 오지 않은 날: 한자는 가리고 날짜와 글자 수만 흐리게 보여 준다. */
function UpcomingRow({ date, count }: { date: string; count: number }) {
  return (
    <li
      aria-label={`${dateLabel(date)}에 한자 ${count}자를 만나요`}
      className="flex flex-col gap-2 rounded-2xl border-2 border-dashed border-[var(--border)] px-4 py-3 opacity-60 sm:flex-row sm:items-center"
    >
      <div className="flex shrink-0 items-center gap-2 sm:w-36">
        <span className="text-sm font-bold text-[var(--ink-soft)]">{dateLabel(date)}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-wrap gap-1.5" aria-hidden>
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] text-sm text-[var(--ink-faint)]">
            ?
          </span>
        ))}
      </div>
      <span className="shrink-0 self-start rounded-full bg-[var(--border)] px-2.5 py-1 text-xs font-bold text-[var(--ink-soft)] sm:self-center">
        🔒 곧 만나요
      </span>
    </li>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col items-center gap-0.5 rounded-2xl border-2 border-[#E9C46A] bg-[#FFFDF6] py-3">
      <span className="font-mono-num text-2xl font-bold text-[#1C2A3A]">{value}</span>
      <span className="text-xs text-[#5B4A1A]">{label}</span>
    </div>
  );
}

function DayRow({ row }: { row: Row }) {
  const best = row.records.length ? Math.max(...row.records.map((r) => r.total)) : null;
  return (
    <li>
      <Link
        href={row.href}
        className={`flex flex-col gap-2 rounded-2xl border-2 px-4 py-3 sm:flex-row sm:items-center ${row.isToday ? "border-[#E2B53A] bg-[#E2B53A]/10" : "border-[var(--border)] bg-[var(--surface)]"}`}
      >
        <div className="flex shrink-0 items-center gap-2 sm:w-36">
          <span className="text-sm font-bold text-[var(--ink)]">{row.title}</span>
          {row.isToday && <span className="rounded-full bg-[#E2B53A] px-2 py-0.5 text-[11px] font-bold text-[#3D2E05]">오늘</span>}
        </div>
        <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
          {row.set.map((h) => (
            <span key={h.char} title={label(h)} className="font-display text-2xl leading-none text-[var(--ink)]">
              {h.char}
            </span>
          ))}
        </div>
        <span
          className={`shrink-0 self-start rounded-full px-2.5 py-1 text-xs font-bold sm:self-center ${
            best === null ? "bg-[var(--border)] text-[var(--ink-soft)]" : best >= 80 ? "bg-[#E3F4EA] text-[#1F6B48]" : "bg-[#FFF5D6] text-[#5B4A1A]"
          }`}
        >
          {best === null ? "아직 안 풀었어요" : `최고 ${best}점 · ${row.records.length}번`}
        </span>
      </Link>
    </li>
  );
}
