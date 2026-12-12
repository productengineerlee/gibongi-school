"use client";

import Link from "next/link";
import { useState } from "react";
import { label } from "@/lib/hanja/data";
import { GRADE8, RULES } from "@/lib/hanja/grade8";
import { nextChars, rulesDone, unitOf, usePath, type LearningPath } from "@/lib/hanja/path";
import { studyQuery } from "@/lib/hanja/sets";
import { callName } from "@/lib/hanja/speech";
import { DAILY_OPTIONS, parseRecords, useChildName, useDaily, useMounted, useProgress, useRecordsRaw, type Progress } from "@/lib/hanja/store";
import { GradeProgress, UnitBadge } from "./Badges";
import { Loading, TutorBubble, useTutor } from "./Tutor";

export function HanjaHome() {
  const mounted = useMounted();
  const [name, setName] = useChildName();
  if (!mounted) return <div className="h-60" />;
  if (!name) return <NameForm onSave={setName} />;
  return <HomeLoader name={name} onRename={() => setName("")} />;
}

function HomeLoader({ name, onRename }: { name: string; onRename: () => void }) {
  const { path, ready } = usePath();
  const progress = useProgress();
  if (!ready) return <Loading />;
  return <Home name={name} path={path} progress={progress} onRename={onRename} />;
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

function Home({ name, path, progress, onRename }: { name: string; path: LearningPath; progress: Progress; onRename: () => void }) {
  const [daily, setDaily] = useDaily();
  const ready = rulesDone(progress);
  const today = nextChars(path, progress, daily);
  const set = today.map(path.lookup).filter((h) => !!h);
  const chars = set.map((h) => h.char).join("");
  const q = studyQuery(chars);
  const units = [...new Map(today.map((c) => unitOf(path, c)).filter((u) => !!u).map((u) => [u.id, u])).values()];
  const greeting = !ready
    ? `${callName(name)}, 한자를 배우기 전에 먼저 필순 7원칙을 익혀 보자!`
    : set.length
      ? `${callName(name)}, 오늘은 ${units.map((u) => u.title).join(", ")} 한자를 배워 볼까?`
      : `${callName(name)}, 학습 지도의 한자를 모두 배웠어! 정말 대단해!`;
  const { message, mood, say } = useTutor(greeting, { auto: true });
  const records = parseRecords(useRecordsRaw()).filter((r) => r.chars);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <TutorBubble message={message} mood={mood} gems={Math.min(4, records.filter((r) => r.total >= 80).length)} onTap={() => say(greeting)} size={130} />
        <p className="pl-2 text-xs text-[var(--ink-faint)]">자룡이를 누르면 말해요 · 퀴즈에서 80점을 넘을 때마다 고리의 보석이 하나씩 빛나요</p>
      </div>

      {!ready && (
        <Link href="/hanja/rules" className="flex flex-col gap-3 rounded-3xl border-4 border-[#2BA3AE] bg-[#7FD8E0]/15 p-5">
          <span className="flex items-center justify-between gap-2">
            <span className="font-display text-xl font-bold text-[var(--ink)]">✍️ 먼저, 필순 7원칙</span>
            <span className="font-mono-num text-sm font-bold text-[#1E7A83]">
              {progress.rules.length} / {RULES.length}
            </span>
          </span>
          <span className="text-[15px] leading-relaxed text-[var(--ink-soft)]">한자를 바르게 쓰는 일곱 가지 약속이에요. 원칙마다 예시 한자를 따라 써요. 다 익히면 오늘의 한자가 열려요.</span>
          <span className="rounded-2xl bg-[#2BA3AE] py-3.5 text-center text-lg font-bold text-white">필순 익히러 가기</span>
        </Link>
      )}

      <section className={`flex flex-col gap-3 ${ready ? "" : "opacity-45"}`}>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <h2 className="font-display flex items-center gap-2 text-xl font-bold text-[var(--ink)]">
            {ready ? "오늘 배울 한자" : "🔒 오늘 배울 한자"}
          </h2>
          <span className="flex items-center gap-1 text-xs text-[var(--ink-soft)]" role="group" aria-label="하루 학습량">
            하루
            {DAILY_OPTIONS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setDaily(n)}
                aria-pressed={daily === n}
                className={`rounded-md border px-2 py-0.5 ${daily === n ? "border-[#E2B53A] bg-[#FFF5D6] font-bold text-[#5B4A1A]" : "border-[var(--border)] text-[var(--ink-faint)]"}`}
              >
                {n}자
              </button>
            ))}
          </span>
        </div>
        {units.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--ink-soft)]">
            {units.map((u) => (
              <span key={u.id} className="flex items-center gap-1.5">
                {u.emoji} <b className="text-[var(--ink)]">{u.title}</b> <UnitBadge kind={u.kind} />
              </span>
            ))}
          </div>
        )}
        {set.length === 0 ? (
          <p className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-center text-[var(--ink-soft)]">
            모두 배웠어요! <Link href="/hanja/map" className="font-bold text-[#2F8F64] underline">학습 지도</Link>에서 다시 복습할 수 있어요.
          </p>
        ) : (
          <>
            <div className={`grid gap-3 ${set.length > 3 ? "grid-cols-3 sm:grid-cols-5" : "grid-cols-3"}`}>
              {set.map((h, i) => {
                const card = (
                  <>
                    <span className="font-display text-[56px] leading-none text-[#1C2A3A]">{h.char}</span>
                    <span className="text-[15px] font-medium text-[#5B4A1A]">{label(h)}</span>
                    <span className="text-[10px] text-[#9A8A5A]">{GRADE8.has(h.char) ? "8급" : "아빠 추천"}</span>
                  </>
                );
                const cls = "flex flex-col items-center gap-1 rounded-2xl border-2 border-[#E9C46A] bg-[#FFFDF6] py-4";
                return ready ? (
                  <Link key={h.char} href={`/hanja/learn${q}&i=${i}`} aria-label={`${label(h)} 배우기`} className={`${cls} transition-transform hover:-translate-y-0.5 active:scale-95`}>
                    {card}
                  </Link>
                ) : (
                  <div key={h.char} className={cls}>
                    {card}
                  </div>
                );
              })}
            </div>
            {ready && <p className="text-xs text-[var(--ink-faint)]">한자를 누르면 그 한자부터 배워요 · 다 따라 쓴 한자는 지나가고 다음 한자가 나와요</p>}
            <div className="grid grid-cols-2 gap-3">
              {ready ? (
                <>
                  <Link href={`/hanja/learn${q}`} className="rounded-2xl bg-[#2F8F64] py-4 text-center text-lg font-bold text-white">
                    배우고 따라 쓰기
                  </Link>
                  <Link href={`/hanja/quiz${q}`} className="rounded-2xl bg-[#E2B53A] py-4 text-center text-lg font-bold text-[#3D2E05]">
                    퀴즈 풀기
                  </Link>
                </>
              ) : null}
            </div>
          </>
        )}
      </section>

      <GradeProgress progress={progress} />

      {records.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-bold text-[var(--ink-soft)]">최근 퀴즈 기록</h2>
          <ul className="flex flex-col gap-1.5">
            {records.slice(0, 5).map((r, i) => (
              <li key={i} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm">
                <div className="flex flex-col">
                  <span className="text-[var(--ink)]">
                    {[...(r.chars ?? "")].join(" ")}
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
