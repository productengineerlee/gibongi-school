"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { label, type Hanja } from "@/lib/hanja/data";
import { setQuery, useHanjaSet } from "@/lib/hanja/sets";
import { callName, josa } from "@/lib/hanja/speech";
import { REP_OPTIONS, useChildName, useMounted, useReps } from "@/lib/hanja/store";
import { StrokeBoard, type BoardMode, type Guide } from "./StrokeBoard";
import { Loading, TutorBubble, useTutor } from "./Tutor";

const OOPS = ["앗, 아쉬워! 다시 써 볼까?", "괜찮아, 반짝이는 획을 보고 다시 해 보자!", "순서가 달라! 한 번 더!"];
const NICE = ["좋아!", "멋져!", "바로 그거야!", "잘하고 있어!"];
/** 판을 살짝 흔든다. 다시 그리지 않도록 클래스만 바꾼다. */
function shakeIt(el: HTMLElement | null) {
  if (!el) return;
  el.classList.remove("hj-shake");
  void el.offsetWidth;
  el.classList.add("hj-shake");
}
const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];

type Params = { dayParam: number | null; dateParam: string | null; startParam: number | null };

export function HanjaLearn(params: Params) {
  const mounted = useMounted();
  const [name] = useChildName();
  if (!mounted) return <div className="h-60" />;
  return <LearnLoader {...params} name={name || "친구"} />;
}

function LearnLoader({ dayParam, dateParam, startParam, name }: Params & { name: string }) {
  const s = useHanjaSet(dayParam, dateParam);
  if (!s) return <Loading />;
  const key = s.set.map((h) => h.char).join("");
  const start = startParam !== null && startParam < s.set.length ? startParam : 0;
  return <Learn key={`${key}:${start}`} set={s.set} start={start} name={name} quizHref={`/hanja/quiz${setQuery(s)}`} />;
}

function intro(h: Hanja) {
  const l = label(h);
  return `이 한자는 '${l}'${josa(l, "이야", "야")}. 획순을 잘 봐!`;
}

/** 학습지처럼: 앞쪽 40%는 진한 글씨, 다음 30%는 흐린 글씨, 나머지는 안 보고 쓰기 */
function guideFor(rep: number, reps: number): Guide {
  if (rep < Math.round(reps * 0.4)) return "full";
  if (rep < Math.round(reps * 0.7)) return "faint";
  return "none";
}

const GUIDE_NAME: Record<Guide, string> = { full: "진한 글씨 따라 쓰기", faint: "흐린 글씨 따라 쓰기", none: "안 보고 쓰기" };

