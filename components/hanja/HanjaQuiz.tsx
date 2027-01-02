"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { CATALOG_8 } from "@/lib/hanja/catalog";
import { GRADE8_UNITS, LATER_HANJA } from "@/lib/hanja/grade8";
import { HANJA, label, type Hanja, type HanjaBasic } from "@/lib/hanja/data";
import { seedOf, useStudySet, type StudySet } from "@/lib/hanja/sets";
import { average, seededRandom, shuffle, strokePoints, strokeScore } from "@/lib/hanja/scoring";
import { CHEERS, cheer } from "@/lib/hanja/cheers";
import { QUIZ_LINES, charLine, nameLine, scoreLine, strokeLine } from "@/lib/hanja/lines";
import { callName, preloadVoiceFiles } from "@/lib/hanja/speech";
import { AttendNudge } from "@/components/attend/AttendNudge";
import { markAttend } from "@/lib/attend/store";
import { dateKey, markQuiz, saveRecord, useChildName, useMounted } from "@/lib/hanja/store";
import { StrokeBoard } from "./StrokeBoard";
import { Loading, TutorBubble, useTutor } from "./Tutor";

type Stage =
  | { type: "stroke"; h: Hanja }
  | { type: "meaning"; h: Hanja; options: HanjaBasic[] }
  | { type: "char"; h: Hanja; options: HanjaBasic[] }
  | { type: "match"; items: Hanja[]; right: Hanja[] };

/** 오답 보기 후보: 기본 한자 + 8급 50자 (글자 중복 없이). 그 뒤 급수의 글자를 물을 때는 그 급수까지의 글자도 섞는다. */
const POOL: HanjaBasic[] = [...new Map([...HANJA, ...CATALOG_8].map((x) => [x.char, x])).values()];
/** 8급 묶음에서 배우는 글자(급수가 다른 短도) */
const IN_GRADE8 = new Set(GRADE8_UNITS.flatMap((u) => [...u.chars]));
function poolFor(char: string): HanjaBasic[] {
  const level = IN_GRADE8.has(char) ? -1 : LATER_HANJA.findIndex((list) => list.some((h) => h.char === char));
  return [...POOL, ...LATER_HANJA.slice(0, level + 1).flat()];
}

function distractors(h: Hanja, rand: () => number): HanjaBasic[] {
  const others = poolFor(h.char).filter((x) => x.char !== h.char && label(x) !== label(h));
  return shuffle([h, ...shuffle(others, rand).slice(0, 3)], rand);
}

/** 한자가 많으면(6자 이상) 고르기 문제를 한 글자에 하나씩만 낸다. */
const BOTH_CHOICES_UP_TO = 5;
/** 연결하기 한 판에 넣는 최대 글자 수 */
const MATCH_SIZE = 5;

function buildStages(set: Hanja[], seed: number): Stage[] {
  const rand = seededRandom(seed);
  const strokes: Stage[] = set.map((h) => ({ type: "stroke", h }));
  const both = set.length <= BOTH_CHOICES_UP_TO;
  const choices: Stage[] = shuffle(
    set.flatMap((h): Stage[] => {
      const meaning: Stage = { type: "meaning", h, options: distractors(h, rand) };
      const char: Stage = { type: "char", h, options: distractors(h, rand) };
      return both ? [meaning, char] : [rand() < 0.5 ? meaning : char];
    }),
    rand,
  );
  // 연결하기: 글자가 많으면 고르게 나눠 여러 판으로 (예: 6자 → 3+3, 10자 → 5+5). 1자면 내지 않는다.
  const matches: Stage[] = [];
  if (set.length >= 2) {
    const groups = Math.ceil(set.length / MATCH_SIZE);
    const size = Math.ceil(set.length / groups);
    const mixed = shuffle(set, rand);
    for (let i = 0; i < mixed.length; i += size) {
      const items = mixed.slice(i, i + size);
      matches.push({ type: "match", items, right: shuffle(items, rand) });
    }
  }
  return [...strokes, ...choices, ...matches];
}

function prompt(s: Stage) {
  switch (s.type) {
    case "stroke":
      return strokeLine(label(s.h));
    case "meaning":
      return QUIZ_LINES.meaning;
    case "char":
      return charLine(label(s.h));
    case "match":
      return QUIZ_LINES.match;
  }
}

