"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AttendNudge } from "@/components/attend/AttendNudge";
import { Jaryong, type Mood } from "@/components/hanja/Jaryong";
import { speak, stopSpeaking } from "@/lib/hanja/speech";
import { tutorSpeech } from "@/lib/math/say";
import type { AnswerInput, ClientItem } from "@/lib/tutor/assessment";
import type { DiagnosisStep } from "@/app/tutor/diagnosis-actions";
import { Scene } from "./Scene";
import { ChoicePad, NumberPad } from "./AnswerPad";

export type DiagnosisApi = {
  start: () => Promise<DiagnosisStep>;
  answer: (idx: number, input: AnswerInput) => Promise<DiagnosisStep>;
};

type Phase = "intro" | "loading" | "item" | "break" | "done" | "error";

/** 진단 중에는 맞았는지 알려 주지 않는다. 어떤 답에도 같은 결의 말을 한다 */
const CHEERS = ["고마워! 다음 거 해 보자.", "좋아, 다음 문제!", "생각해 줘서 고마워!", "잘 듣고 있구나. 다음!", "좋아! 계속 가 보자."];
const BREAKS = ["벌써 이만큼 왔어! 잠깐 기지개 켜고 계속할까?", "와, 열심히 하고 있구나! 조금만 더 해 볼까?"];
const IDLE_HINT = "어려우면 '모르겠어'를 눌러도 괜찮아. 모르는 것도 알려 주면 좋아!";
const SKIP_SAY = "괜찮아! 모르는 건 다음에 같이 배우자.";
const REFUSE_SAY = "알았어. 하나만 더 해 보고, 그래도 싫으면 또 눌러 줘.";

const pick = (xs: string[]) => xs[Math.floor(Math.random() * xs.length)];