function Learn({ set, start, name, quizHref }: { set: Hanja[]; start: number; name: string; quizHref: string }) {
  const [index, setIndex] = useState(start);
  const [mode, setMode] = useState<BoardMode>("watch");
  const [runId, setRunId] = useState(0);
  const [reps, setReps] = useReps();
  /** 글자마다 다 쓴 횟수만큼 그 회차의 실수 수를 쌓는다 */
  const [results, setResults] = useState<number[][]>(() => set.map(() => []));
  const shakeRef = useRef<HTMLDivElement>(null);
  const restartTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(restartTimer.current), []);
  const isLearned = (i: number) => results[i].length >= reps;
  const { message, mood, say } = useTutor(intro(set[start]), { auto: true });
  const h = set[index];
  const doneCount = h ? results[index].length : 0;
  const done = doneCount >= reps;
  const guide = guideFor(Math.min(doneCount, reps - 1), reps);

  function goTo(i: number) {
    window.clearTimeout(restartTimer.current);
    setIndex(i);
    setMode("watch");
    setRunId((r) => r + 1);
    say(intro(set[i]));
  }

  function completeRep(mistakes: number) {
    if (done) {
      say(`${pick(NICE)} 한 번 더 썼네!`, "happy", { voice: false });
      return;
    }
    const count = doneCount + 1;
    setResults((prev) => prev.map((r, i) => (i === index ? [...r, mistakes] : r)));
    if (count >= reps) {
      say(`${callName(name)}, 잘했어! '${h.char}'${josa(label(h), "을", "를")} ${reps}번 다 썼어!`, "happy");
      return;
    }
    const nextGuide = guideFor(count, reps);
    if (nextGuide !== guideFor(count - 1, reps)) {
      say(nextGuide === "faint" ? "좋아! 이제 글씨가 더 흐려져. 잘 보고 써 봐!" : "이제 안 보고 써 볼까? 틀리면 힌트가 나와!", "happy");
    } else {
      say(`${count}번 완성! ${reps - count}번 남았어.`, "happy", { voice: false });
    }
    restartTimer.current = window.setTimeout(() => setRunId((r) => r + 1), 900);
  }

  if (index >= set.length) {
    return (
      <div className="flex flex-col items-center gap-6">
        <TutorBubble message={message} mood={mood} gems={4} onTap={() => say(message)} />
        <div className="grid w-full grid-cols-3 gap-3 sm:grid-cols-5">
          {set.map((x) => (
            <div key={x.char} className="hj-pop flex flex-col items-center rounded-2xl border-2 border-[#E9C46A] bg-[#FFFDF6] py-4">
              <span className="font-display text-5xl text-[#1C2A3A]">{x.char}</span>
              <span className="text-sm text-[#5B4A1A]">{label(x)}</span>
            </div>
          ))}
        </div>
        <div className="grid w-full grid-cols-2 gap-3">
          <button type="button" onClick={() => goTo(0)} className="rounded-2xl border-2 border-[#2F8F64] py-4 text-lg font-bold text-[#2F8F64]">
            처음부터 다시
          </button>
          <Link href={quizHref} className="rounded-2xl bg-[#E2B53A] py-4 text-center text-lg font-bold text-[#3D2E05]">
            퀴즈 풀러 가기
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="한자 고르기" className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => goTo(index - 1)}
          disabled={index === 0}
          aria-label="앞 한자"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--border)] text-xl font-bold text-[var(--ink-soft)] disabled:opacity-30"
        >
          ‹
        </button>
        <div className="flex flex-1 flex-wrap justify-center gap-1.5">
          {set.map((x, i) => (
            <button
              key={x.char}
              type="button"
              onClick={() => i !== index && goTo(i)}
              aria-label={`${i + 1}번째 한자 ${label(x)}`}
              aria-current={i === index ? "step" : undefined}
              className={`font-display flex h-10 w-10 items-center justify-center rounded-xl border-2 text-xl ${
                i === index
                  ? "border-[#E2B53A] bg-[#FFF5D6] text-[#1C2A3A]"
                  : isLearned(i)
                    ? "border-[#2F8F64] bg-[#E3F4EA] text-[#1F6B48]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-soft)]"
              }`}
            >
              {x.char}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => goTo(index + 1)}
          disabled={index + 1 >= set.length}
          aria-label="뒤 한자"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--border)] text-xl font-bold text-[var(--ink-soft)] disabled:opacity-30"
        >
          ›
        </button>
      </nav>

      <TutorBubble message={message} mood={mood} gems={Math.round((set.filter((_, i) => isLearned(i)).length / set.length) * 4)} onTap={() => say(message)} size={100} />

      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <div className="flex-1" ref={shakeRef}>
          <StrokeBoard
            char={h.char}
            mode={mode}
            guide={guide}
            runId={runId}
            onCorrect={(_n, _m, remaining) => {
              if (remaining > 0) say(`${pick(NICE)} ${remaining}획 남았어.`, "idle", { voice: false });
            }}
            onMistake={() => {
              shakeIt(shakeRef.current);
              say(pick(OOPS), "oops");
            }}
            onComplete={completeRep}
          />
          <Worksheet
            char={h.char}
            reps={reps}
            results={results[index]}
            active={mode === "trace" && !done}
            onReps={(n) => setReps(n)}
            guideLabel={mode === "trace" && !done ? GUIDE_NAME[guide] : null}
          />
        </div>

        <div className="flex flex-1 flex-col gap-3">
          <div className="flex items-end gap-3">
            <span className="font-display text-6xl leading-none text-[var(--ink)]">{h.char}</span>
            <div className="flex flex-col">
              <span className="text-2xl font-bold text-[var(--ink)]">{label(h)}</span>
              <span className="text-sm text-[var(--ink-faint)]">총 {h.strokes}획</span>
            </div>
          </div>
          <p className="text-[15px] leading-relaxed text-[var(--ink-soft)]">{h.story}</p>
          <ul className="flex flex-col gap-1">
            {h.words.map((w) => (
              <li key={w.word} className="text-sm text-[var(--ink-soft)]">
                <b className="text-[var(--ink)]">
                  {w.word}({w.hanja})
                </b>{" "}
                {w.meaning}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {mode === "watch" ? (
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => setRunId((r) => r + 1)} className="rounded-2xl border-2 border-[var(--border)] py-4 text-lg font-bold text-[var(--ink-soft)]">
            획순 다시 보기
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("trace");
              setRunId((r) => r + 1);
              say(done ? "또 써 볼까? 마음껏 연습해!" : `이제 흐린 글자 위에 순서대로 따라 써 봐! ${reps}번 쓰면 완성이야.`);
            }}
            className="rounded-2xl bg-[#2F8F64] py-4 text-lg font-bold text-white"
          >
            따라 쓰기
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              window.clearTimeout(restartTimer.current);
              setRunId((r) => r + 1);
              say("처음부터 다시 써 보자!", "idle", { voice: false });
            }}
            className="rounded-2xl border-2 border-[var(--border)] py-4 text-lg font-bold text-[var(--ink-soft)]"
          >
            다시 쓰기
          </button>
          <button
            type="button"
            disabled={!done}
            onClick={() => {
              if (index + 1 >= set.length) {
                setIndex(set.length);
                say(`오늘의 한자를 다 배웠어! 이제 퀴즈로 실력을 보여줘!`, "happy");
              } else goTo(index + 1);
            }}
            className="rounded-2xl bg-[#E2B53A] py-4 text-lg font-bold text-[#3D2E05] disabled:opacity-40"
          >
            {index + 1 >= set.length ? "다 배웠어요" : "다음 한자"}
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * 학습지 모눈 칸. 다 쓴 칸에는 글자가 채워지고(한 번에 쓰면 초록, 실수가 있으면 노랑),
 * 남은 칸에는 그 회차의 보조선처럼 진한·흐린 글씨가 깔리거나 비어 있다.
 */