const STAGE_NAME: Record<Stage["type"], string> = {
  stroke: "획순 쓰기",
  meaning: "뜻·소리 고르기",
  char: "한자 고르기",
  match: "연결하기",
};

export function HanjaQuiz({ charsParam }: { charsParam: string | null }) {
  const mounted = useMounted();
  const [name] = useChildName();
  if (!mounted) return <div className="h-60" />;
  return <QuizLoader charsParam={charsParam} name={name || "친구"} />;
}

function QuizLoader({ charsParam, name }: { charsParam: string | null; name: string }) {
  const s = useStudySet(charsParam);
  if (!s) return <Loading />;
  if (s.set.length === 0) {
    return (
      <p className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-[var(--ink-soft)]">
        퀴즈를 낼 한자가 없어요. <Link href="/hanja/map" className="font-bold text-[#2F8F64] underline">학습 지도</Link>에서 묶음을 골라 보세요.
      </p>
    );
  }
  return <Quiz key={s.chars} source={s} name={name} homeHref="/hanja" />;
}

/** missed: 고르기·연결하기에서 한 번이라도 틀린 글자 */
type Result = { strokeScores: number[]; hits: number; total: number; missed: string[]; /** 고르기에서 이어서 한 번에 맞힌 수 */ streak: number };
const EMPTY: Result = { strokeScores: [], hits: 0, total: 0, missed: [], streak: 0 };

