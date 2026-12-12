"use client";

import Link from "next/link";
import { useState } from "react";
import { DAY_COUNT, hanjaForDay, label, todayIndex } from "@/lib/hanja/data";
import { callName } from "@/lib/hanja/speech";
import { parseRecords, useChildName, useMounted, useRecordsRaw } from "@/lib/hanja/store";
import { TutorBubble, useTutor } from "./Tutor";

export function HanjaHome({ dayParam }: { dayParam: number | null }) {
  const mounted = useMounted();
  const [name, setName] = useChildName();
  if (!mounted) return <div className="h-60" />;
  if (!name) return <NameForm onSave={setName} />;
  return <Home name={name} day={dayParam ?? todayIndex()} isToday={dayParam === null} onRename={() => setName("")} />;
}

function NameForm({ onSave }: { onSave: (n: string) => void }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const { message, mood, say } = useTutor("안녕! 나는 한자 수호룡 자룡이야. 네 이름은 뭐야?");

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

function Home({ name, day, isToday, onRename }: { name: string; day: number; isToday: boolean; onRename: () => void }) {
  const set = hanjaForDay(day);
  const greeting = `${callName(name)}, ${isToday ? "오늘의" : "이"} 한자 공부할까?`;
  const { message, mood, say } = useTutor(greeting);
  const records = parseRecords(useRecordsRaw());
  const q = isToday ? "" : `?day=${day}`;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <TutorBubble message={message} mood={mood} gems={Math.min(4, records.filter((r) => r.total >= 80).length)} onTap={() => say(greeting)} size={130} />
        <p className="pl-2 text-xs text-[var(--ink-faint)]">자룡이를 누르면 말해요 · 퀴즈에서 80점을 넘을 때마다 고리의 보석이 하나씩 빛나요</p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-bold text-[var(--ink)]">{isToday ? "오늘의 한자" : `${day + 1}일째 한자`}</h2>
        <div className="grid grid-cols-3 gap-3">
          {set.map((h) => (
            <div key={h.char} className="flex flex-col items-center gap-1 rounded-2xl border-2 border-[#E9C46A] bg-[#FFFDF6] py-5">
              <span className="font-display text-[56px] leading-none text-[#1C2A3A]">{h.char}</span>
              <span className="text-[15px] font-medium text-[#5B4A1A]">{label(h)}</span>
            </div>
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
        <h2 className="text-sm font-bold text-[var(--ink-soft)]">다른 날 한자</h2>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: DAY_COUNT }, (_, d) => (
            <Link
              key={d}
              href={d === todayIndex() ? "/hanja" : `/hanja?day=${d}`}
              className={`rounded-full border px-3 py-1.5 text-sm ${d === day ? "border-[#E2B53A] bg-[#FFF5D6] text-[#5B4A1A]" : "border-[var(--border)] text-[var(--ink-soft)]"}`}
            >
              {hanjaForDay(d).map((h) => h.char).join(" ")}
            </Link>
          ))}
        </div>
      </section>

      {records.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-bold text-[var(--ink-soft)]">최근 퀴즈 기록</h2>
          <ul className="flex flex-col gap-1.5">
            {records.slice(0, 5).map((r, i) => (
              <li key={i} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm">
                <div className="flex flex-col">
                  <span className="text-[var(--ink)]">
                    {hanjaForDay(r.day).map((h) => h.char).join(" ")} <span className="text-xs text-[var(--ink-faint)]">{r.date}</span>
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