export function DiagnosisPlay({
  name,
  voiceMode,
  api,
  homeHref,
  childId,
  intro,
  doneNote = "부모님은 ‘부모님 화면’에서 진단보고서를 볼 수 있어요.",
}: {
  name: string;
  voiceMode: "voice" | "text";
  api: DiagnosisApi;
  homeHref: string;
  childId?: string;
  /** 첫 말 (사후 진단은 다르게) */
  intro?: string;
  /** 끝난 뒤 부모용 작은 글 */
  doneNote?: string;
}) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [current, setCurrent] = useState<ClientItem | null>(null);
  const [pending, setPending] = useState<ClientItem | null>(null);
  const [message, setMessage] = useState(intro ?? `${name}, 우리 숫자 놀이 해 볼까? 틀려도 괜찮아. 네가 어떻게 생각하는지 궁금해!`);
  const [mood, setMood] = useState<Mood>("idle");
  const [talking, setTalking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 시간 재기: 자룡이 말이 끝난 때부터
  const readyAt = useRef<number>(0);
  const taps = useRef(0);
  const idleTimer = useRef<number | undefined>(undefined);

  const talk = useCallback((text: string, onEnd?: () => void) => {
    setMessage(text);
    speak(tutorSpeech(text), {
      onStart: () => setTalking(true),
      onEnd: () => {
        setTalking(false);
        onEnd?.();
      },
    });
  }, []);

  const showItem = useCallback(
    (ci: ClientItem) => {
      window.clearTimeout(idleTimer.current);
      setCurrent(ci);
      setPhase("item");
      setBusy(false);
      taps.current = 0;
      readyAt.current = Date.now();
      talk(ci.item.say, () => {
        readyAt.current = Date.now();
        idleTimer.current = window.setTimeout(() => talk(IDLE_HINT), 30_000);
      });
    },
    [talk],
  );

  const handleStep = useCallback(
    (step: DiagnosisStep) => {
      if (!step.ok) {
        setError(step.error);
        setPhase("error");
        return;
      }
      if (step.done || !step.next) {
        setPhase("done");
        setMood("happy");
        talk(`${name}, 오늘 숫자 놀이 끝! 끝까지 해 줘서 정말 고마워. 별 다섯 개 줄게!`);
        return;
      }
      if (step.next.newModule) {
        setPending(step.next);
        setPhase("break");
        setMood("happy");
        talk(pick(BREAKS));
        return;
      }
      showItem(step.next);
    },
    [name, showItem, talk],
  );

  useEffect(
    () => () => {
      window.clearTimeout(idleTimer.current);
      stopSpeaking();
    },
    [],
  );

  async function begin() {
    setPhase("loading");
    handleStep(await api.start());
  }

  async function submit(input: Omit<AnswerInput, "seconds" | "countedOneByOne">, say: string) {
    if (!current || busy) return;
    window.clearTimeout(idleTimer.current);
    setBusy(true);
    const seconds = Math.max(0, (Date.now() - readyAt.current) / 1000);
    const countedOneByOne = current.item.format === "count" && taps.current >= 2;
    setMood("happy");
    talk(say);
    const [step] = await Promise.all([api.answer(current.idx, { ...input, seconds, countedOneByOne }), new Promise((r) => setTimeout(r, 1300))]);
    setMood("idle");
    handleStep(step);
  }

  const item = current?.item;
  const shownMood: Mood = talking && mood === "idle" ? "talk" : mood;

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-page flex-col gap-6 px-4 sm:px-6 pb-16 pt-6">
      <div className="flex items-center justify-between">
        <Link href={homeHref} className="text-sm text-[var(--ink-faint)] hover:underline">
          ← 나가기
        </Link>
        {current && phase !== "done" && (
          <div className="flex gap-1.5" aria-label={`${current.answered + 1}번째 문제`}>
            {Array.from({ length: current.expected }, (_, i) => (
              <span key={i} className={`h-2.5 w-2.5 rounded-full ${i < current.answered ? "bg-[#E2B53A]" : i === current.answered ? "bg-[var(--prime)]" : "bg-[var(--border)]"}`} />
            ))}
          </div>
        )}
      </div>

      {/* 자룡이와 말풍선 */}
      <div className="flex items-end gap-3">
        <button
          type="button"
          onClick={() => talk(phase === "item" && item ? item.say : message)}
          aria-label="자룡이 말 다시 듣기"
          className="shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--prime)]"
        >
          <Jaryong mood={shownMood} size={phase === "item" ? 96 : 140} />
        </button>
        <div
          aria-live="polite"
          className="relative mb-4 break-keep rounded-2xl rounded-bl-sm border-2 border-[#E2B53A] bg-[var(--surface)] px-4 py-3 text-[18px] font-medium leading-snug text-[var(--ink)] shadow-[var(--shadow)]"
        >
          {phase === "item" && voiceMode === "voice" ? (
            <button type="button" onClick={() => item && talk(item.say)} className="flex items-center gap-2 text-[var(--composite)]">
              🔊 <span className="text-[var(--ink-soft)]">다시 듣기</span>
            </button>
          ) : phase === "item" && item ? (
            item.text
          ) : (
            message
          )}
        </div>
      </div>

      {phase === "intro" && (
        <div className="flex flex-col items-center gap-4 pt-6">
          <button type="button" onClick={begin} className="rounded-3xl bg-[var(--prime)] px-10 py-5 font-display text-2xl font-bold text-[var(--surface)] shadow-[var(--shadow)] active:scale-95">
            시작!
          </button>
          <p className="text-sm text-[var(--ink-faint)]">소리가 나와요. 소리를 켜 주세요 🔊</p>
        </div>
      )}

      {phase === "loading" && <p className="py-12 text-center text-[var(--ink-faint)]">자룡이가 문제를 꺼내고 있어요…</p>}

      {phase === "break" && pending && (
        <div className="flex justify-center pt-6">
          <button type="button" onClick={() => showItem(pending)} className="rounded-3xl bg-[var(--prime)] px-10 py-5 font-display text-2xl font-bold text-[var(--surface)] shadow-[var(--shadow)] active:scale-95">
            계속하기
          </button>
        </div>
      )}

      {phase === "item" && item && (
        <div key={current?.idx} className="flex flex-col items-center gap-7">
          {item.scene && (
            <div className="flex min-h-[120px] w-full items-center justify-center rounded-3xl bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
              <Scene scene={item.scene} onTaps={(n) => (taps.current = Math.max(taps.current, n))} />
            </div>
          )}
          {!item.scene && voiceMode === "voice" && (
            <button type="button" onClick={() => talk(item.say)} className="rounded-3xl bg-[var(--surface)] px-8 py-6 text-5xl shadow-[var(--shadow)]" aria-label="이야기 다시 듣기">
              👂
            </button>
          )}

          {item.choices ? (
            <ChoicePad choices={item.choices} scene={item.scene} disabled={busy} onPick={(v) => submit({ given: v, refused: false }, pick(CHEERS))} />
          ) : (
            <NumberPad disabled={busy} onSubmit={(v) => submit({ given: v, refused: false }, pick(CHEERS))} />
          )}

          <div className="flex gap-3">
            <button type="button" disabled={busy} onClick={() => submit({ given: null, refused: false }, SKIP_SAY)} className="rounded-full border-2 border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-base font-semibold text-[var(--ink-soft)] disabled:opacity-50">
              🤔 모르겠어
            </button>
            <button type="button" disabled={busy} onClick={() => submit({ given: null, refused: true }, REFUSE_SAY)} className="rounded-full border-2 border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-base font-semibold text-[var(--ink-faint)] disabled:opacity-50">
              그만할래
            </button>
          </div>
        </div>
      )}

      {phase === "done" && (
        <div className="flex flex-col items-center gap-6 pt-4">
          <div className="text-5xl tracking-widest" aria-label="별 다섯 개">
            ⭐⭐⭐⭐⭐
          </div>
          {childId && <AttendNudge childId={childId} />}
          <Link href={homeHref} className="rounded-3xl bg-[var(--prime)] px-10 py-4 font-display text-xl font-bold text-[var(--surface)] shadow-[var(--shadow)]">
            처음으로
          </Link>
          <p className="break-keep text-center text-sm text-[var(--ink-faint)]">{doneNote}</p>
        </div>
      )}

      {phase === "error" && (
        <div className="flex flex-col items-center gap-4 pt-6 text-center">
          <p className="text-[var(--redpen)]">{error}</p>
          <button type="button" onClick={begin} className="rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-6 py-3 font-semibold">
            다시 해 보기
          </button>
        </div>
      )}
    </div>
  );
}