function Quiz({ source, name, homeHref }: { source: StudySet; name: string; homeHref: string }) {
  const set = source.set;
  const seed = seedOf(source.chars);
  const [attempt, setAttempt] = useState(0);
  const stages = useMemo(() => buildStages(set, seed + attempt * 104729 + 1), [set, seed, attempt]);
  const [step, setStep] = useState(-1);
  const [result, setResult] = useState<Result>(EMPTY);
  const { message, mood, say } = useTutor(`${callName(name)}, 준비됐어? ${QUIZ_LINES.begin}`, { auto: true });
  useEffect(
    () => preloadVoiceFiles([...Object.values(CHEERS).flat(), ...Object.values(QUIZ_LINES), ...set.flatMap((h) => [strokeLine(label(h)), charLine(label(h)), nameLine(label(h))])]),
    [set],
  );

  function begin() {
    setResult(EMPTY);
    setStep(0);
    say(prompt(stages[0]));
  }

  function next(update: (r: Result) => Result) {
    const r = update(result);
    setResult(r);
    const n = step + 1;
    setStep(n);
    if (n < stages.length) {
      say(prompt(stages[n]));
      return;
    }
    const strokeTotal = average(r.strokeScores);
    const quizTotal = r.total ? Math.round((r.hits / r.total) * 100) : 0;
    const total = average([strokeTotal, quizTotal]);
    markQuiz(
      set.map((h) => h.char).filter((c) => !r.missed.includes(c)),
      r.missed,
    );
    saveRecord({
      date: dateKey(),
      day: -1,
      chars: set.map((h) => h.char).join(""),
      strokeScore: strokeTotal, quizScore: quizTotal, total });
    markAttend();
    const closing = total >= 90 ? QUIZ_LINES.closingTop : total >= 70 ? QUIZ_LINES.closingGood : QUIZ_LINES.closingTry;
    say(`${callName(name)}, 수고했어! ${QUIZ_LINES.total} ${scoreLine(total)} ${closing}`, total >= 70 ? "happy" : "idle");
  }

  if (step < 0) {
    return (
      <div className="flex flex-col gap-6">
        <TutorBubble message={message} mood={mood} onTap={() => say(message)} />
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-[15px] leading-relaxed text-[var(--ink-soft)]">
          <p className="mb-2 font-bold text-[var(--ink)]">오늘의 퀴즈: {set.map((h) => h.char).join(" ")}</p>
          <p>① 획순 쓰기 — 글자마다 100점. 한 번에 맞힌 획은 만점, 한 번 틀리면 절반, 두 번 넘게 틀리면 0점이에요.</p>
          <p>② 뜻·소리 고르기, 한자 고르기, 연결하기 — 한 번에 맞히면 점수를 받아요.</p>
          <p>최종 점수는 획순 점수와 퀴즈 점수의 평균이에요.</p>
        </div>
        <button type="button" onClick={begin} className="rounded-2xl bg-[#E2B53A] py-4 text-xl font-bold text-[#3D2E05]">
          시작!
        </button>
      </div>
    );
  }

  if (step >= stages.length) {
    const strokeTotal = average(result.strokeScores);
    const quizTotal = result.total ? Math.round((result.hits / result.total) * 100) : 0;
    const total = average([strokeTotal, quizTotal]);
    return (
      <div className="flex flex-col gap-6">
        <TutorBubble message={message} mood={mood} gems={total >= 80 ? 4 : total >= 60 ? 2 : 1} onTap={() => say(message)} />
        <div className="hj-pop flex flex-col items-center gap-1 rounded-3xl border-4 border-[#E2B53A] bg-[#FFFDF6] py-6">
          <span className="text-sm text-[#5B4A1A]">오늘 점수</span>
          <span className="font-mono-num text-6xl font-bold text-[#1C2A3A]">{total}</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <ScoreCard title="획순 점수" score={strokeTotal}>
            {set.map((h, i) => (
              <span key={h.char}>
                {h.char} {result.strokeScores[i] ?? 0}점
              </span>
            ))}
          </ScoreCard>
          <ScoreCard title="퀴즈 점수" score={quizTotal}>
            <span>
              {result.total}문제 중 {result.hits}개 한 번에 맞힘
            </span>
          </ScoreCard>
        </div>
        <AttendNudge />
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              setAttempt((a) => a + 1);
              setStep(-1);
              say(QUIZ_LINES.retry);
            }}
            className="rounded-2xl border-2 border-[#2F8F64] py-4 text-lg font-bold text-[#2F8F64]"
          >
            다시 풀기
          </button>
          <Link href={homeHref} className="rounded-2xl bg-[#2F8F64] py-4 text-center text-lg font-bold text-white">
            처음 화면
          </Link>
        </div>
      </div>
    );
  }

  const stage = stages[step];
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 text-sm">
          <Link
            href={homeHref}
            onClick={(e) => {
              if (!window.confirm("퀴즈를 그만하고 처음 화면으로 돌아갈까요? 지금까지 푼 점수는 저장되지 않아요.")) e.preventDefault();
            }}
            className="rounded-full border border-[var(--border)] px-3 py-1 text-[var(--ink-soft)]"
          >
            ‹ 처음 화면
          </Link>
          <span className="mr-auto rounded-full bg-[#FFF5D6] px-3 py-1 font-bold text-[#5B4A1A]">{STAGE_NAME[stage.type]}</span>
          <span className="font-mono-num text-[var(--ink-faint)]">
            {step + 1} / {stages.length}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[var(--border)]">
          <div className="h-full bg-[#E2B53A] transition-all" style={{ width: `${(step / stages.length) * 100}%` }} />
        </div>
      </div>

      <TutorBubble message={message} mood={mood} onTap={() => say(prompt(stage))} size={90} />

      {stage.type === "stroke" && (
        <StrokeQuestion
          key={step}
          h={stage.h}
          say={say}
          onDone={(score) => next((r) => ({ ...r, strokeScores: [...r.strokeScores, score] }))}
        />
      )}
      {(stage.type === "meaning" || stage.type === "char") && (
        <ChoiceQuestion key={step} stage={stage} say={say} streak={result.streak} onDone={(hit) => next((r) => ({ ...r, streak: hit ? r.streak + 1 : 0, hits: r.hits + (hit ? 1 : 0), total: r.total + 1, missed: hit ? r.missed : [...r.missed, stage.h.char] }))} />
      )}
      {stage.type === "match" && (
        <MatchQuestion key={step} stage={stage} say={say} onDone={(missed) => next((r) => ({ ...r, hits: r.hits + stage.items.length - missed.length, total: r.total + stage.items.length, missed: [...r.missed, ...missed] }))} />
      )}
    </div>
  );
}

type Say = ReturnType<typeof useTutor>["say"];

/** 칭찬을 끝까지 들려준 뒤 다음 문제로 넘어간다. 소리가 없거나 끝났다는 신호가 안 와도 멈추지 않는다. */
const MIN_WAIT = 1100;
const MAX_WAIT = 5500;

