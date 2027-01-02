"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AttendNudge } from "@/components/attend/AttendNudge";
import { markAttend } from "@/lib/attend/store";
import { label, type Hanja } from "@/lib/hanja/data";
import { studyQuery, useStudySet } from "@/lib/hanja/sets";
import { LEARN_LINES, LEARN_OOPS, introLine, leftLine, nameLine, repeatLine, repsDoneLine, ruleLine, startLine } from "@/lib/hanja/lines";
import { callName, preloadVoiceFiles, strokeWord } from "@/lib/hanja/speech";
import { REP_OPTIONS, markLearned, useChildName, useMounted, useProgress, useReps } from "@/lib/hanja/store";
import { LevelTag } from "./Badges";
import { StrokeBoard, type BoardMode, type Guide } from "./StrokeBoard";
import { Loading, TutorBubble, useTutor } from "./Tutor";

const NICE = ["좋아!", "멋져!", "바로 그거야!", "잘하고 있어!"];
/** 판을 살짝 흔든다. 다시 그리지 않도록 클래스만 바꾼다. */
function shakeIt(el: HTMLElement | null) {
  if (!el) return;
  el.classList.remove("hj-shake");
  void el.offsetWidth;
  el.classList.add("hj-shake");
}
const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];

type Params = { charsParam: string | null; startParam: number | null };

export function HanjaLearn(params: Params) {
  const mounted = useMounted();
  const [name] = useChildName();
  if (!mounted) return <div className="h-60" />;
  return <LearnLoader {...params} name={name || "친구"} />;
}

function LearnLoader({ charsParam, startParam, name }: Params & { name: string }) {
  const s = useStudySet(charsParam);
  const progress = useProgress();
  if (!s) return <Loading />;
  if (s.set.length === 0) return <AllDone />;
  const start = startParam !== null && startParam < s.set.length ? startParam : 0;
  return (
    <Learn
      key={`${s.chars}:${start}`}
      set={s.set}
      start={start}
      name={name}
      learnedBefore={s.set.map((h) => progress.learned.includes(h.char))}
      onLearned={(i) => markLearned(s.set[i].char)}
      finish={{ href: `/hanja/quiz${studyQuery(s.chars)}`, label: "퀴즈 풀러 가기", say: LEARN_LINES.finish }}
    />
  );
}

function AllDone() {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
      <p className="text-lg font-bold text-[var(--ink)]">학습 지도의 한자를 모두 배웠어요! 🎉</p>
      <Link href="/hanja/map" className="rounded-2xl bg-[#2F8F64] px-6 py-3 font-bold text-white">
        학습 지도 보기
      </Link>
    </div>
  );
}

/** 필순 원칙 화면에서 글자마다 보여 주는 원칙 */
export type RuleNote = { title: string; hint: string };

function intro(h: Hanja, rule?: RuleNote, n?: number) {
  return rule && n ? ruleLine(n, rule.title, label(h)) : introLine(label(h));
}

/** 학습지처럼: 앞쪽 40%는 진한 글씨, 다음 30%는 흐린 글씨, 나머지는 안 보고 쓰기 */
function guideFor(rep: number, reps: number): Guide {
  if (rep < Math.round(reps * 0.4)) return "full";
  if (rep < Math.round(reps * 0.7)) return "faint";
  return "none";
}

const GUIDE_NAME: Record<Guide, string> = { full: "진한 글씨 따라 쓰기", faint: "흐린 글씨 따라 쓰기", none: "안 보고 쓰기" };

