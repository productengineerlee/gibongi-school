"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { hanjaForDay, label } from "@/lib/hanja/data";
import { fetchRecentDaily, setQuery, useHanjaSet, type DailyRow, type HanjaSet } from "@/lib/hanja/sets";
import { callName } from "@/lib/hanja/speech";
import { dateKey, parseRecords, useChildName, useMounted, useRecordsRaw } from "@/lib/hanja/store";
import { Loading, TutorBubble, useTutor } from "./Tutor";

export function HanjaHome({ dayParam, dateParam }: { dayParam: number | null; dateParam: string | null }) {
  const mounted = useMounted();
  const [name, setName] = useChildName();
  if (!mounted) return <div className="h-60" />;
  if (!name) return <NameForm onSave={setName} />;
  return <HomeLoader name={name} dayParam={dayParam} dateParam={dateParam} onRename={() => setName("")} />;
}

function HomeLoader({ name, dayParam, dateParam, onRename }: { name: string; dayParam: number | null; dateParam: string | null; onRename: () => void }) {
  const s = useHanjaSet(dayParam, dateParam);
  if (!s) return <Loading />;
  return <Home key={`${s.ref.kind}:${s.set.map((h) => h.char).join("")}`} name={name} source={s} onRename={onRename} />;
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 예: 12월 12일 토요일 */
function todayLabel(d = new Date()) {
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEKDAYS[d.getDay()]}요일`;
}

function setTitle(s: HanjaSet) {
  if (s.isToday) return "오늘의 한자";
  if (s.ref.kind === "day") return `${s.ref.day + 1}일째 한자`;
  const [, m, d] = s.ref.date.split("-").map(Number);
  return `${m}월 ${d}일 한자`;
}

/** 오늘 다음으로 관리자가 고른 가장 가까운 날의 묶음 */
function useNextDaily() {
  const [next, setNext] = useState<DailyRow | null>(null);
  useEffect(() => {
    let alive = true;
    fetchRecentDaily(1, { upcoming: true }).then((r) => alive && setNext(r[0] ?? null));
    return () => {
      alive = false;
    };
  }, []);
  return next;
}

/** 예: 12월 13일 (일) */
function shortDate(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return `${m}월 ${d}일 (${WEEKDAYS[new Date(y, m - 1, d).getDay()]})`;
}

function tomorrowKey() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return dateKey(d);
}

function NameForm({ onSave }: { onSave: (n: string) => void }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const { message, mood, say } = useTutor("안녕! 나는 한자 수호룡 자룡이야. 네 이름은 뭐야?", { auto: true });

  return (
    <div className="flex flex-col gap-6">
      <TutorBubble message={message} mood={mood} onTap={() => say(message)} />
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const n = value.trim();
          if (!n) {
            setError("이름을 적어 주세요.");
            return;
          }
          onSave(n);
        }}
      >
        <label htmlFor="child-name" className="text-sm text-[var(--ink-soft)]">
          자룡이가 부를 이름 (이 기기에만 저장돼요)
        </label>
        <div className="flex gap-2">
          <input
            id="child-name"
            value={value}
            maxLength={10}
            onChange={(e) => {
              setValue(e.target.value);
              setError("");
            }}
            className="min-w-0 flex-1 rounded-xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-lg text-[var(--ink)] outline-none focus:border-[#E2B53A]"
            placeholder="예: 로하"
          />
          <button type="submit" className="rounded-xl bg-[#E2B53A] px-5 py-3 text-lg font-bold text-[#3D2E05]">
            좋아!
          </button>
        </div>
        {error && <p className="text-sm text-[var(--redpen)]">{error}</p>}
      </form>
    </div>
  );
}

function Home({ name, source, onRename }: { name: string; source: HanjaSet; onRename: () => void }) {
  const { set, isToday } = source;
  const next = useNextDaily();
  const tomorrow = tomorrowKey();
  const greeting = `${callName(name)}, ${isToday ? "오늘의" : "이"} 한자 공부할까?`;
  const { message, mood, say } = useTutor(greeting, { auto: true });
  const records = parseRecords(useRecordsRaw());
  const q = setQuery(source);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <TutorBubble message={message} mood={mood} gems={Math.min(4, records.filter((r) => r.total >= 80).length)} onTap={() => say(greeting)} size={130} />
        <p className="pl-2 text-xs text-[var(--ink-faint)]">자룡이를 누르면 말해요 · 퀴즈에서 80점을 넘을 때마다 고리의 보석이 하나씩 빛나요</p>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            {setTitle(source)}
            {isToday && <span className="ml-2 text-base font-medium text-[var(--ink-soft)]">{todayLabel()}</span>}
          </h2>
          <span className="text-xs text-[var(--ink-faint)]">한자를 누르면 그 한자부터 배워요</span>
        </div>
        <div className={`grid gap-3 ${set.length > 3 ? "grid-cols-3 sm:grid-cols-5" : "grid-cols-3"}`}>
          {set.map((h, i) => (
            <Link
              key={h.char}
              href={`/hanja/learn${q}${q ? "&" : "?"}i=${i}`}
              aria-label={`${label(h)} 배우기`}
              className="flex flex-col items-center gap-1 rounded-2xl border-2 border-[#E9C46A] bg-[#FFFDF6] py-5 transition-transform hover:-translate-y-0.5 active:scale-95"
            >
              <span className="font-display text-[56px] leading-none text-[#1C2A3A]">{h.char}</span>
              <span className="text-[15px] font-medium text-[#5B4A1A]">{label(h)}</span>
            </Link>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Link href={`/hanja/learn${q}`} className="rounded-2xl bg-[#2F8F64] py-4 text-center text-lg font-bold text-white">
            배우고 따라 쓰기
          </Link>
          <Link href={`/hanja/quiz${q}`} className="rounded-2xl bg-[#E2B53A] py-4 text-center text-lg font-bold text-[#3D2E05]">
            퀴즈 풀기
          </Link>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-bold text-[var(--ink-soft)]">{next && next.date === tomorrow ? "내일의 한자" : "다음 한자"}</h2>
          <Link href="/hanja/days" className="text-sm font-bold text-[#2F8F64]">
            날짜별로 모아 보기 ›
          </Link>
        </div>
        {next ? (
          <Link
            href={`/hanja?date=${next.date}`}
            className="flex items-center gap-3 rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3"
          >
            <span className="shrink-0 text-sm font-bold text-[var(--ink-soft)]">{shortDate(next.date)}</span>
            <span className="font-display flex min-w-0 flex-1 flex-wrap gap-x-2 text-2xl leading-tight text-[var(--ink)]">
              {next.chars.map((h) => (
                <span key={h.char} title={label(h)}>
                  {h.char}
                </span>
              ))}
            </span>
            <span className="shrink-0 text-lg text-[var(--ink-faint)]">›</span>
          </Link>
        ) : (
          <p className="text-sm text-[var(--ink-faint)]">아직 정해진 다음 한자가 없어요.</p>
        )}
      </section>

      {records.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-bold text-[var(--ink-soft)]">최근 퀴즈 기록</h2>
          <ul className="flex flex-col gap-1.5">
            {records.slice(0, 5).map((r, i) => (
              <li key={i} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm">
                <div className="flex flex-col">
                  <span className="text-[var(--ink)]">
                    {(r.chars ? [...r.chars] : hanjaForDay(r.day).map((h) => h.char)).join(" ")} <span className="text-xs text-[var(--ink-faint)]">{r.date}</span>
                  </span>
                  <span className="text-xs text-[var(--ink-faint)]">
                    획순 {r.strokeScore}점 · 퀴즈 {r.quizScore}점
                  </span>
                </div>
                <span className="font-mono-num shrink-0 text-xl font-bold text-[var(--ink)]">{r.total}점</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <button type="button" onClick={onRename} className="self-start text-xs text-[var(--ink-faint)] underline">
        이름 바꾸기
      </button>
    </div>
  );
}