function Worksheet({
  char,
  reps,
  results,
  active,
  guideLabel,
  onReps,
}: {
  char: string;
  reps: number;
  results: number[];
  active: boolean;
  guideLabel: string | null;
  onReps: (n: number) => void;
}) {
  const perfect = results.filter((m) => m === 0).length;
  return (
    <div className="mx-auto mt-3 flex w-full max-w-[400px] flex-col gap-2">
      <div className="flex items-center justify-between text-xs text-[var(--ink-soft)]">
        <span>
          <b className="font-mono-num text-sm text-[var(--ink)]">
            {Math.min(results.length, reps)} / {reps}
          </b>
          {guideLabel ? ` · 지금: ${guideLabel}` : results.length >= reps ? ` · 완성! 한 번에 쓴 칸 ${perfect}개` : ""}
        </span>
        <span className="flex items-center gap-1" role="group" aria-label="반복 횟수">
          {REP_OPTIONS.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onReps(n)}
              aria-pressed={reps === n}
              className={`rounded-md border px-1.5 py-0.5 ${reps === n ? "border-[#E2B53A] bg-[#FFF5D6] font-bold text-[#5B4A1A]" : "border-[var(--border)] text-[var(--ink-faint)]"}`}
            >
              {n}번
            </button>
          ))}
        </span>
      </div>
      <ol className={`grid gap-1 ${reps === 3 ? "grid-cols-3" : "grid-cols-5"}`} aria-label="따라 쓰기 칸">
        {Array.from({ length: reps }, (_, i) => {
          const filled = i < results.length;
          const current = active && i === results.length;
          const g = guideFor(i, reps);
          return (
            <li
              key={i}
              aria-label={filled ? `${i + 1}번째 완성` : `${i + 1}번째`}
              className={`relative flex aspect-square items-center justify-center rounded-md border-2 bg-[#FFFDF6] ${
                current ? "border-[#E2B53A]" : filled ? (results[i] === 0 ? "border-[#2F8F64]" : "border-[#E9C46A]") : "border-[#F1D9CF]"
              }`}
            >
              <span className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-[#F1B8A8]" aria-hidden />
              <span className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-[#F1B8A8]" aria-hidden />
              <span
                className={`font-display relative text-3xl leading-none ${
                  filled ? (results[i] === 0 ? "text-[#1F6B48]" : "text-[#9A6B00]") : g === "full" ? "text-[#C9CFDB]" : g === "faint" ? "text-[#E6E9F0]" : "text-transparent"
                } ${filled ? "hj-pop" : ""}`}
              >
                {char}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