export function Learn({
  set,
  start,
  name,
  learnedBefore,
  onLearned,
  finish,
  rules,
}: {
  set: Hanja[];
  start: number;
  name: string;
  /** 전에 이미 다 따라 쓴 글자 (다음으로 바로 넘어갈 수 있다) */
  learnedBefore: boolean[];
  onLearned: (index: number) => void;
  /** 마지막 글자까지 마친 뒤 갈 곳 */
  finish: { href: string; label: string; say: string };
  rules?: readonly RuleNote[];
}) {
  const [index, setIndex] = useState(start);
  const [mode, setMode] = useState<BoardMode>("watch");
  const [runId, setRunId] = useState(0);
  const [reps, setReps] = useReps();
  /** 글자마다 다 쓴 횟수만큼 그 회차의 실수 수를 쌓는다 */
  const [results, setResults] = useState<number[][]>(() => set.map(() => []));
  const shakeRef = useRef<HTMLDivElement>(null);
  const restartTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(restartTimer.current), []);
  const navRef = useRef<HTMLElement>(null);
  // 휴대폰에서는 위 제목·메뉴를 넘겨 한자 고르기부터 보이게 한다. 그러면 판과 버튼이 한 화면에 들어온다.
  useEffect(() => {
    if (index >= set.length || !window.matchMedia("(max-width: 639px)").matches) return;
    navRef.current?.scrollIntoView({ block: "start", behavior: index === start ? "auto" : "smooth" });
  }, [index, set.length, start]);
  const isLearned = (i: number) => results[i].length >= reps || learnedBefore[i];
  const { message, mood, say } = useTutor(intro(set[start], rules?.[start], start + 1), { auto: true });
  const h = set[index];
  useEffect(() => {
    if (!h) return;
    const l = label(h);
    preloadVoiceFiles([nameLine(l), repeatLine(l), startLine(reps), LEARN_LINES.faint, LEARN_LINES.none, repsDoneLine(reps), ...LEARN_OOPS, ...Array.from({ length: reps - 1 }, (_, i) => leftLine(i + 1, reps))]);
  }, [h, reps]);
  const doneCount = h ? results[index].length : 0;
  const done = doneCount >= reps;
  const guide = guideFor(Math.min(doneCount, reps - 1), reps);

  function goTo(i: number) {
    window.clearTimeout(restartTimer.current);
    setIndex(i);
    setMode("watch");
    setRunId((r) => r + 1);
    say(intro(set[i], rules?.[i], i + 1));
  }

  function completeRep(mistakes: number) {
    if (done) {
      say(`${pick(NICE)} 한 번 더 썼네!`, "happy", { voice: false });
      return;
    }
    const count = doneCount + 1;
    setResults((prev) => prev.map((r, i) => (i === index ? [...r, mistakes] : r)));
    if (count >= reps) {
      onLearned(index);
      say(`${callName(name)}, 잘했어! ${nameLine(label(h))} ${repsDoneLine(reps)}`, "happy");
      return;
    }
    const nextGuide = guideFor(count, reps);
    if (nextGuide !== guideFor(count - 1, reps)) {
      say(`${nameLine(label(h))} ${nextGuide === "faint" ? LEARN_LINES.faint : LEARN_LINES.none}`, "happy");
    } else {
      say(`${nameLine(label(h))} ${leftLine(count, reps)}`, "happy");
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
        <AttendNudge />
        <div className="grid w-full grid-cols-2 gap-3">
          <button type="button" onClick={() => goTo(0)} className="rounded-2xl border-2 border-[#2F8F64] py-4 text-lg font-bold text-[#2F8F64]">
            처음부터 다시
          </button>
          <Link href={finish.href} className="rounded-2xl bg-[#E2B53A] py-4 text-center text-lg font-bold text-[#3D2E05]">
            {finish.label}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:gap-5">
      <nav ref={navRef} aria-label="한자 고르기" className="flex scroll-mt-[84px] items-center gap-2">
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

      <TutorBubble message={message} mood={mood} gems={Math.round((set.filter((_, i) => isLearned(i)).length / set.length) * 4)} onTap={() => say(message)} size={76} />

      {rules?.[index] && (
        <div className="flex items-center gap-3 rounded-2xl border-2 border-[#7FD8E0] bg-[#7FD8E0]/15 px-4 py-3">
          <span className="shrink-0 rounded-full bg-[#2BA3AE] px-2.5 py-1 text-xs font-bold text-white">원칙 {index + 1}</span>
          <span className="flex-1 text-[15px] font-bold text-[var(--ink)]">{rules[index].title}</span>
          <span className="font-display shrink-0 text-lg text-[var(--ink-soft)]">{rules[index].hint}</span>
        </div>
      )}

      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <div className="flex flex-1 flex-col gap-3">
          <div ref={shakeRef}>
            <StrokeBoard
              char={h.char}
              mode={mode}
              guide={guide}
              runId={runId}
              onCorrect={(_n, _m, remaining) => {
                if (remaining > 0) say(`${pick(NICE)} ${strokeWord(remaining)} 획 남았어.`, "idle", { voice: false });
              }}
              onMistake={() => {
                shakeIt(shakeRef.current);
                say(pick(LEARN_OOPS), "oops");
              }}
              onComplete={completeRep}
            />
          </div>
          {/* 버튼은 판 바로 아래: 휴대폰에서 판과 버튼이 한 화면에 들어오게 */}
          {mode === "watch" ? (
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setRunId((r) => r + 1)} className="rounded-2xl border-2 border-[var(--border)] py-3.5 text-lg font-bold text-[var(--ink-soft)]">
                획순 다시 보기
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("trace");
                  setRunId((r) => r + 1);
                  const l = label(h);
                  say(done ? `${nameLine(l)} ${LEARN_LINES.more}` : `${repeatLine(l)} ${startLine(reps)}`);
                }}
                className="rounded-2xl bg-[#2F8F64] py-3.5 text-lg font-bold text-white"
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
                className="rounded-2xl border-2 border-[var(--border)] py-3.5 text-lg font-bold text-[var(--ink-soft)]"
              >
                다시 쓰기
              </button>
              <button
                type="button"
                disabled={!done && !learnedBefore[index]}
                onClick={() => {
                  if (index + 1 >= set.length) {
                    setIndex(set.length);
                    // 전에 배운 글자를 넘겨 보기만 했으면 출석이 아니다.
                    if (results.some((r) => r.length >= reps)) markAttend();
                    say(finish.say, "happy");
                  } else goTo(index + 1);
                }}
                className="rounded-2xl bg-[#E2B53A] py-3.5 text-lg font-bold text-[#3D2E05] disabled:opacity-40"
              >
                {index + 1 >= set.length ? "다 배웠어요" : "다음 한자"}
              </button>
            </div>
          )}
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
              <span className="flex items-center gap-1.5 text-sm text-[var(--ink-faint)]">
                총 {h.strokes}획 <LevelTag char={h.char} />
              </span>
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
    <div className="mx-auto flex w-full max-w-[400px] flex-col gap-2">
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
