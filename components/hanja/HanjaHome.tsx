"use client";

import Link from "next/link";
import { useState } from "react";
import { MAX_PER_DAY, label } from "@/lib/hanja/data";
import { RULES } from "@/lib/hanja/grade8";
import { levelOf } from "@/lib/hanja/levels";
import { inGrade, nextChars, reviewChars, rulesDone, unitOf, usePath, type LearningPath } from "@/lib/hanja/path";
import { studyQuery } from "@/lib/hanja/sets";
import { HOME_LINES, todayLine } from "@/lib/hanja/lines";
import { callName } from "@/lib/hanja/speech";
import { DAILY_OPTIONS, parseRecords, useChildName, useDaily, useGrade, useMounted, useProgress, useRecordsRaw, type Progress } from "@/lib/hanja/store";
import { useSyncStatus } from "@/lib/learn/sync";
import { GradePicker, GradeProgress, UnitBadge, currentGrade } from "./Badges";
import { Loading, TutorBubble, useTutor } from "./Tutor";

export function HanjaHome() {
  const mounted = useMounted();
  const [name, setName] = useChildName();
  const [renaming, setRenaming] = useState(false);
  const { phase } = useSyncStatus();
  if (!mounted) return <div className="h-60" />;
  // 계정에 있는 이름을 확인하기 전에는 이름을 묻지 않는다.
  if (!name && phase === "loading") return <Loading />;
  if (!name || renaming) {
    return (
      <NameForm
        onSave={(n) => {
          setName(n);
          setRenaming(false);
        }}
      />
    );
  }
  return <HomeLoader name={name} onRename={() => setRenaming(true)} />;
}

function HomeLoader({ name, onRename }: { name: string; onRename: () => void }) {
  const { path, ready } = usePath();
  const progress = useProgress();
  const [grade] = useGrade();
  if (!ready) return <Loading />;
  // 급수를 바꾸면 자룡이가 그 급수의 묶음으로 다시 인사한다.
  return <Home key={grade} name={name} path={path} progress={progress} onRename={onRename} />;
}