function usePraiseThen(say: Say) {
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  return (text: string, go: () => void) => {
    const started = Date.now();
    let gone = false;
    const once = () => {
      if (gone) return;
      gone = true;
      go();
    };
    timers.current.push(window.setTimeout(once, MAX_WAIT));
    say(text, "happy", { onEnd: () => timers.current.push(window.setTimeout(once, Math.max(250, MIN_WAIT - (Date.now() - started)))) });
  };
}

function ScoreCard({ title, score, children }: { title: string; score: number; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <span className="text-sm text-[var(--ink-soft)]">{title}</span>
      <span className="font-mono-num text-3xl font-bold text-[var(--ink)]">{score}</span>
      <div className="flex flex-col text-xs text-[var(--ink-faint)]">{children}</div>
    </div>
  );
}

function StrokeQuestion({ h, say, onDone }: { h: Hanja; say: Say; onDone: (score: number) => void }) {
  const mistakes = useRef<number[]>(Array(h.strokes).fill(0));
  const [marks, setMarks] = useState<(number | null)[]>(Array(h.strokes).fill(null));
  const [score, setScore] = useState<number | null>(null);

  function record(n: number, m: number) {
    mistakes.current[n] = Math.max(mistakes.current[n] ?? 0, m);
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-center text-2xl font-bold text-[var(--ink)]">{label(h)}</p>
      <StrokeBoard
        char={h.char}
        mode="test"
        onMistake={(n, m) => {
          record(n, m);
          say(m >= 2 ? QUIZ_LINES.strokeHint : cheer("stroke"), "oops");
        }}
        onCorrect={(n, m) => {
          record(n, m);
          setMarks((prev) => prev.map((v, i) => (i === n ? mistakes.current[n] : v)));
          if (m === 0) say("좋아!", "idle", { voice: false });
        }}
        onComplete={() => {
          const s = strokeScore(mistakes.current);
          setScore(s);
          if (s === 100) say(`${QUIZ_LINES.perfect} ${nameLine(label(h))} ${scoreLine(s)}`, "happy");
          else if (s >= 50) say(`${QUIZ_LINES.good} ${nameLine(label(h))} ${scoreLine(s)}`, "happy");
          else say(`${QUIZ_LINES.finished} ${nameLine(label(h))} ${scoreLine(s)} ${QUIZ_LINES.nextTime}`);
        }}
      />
      <div className="flex flex-wrap justify-center gap-1.5" aria-label="획별 점수">
        {marks.map((m, i) => (
          <span
            key={i}
            title={`${i + 1}획`}
            className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
              m === null ? "bg-[var(--border)] text-[var(--ink-faint)]" : strokePoints(m) === 1 ? "bg-[#2F8F64] text-white" : strokePoints(m) > 0 ? "bg-[#E2B53A] text-[#3D2E05]" : "bg-[#E06A5A] text-white"
            }`}
          >
            {i + 1}
          </span>
        ))}
      </div>
      <p className="text-center text-xs text-[var(--ink-faint)]">
        한 획당 {Math.round((100 / h.strokes) * 10) / 10}점 · 초록 만점 · 노랑 절반 · 빨강 0점
      </p>
      {score !== null && (
        <button type="button" onClick={() => onDone(score)} className="hj-pop rounded-2xl bg-[#E2B53A] py-4 text-lg font-bold text-[#3D2E05]">
          {score}점! 다음 문제
        </button>
      )}
    </div>
  );
}

function ChoiceQuestion({
  stage,
  say,
  streak,
  onDone,
}: {
  stage: Extract<Stage, { type: "meaning" | "char" }>;
  say: Say;
  /** 이 문제 앞까지 이어서 한 번에 맞힌 수 */
  streak: number;
  onDone: (hit: boolean) => void;
}) {
  const [wrong, setWrong] = useState<string[]>([]);
  const [right, setRight] = useState(false);
  const praiseThen = usePraiseThen(say);
  const isMeaning = stage.type === "meaning";

  function choose(o: HanjaBasic) {
    if (right || wrong.includes(o.char)) return;
    if (o.char === stage.h.char) {
      setRight(true);
      praiseThen(cheer(wrong.length > 0 ? "rightAfterWrong" : streak >= 2 ? "streak" : "right"), () => onDone(wrong.length === 0));
    } else {
      setWrong((w) => [...w, o.char]);
      say(cheer(wrong.length > 0 ? "wrongAgain" : "wrong"), "oops");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-center">
        {isMeaning ? (
          <span className="font-display flex h-32 w-32 items-center justify-center rounded-2xl border-2 border-[#E9C46A] bg-[#FFFDF6] text-7xl text-[#1C2A3A]">{stage.h.char}</span>
        ) : (
          <span className="rounded-2xl border-2 border-[#E9C46A] bg-[#FFFDF6] px-8 py-6 text-3xl font-bold text-[#1C2A3A]">{label(stage.h)}</span>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {stage.options.map((o) => {
          const isWrong = wrong.includes(o.char);
          const isRight = right && o.char === stage.h.char;
          return (
            <button
              key={o.char}
              type="button"
              onClick={() => choose(o)}
              disabled={isWrong}
              className={`rounded-2xl border-2 py-5 font-bold transition-colors ${isMeaning ? "text-xl" : "font-display text-5xl"} ${
                isRight ? "hj-pop border-[#2F8F64] bg-[#E3F4EA] text-[#1F6B48]" : isWrong ? "border-[var(--border)] text-[var(--ink-faint)] line-through opacity-50" : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]"
              }`}
            >
              {isMeaning ? label(o) : o.char}
            </button>
          );
        })}
      </div>
    </div>
  );
}

type Side = "L" | "R";
type Pt = { x: number; y: number };

/**
 * 연결하기: 왼쪽 한자의 점에서 오른쪽 뜻·소리 칸으로 선을 끌어 잇는다. 탭 → 탭으로도 잇는다.
 * 맞으면 초록 선으로 고정, 틀리면 빨간 선이 잠깐 보였다 사라지고 그 글자는 틀린 글자로 센다.
 */
function MatchQuestion({
  stage,
  say,
  onDone,
}: {
  stage: Extract<Stage, { type: "match" }>;
  say: Say;
  /** 한 번이라도 틀린 글자 */
  onDone: (missed: string[]) => void;
}) {
  const [picked, setPicked] = useState<{ side: Side; idx: number } | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [missed, setMissed] = useState<string[]>([]);
  const [wrong, setWrong] = useState<{ l: number; r: number } | null>(null);
  const [drag, setDrag] = useState<{ side: Side; idx: number; at: Pt; moved: boolean } | null>(null);
  const [pts, setPts] = useState<{ L: Pt[]; R: Pt[] }>({ L: [], R: [] });
  const boxRef = useRef<HTMLDivElement>(null);
  const praiseThen = usePraiseThen(say);

  // 점 위치를 재 둔다 (처음, 화면 크기가 바뀔 때)
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => {
      const b = box.getBoundingClientRect();
      const read = (side: Side) =>
        [...box.querySelectorAll<HTMLElement>(`[data-dot="${side}"]`)]
          .sort((a, c) => Number(a.dataset.idx) - Number(c.dataset.idx))
          .map((el) => {
            const r = el.getBoundingClientRect();
            return { x: r.left + r.width / 2 - b.left, y: r.top + r.height / 2 - b.top };
          });
      setPts({ L: read("L"), R: read("R") });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  const local = (e: { clientX: number; clientY: number }): Pt => {
    const b = boxRef.current!.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  };

  const isDone = (side: Side, idx: number) => matched.includes((side === "L" ? stage.items : stage.right)[idx].char);

  function connect(l: number, r: number) {
    setPicked(null);
    const left = stage.items[l];
    if (matched.includes(left.char) || isDone("R", r)) return;
    if (stage.right[r].char === left.char) {
      const m = [...matched, left.char];
      setMatched(m);
      if (m.length === stage.items.length) {
        praiseThen(cheer("matchedAll"), () => onDone(missed));
      } else say(cheer("matched"), "happy");
    } else {
      if (!missed.includes(left.char)) setMissed((x) => [...x, left.char]);
      setWrong({ l, r });
      window.setTimeout(() => setWrong(null), 700);
      say(cheer("mismatched"), "oops");
    }
  }

  function tap(side: Side, idx: number) {
    if (isDone(side, idx)) return;
    if (picked && picked.side !== side) {
      if (side === "R") connect(picked.idx, idx);
      else connect(idx, picked.idx);
      return;
    }
    setPicked(picked && picked.side === side && picked.idx === idx ? null : { side, idx });
  }

  const onDown = (side: Side, idx: number) => (e: ReactPointerEvent) => {
    if (isDone(side, idx)) return;
    boxRef.current?.setPointerCapture(e.pointerId);
    setDrag({ side, idx, at: local(e), moved: false });
  };

  const onMove = (e: ReactPointerEvent) => {
    if (!drag) return;
    const at = local(e);
    const from = pts[drag.side][drag.idx];
    const moved = drag.moved || (!!from && Math.hypot(at.x - from.x, at.y - from.y) > 30);
    setDrag({ ...drag, at, moved });
  };

  const onUp = (e: ReactPointerEvent) => {
    if (!drag) return;
    const d = drag;
    setDrag(null);
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-cell]");
    const side = el?.dataset.cell as Side | undefined;
    const idx = Number(el?.dataset.idx);
    if (side && side !== d.side) {
      if (side === "R") connect(d.idx, idx);
      else connect(idx, d.idx);
    } else if (!d.moved) {
      tap(d.side, d.idx);
    }
  };

  const line = (a: Pt | undefined, b: Pt | undefined, color: string, key: string, dashed = false) =>
    a && b ? <line key={key} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth="4" strokeLinecap="round" strokeDasharray={dashed ? "6 7" : undefined} /> : null;

  const tone = (side: Side, idx: number) => {
    if (isDone(side, idx)) return "border-[#2F8F64] bg-[#E3F4EA] text-[#1F6B48]";
    if (wrong && (side === "L" ? wrong.l : wrong.r) === idx) return "hj-shake border-[#E06A5A] text-[#B2402F]";
    if (picked?.side === side && picked.idx === idx) return "border-[#E2B53A] bg-[#FFF5D6] text-[#1C2A3A]";
    return "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]";
  };
  const dot = (side: Side, idx: number) => (
    <span data-dot={side} data-idx={idx} className={`h-4 w-4 shrink-0 rounded-full border-2 border-[var(--ink)] ${isDone(side, idx) ? "bg-[#2F8F64]" : "bg-[var(--surface)]"}`} />
  );

  const base = "flex min-h-[72px] w-full touch-none items-center gap-2 rounded-2xl border-2 py-2 font-bold transition-colors";
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-[var(--ink-soft)]">
        한자 옆 동그라미에서 알맞은 뜻·소리로 <b>선을 끌어</b> 이어요. 칸을 하나씩 눌러도 이어져요.
      </p>
      <div ref={boxRef} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)} className="relative grid select-none grid-cols-[minmax(0,0.8fr)_26vw_minmax(0,1fr)] gap-y-4 sm:grid-cols-[minmax(0,1fr)_180px_minmax(0,1fr)]">
        <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
          {stage.items.map((h, l) => (matched.includes(h.char) ? line(pts.L[l], pts.R[stage.right.findIndex((x) => x.char === h.char)], "#2F8F64", `m${l}`) : null))}
          {wrong && line(pts.L[wrong.l], pts.R[wrong.r], "#E06A5A", "wrong")}
          {drag && line(pts[drag.side][drag.idx], drag.at, "var(--composite)", "drag", true)}
        </svg>
        {stage.items.map((h, l) => (
          <div key={`L${h.char}`} className="col-start-1 flex items-center" style={{ gridRow: l + 1 }}>
            <button type="button" data-cell="L" data-idx={l} onPointerDown={onDown("L", l)} className={`${base} justify-between pl-4 pr-2 font-display text-5xl ${tone("L", l)}`}>
              <span className="flex-1 text-center">{h.char}</span>
              {dot("L", l)}
            </button>
          </div>
        ))}
        {stage.right.map((h, r) => (
          <div key={`R${h.char}`} className="col-start-3 flex items-center" style={{ gridRow: r + 1 }}>
            <button type="button" data-cell="R" data-idx={r} onPointerDown={onDown("R", r)} className={`${base} pl-2 pr-3 text-xl ${tone("R", r)}`}>
              {dot("R", r)}
              <span className="flex-1 text-center">{label(h)}</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