function NameForm({ onSave }: { onSave: (n: string) => void }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const { message, mood, say } = useTutor(HOME_LINES.askName, { auto: true });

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
          자룡이가 부를 이름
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

/** 퀴즈에서 틀린 한자. 새로 배울 한자와 섞지 않고 따로 보여 주고, 한 번에 맞히면 사라진다. */
function Review({ path, progress }: { path: LearningPath; progress: Progress }) {
  const all = reviewChars(path, progress);
  const set = all.slice(0, MAX_PER_DAY).map(path.lookup).filter((h) => !!h);
  if (set.length === 0) return null;
  const q = studyQuery(set.map((h) => h.char).join(""));
  return (
    <section className="flex flex-col gap-3 rounded-2xl border-2 border-[#E08A5B] bg-[#E08A5B]/10 p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">🔁 다시 볼 한자</h2>
        <span className="font-mono-num text-xs text-[var(--ink-soft)]">{all.length}자</span>
      </div>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
        {set.map((h, i) => (
          <Link
            key={h.char}
            href={`/hanja/learn${q}&i=${i}`}
            aria-label={`${label(h)} 다시 보기`}
            className="flex flex-col items-center gap-1 rounded-xl border-2 border-[#E9C46A] bg-[#FFFDF6] py-2.5 active:scale-95"
          >
            <span className="font-display text-4xl leading-none text-[#1C2A3A]">{h.char}</span>
            <span className="text-xs font-medium text-[#5B4A1A]">{label(h)}</span>
          </Link>
        ))}
      </div>
      <p className="text-xs text-[var(--ink-soft)]">
        퀴즈에서 틀렸던 한자예요. 다시 풀어서 한 번에 맞히면 사라져요.
        {all.length > set.length && ` 먼저 ${set.length}자만 보여 줘요.`}
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Link href={`/hanja/learn${q}`} className="rounded-2xl border-2 border-[#2F8F64] py-3 text-center font-bold text-[#2F8F64]">
          다시 따라 쓰기
        </Link>
        <Link href={`/hanja/quiz${q}`} className="rounded-2xl bg-[#E2B53A] py-3 text-center font-bold text-[#3D2E05]">
          다시 퀴즈 풀기
        </Link>
      </div>
    </section>
  );
}

function Home({ name, path, progress, onRename }: { name: string; path: LearningPath; progress: Progress; onRename: () => void }) {
  const [daily, setDaily] = useDaily();
  const rulesOk = rulesDone(progress);
  const [grade] = useGrade();
  const scoped = inGrade(path, grade);
  const today = nextChars(scoped, progress, daily);
  const set = today.map(path.lookup).filter((h) => !!h);
  const chars = set.map((h) => h.char).join("");
  const q = studyQuery(chars);
  const units = [...new Map(today.map((c) => unitOf(scoped, c)).filter((u) => !!u).map((u) => [u.id, u])).values()];
  const greeting = set.length
      ? `${callName(name)}, 안녕? ${todayLine(units.map((u) => u.title))}`
      : `${callName(name)}, 안녕? ${grade === "all" ? HOME_LINES.allDone : HOME_LINES.gradeDone}`;
  const { message, mood, say } = useTutor(greeting, { auto: true });
  const records = parseRecords(useRecordsRaw()).filter((r) => r.chars);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <TutorBubble message={message} mood={mood} gems={Math.min(4, records.filter((r) => r.total >= 80).length)} onTap={() => say(greeting)} size={130} />
        <p className="pl-2 text-xs text-[var(--ink-faint)]">자룡이를 누르면 말해요 · 퀴즈에서 80점을 넘을 때마다 고리의 보석이 하나씩 빛나요</p>
      </div>

      <section className="flex flex-col gap-3">
        <GradePicker />
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <h2 className="font-display flex items-center gap-2 text-xl font-bold text-[var(--ink)]">
            오늘 배울 한자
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
            {grade === "all" ? "모두 배웠어요!" : "이 급수는 모두 배웠어요! 위에서 다른 급수를 골라 보세요."} <Link href="/hanja/map" className="font-bold text-[#2F8F64] underline">학습 지도</Link>에서 다시 복습할 수 있어요.
          </p>
        ) : (
          <>
            <div className={`grid gap-3 ${set.length > 3 ? "grid-cols-3 sm:grid-cols-5" : "grid-cols-3"}`}>
              {set.map((h, i) => {
                const card = (
                  <>
                    <span className="font-display text-[56px] leading-none text-[#1C2A3A]">{h.char}</span>
                    <span className="text-[15px] font-medium text-[#5B4A1A]">{label(h)}</span>
                    <span className="text-[10px] text-[#9A8A5A]">{levelOf(h.char) ?? "아빠 추천"}</span>
                  </>
                );
                const cls = "flex flex-col items-center gap-1 rounded-2xl border-2 border-[#E9C46A] bg-[#FFFDF6] py-4";
                return (
                  <Link key={h.char} href={`/hanja/learn${q}&i=${i}`} aria-label={`${label(h)} 배우기`} className={`${cls} transition-transform hover:-translate-y-0.5 active:scale-95`}>
                    {card}
                  </Link>
                );
              })}
            </div>
            <p className="text-xs text-[var(--ink-faint)]">한자를 누르면 그 한자부터 배워요 · 다 따라 쓴 한자는 지나가고 다음 한자가 나와요</p>
            <div className="grid grid-cols-2 gap-3">
              <Link href={`/hanja/learn${q}`} className="rounded-2xl bg-[#2F8F64] py-4 text-center text-lg font-bold text-white">
                배우고 따라 쓰기
              </Link>
              <Link href={`/hanja/quiz${q}`} className="rounded-2xl bg-[#E2B53A] py-4 text-center text-lg font-bold text-[#3D2E05]">
                퀴즈 풀기
              </Link>
            </div>
          </>
        )}
      </section>

      <Review path={path} progress={progress} />

      {!rulesOk && (
        <Link href="/hanja/rules" className="flex items-center gap-3 rounded-2xl border-2 border-[#2BA3AE] bg-[#7FD8E0]/10 px-4 py-3">
          <span className="text-2xl">✍️</span>
          <span className="flex flex-1 flex-col">
            <span className="flex items-center gap-2 font-bold text-[var(--ink)]">
              필순 7원칙 <span className="rounded-full bg-[#2BA3AE]/15 px-2 py-0.5 text-[11px] text-[#1E7A83]">선택</span>
            </span>
            <span className="text-xs text-[var(--ink-soft)]">한자를 바르게 쓰는 일곱 가지 약속 · 원하면 언제든 익혀요</span>
          </span>
          <span className="font-mono-num text-sm font-bold text-[#1E7A83]">
            {progress.rules.length}/{RULES.length}
          </span>
        </Link>
      )}

      <GradeProgress kind={grade === "all" ? currentGrade(progress) : grade} progress={progress} />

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
