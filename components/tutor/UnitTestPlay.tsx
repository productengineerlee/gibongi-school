"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AttendNudge } from "@/components/attend/AttendNudge";
import { Jaryong, type Mood } from "@/components/hanja/Jaryong";
import { speak, stopSpeaking } from "@/lib/hanja/speech";
import { tutorSpeech } from "@/lib/math/say";
import type { UnitAnswerInput, UnitClientItem, UnitTestStep } from "@/app/tutor/unit-test-actions";
import { Scene } from "./Scene";
import { ChoicePad, NumberPad } from "./AnswerPad";

export type UnitTestApi = {
  start: () => Promise<UnitTestStep>;
  answer: (testId: string, idx: number, input: UnitAnswerInput) => Promise<UnitTestStep>;
  stop: (testId: string) => Promise<{ ok: boolean }>;
};

type Phase = "intro" | "loading" | "item" | "done" | "stopped" | "error";

const IDLE_HINT = "천천히 생각해도 괜찮아. 모르면 '모르겠어'를 눌러도 돼.";

/**
 * 단원 평가 놀이. 맞고 틀림은 문제마다 말하지 않는다 (처음 못 맞히면 '다시 보기' 한 번).
 * 채점·진도 반영은 서버(unit-test-actions)가 한다.
 */
export function UnitTestPlay({ name, voiceMode, api, homeHref, childId }: { name: string; voiceMode: "voice" | "text"; api: UnitTestApi; homeHref: string; childId?: string }) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [testId, setTestId] = useState<string | null>(null);
  const [title, setTitle] = useState<string | null>(null);
  const [current, setCurrent] = useState<UnitClientItem | null>(null);
  const [retry, setRetry] = useState(false);
  const [passed, setPassed] = useState(false);
  const [message, setMessage] = useState(`${name}, 오늘은 배운 걸 모아서 단원 놀이를 해 볼까? 천천히 해도 괜찮아!`);
  const [mood, setMood] = useState<Mood>("idle");
  const [talking, setTalking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    (ci: UnitClientItem, again: boolean, lead: string | null) => {
      window.clearTimeout(idleTimer.current);
      setCurrent(ci);
      setRetry(again);
      setPhase("item");
      setBusy(false);
      taps.current = 0;
      readyAt.current = Date.now();
      const say = again && lead ? lead : ci.item.say;
      talk(say, () => {
        readyAt.current = Date.now();
        idleTimer.current = window.setTimeout(() => talk(IDLE_HINT), 30_000);
      });
    },
    [talk],
  );

  const handle = useCallback(
    (step: UnitTestStep) => {
      if (!step.ok) {
        setError(step.error);
        setPhase("error");
        return;
      }
      setTestId(step.testId);
      setTitle(step.title);
      if (step.done || !step.next) {
        setPhase("done");
        setPassed(Boolean(step.passed));
        setMood("happy");
        talk(step.line ?? `${name}, 단원 놀이 끝! 정말 잘했어.`);
        return;
      }
      showItem(step.next, step.retry, step.line);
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
    handle(await api.start());
  }

  async function submit(given: string | null) {
    if (!current || !testId || busy) return;
    window.clearTimeout(idleTimer.current);
    setBusy(true);
    const seconds = Math.max(0, (Date.now() - readyAt.current) / 1000);
    const countedOneByOne = current.item.format === "count" && taps.current >= 2;
    const step = await api.answer(testId, current.idx, { given, seconds, countedOneByOne });
    if (step.ok && !step.done && step.next && !step.retry && step.line) {
      // 다음 문제로 넘어갈 때: 맞고 틀림 없이 같은 결의 말을 하고 잠깐 쉰다
      setMood("happy");
      talk(step.line);
      await new Promise((r) => setTimeout(r, 1200));
      setMood("idle");
      showItem(step.next, false, null);
      return;
    }
    handle(step);
  }

  async function quit() {
    if (!testId) return;
    window.clearTimeout(idleTimer.current);
    setBusy(true);
    await api.stop(testId);
    setPhase("stopped");
    setMood("happy");
    talk("알았어! 오늘은 여기까지 하자. 다음에 또 같이 해 보자.");
  }

  const item = current?.item;
  const shownMood: Mood = talking && mood === "idle" ? "talk" : mood;

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-page flex-col gap-6 px-4 sm:px-6 pb-16 pt-6">
      <div className="flex items-center justify-between">
        <Link href={homeHref} className="text-sm text-[var(--ink-faint)] hover:underline">
          ← 나가기
        </Link>
        {current && phase === "item" && (
          <div className="flex gap-1.5" aria-label={`${current.total}문제 중 ${current.answered + 1}번째`}>
            {Array.from({ length: current.total }, (_, i) => (
              <span key={i} className={`h-2.5 w-2.5 rounded-full ${i < current.answered ? "bg-[#E2B53A]" : i === current.answered ? "bg-[var(--prime)]" : "bg-[var(--border)]"}`} />
            ))}
          </div>
        )}
      </div>

      {title && phase !== "intro" && <p className="text-center font-display text-sm font-bold tracking-wide text-[var(--composite)]">단원 놀이 · {title}</p>}

      <div className="flex items-end gap-3">
        <button
          type="button"
          onClick={() => talk(phase === "item" && item && !retry ? item.say : message)}
          aria-label="자룡이 말 다시 듣기"
          className="shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--prime)]"
        >
          <Jaryong mood={shownMood} size={phase === "item" ? 96 : 140} />
        </button>
        <div
          aria-live="polite"
          className="relative mb-4 break-keep rounded-2xl rounded-bl-sm border-2 border-[#E2B53A] bg-[var(--surface)] px-4 py-3 text-[18px] font-medium leading-snug text-[var(--ink)] shadow-[var(--shadow)]"
        >
          {phase === "item" && item && !retry ? (
            voiceMode === "voice" ? (
              <button type="button" onClick={() => talk(item.say)} className="flex items-center gap-2 text-[var(--composite)]">
                🔊 <span className="text-[var(--ink-soft)]">다시 듣기</span>
              </button>
            ) : (
              item.text
            )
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

      {phase === "item" && item && (
        <div key={`${current?.idx}-${retry}`} className="flex flex-col items-center gap-7">
          {retry && (
            <button type="button" onClick={() => talk(item.say)} className="rounded-full bg-[var(--surface-soft)] px-4 py-2 text-sm text-[var(--ink-soft)]">
              🔊 문제 다시 듣기 {voiceMode === "text" && <span className="ml-1 text-[var(--ink)]">— {item.text}</span>}
            </button>
          )}
          {item.scene && (
            <div className="flex min-h-[120px] w-full items-center justify-center rounded-3xl bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
              <Scene scene={item.scene} onTaps={(n) => (taps.current = Math.max(taps.current, n))} />
            </div>
          )}
          {!item.scene && voiceMode === "voice" && !retry && (
            <button type="button" onClick={() => talk(item.say)} className="rounded-3xl bg-[var(--surface)] px-8 py-6 text-5xl shadow-[var(--shadow)]" aria-label="이야기 다시 듣기">
              👂
            </button>
          )}

          {item.choices ? <ChoicePad choices={item.choices} scene={item.scene} disabled={busy} onPick={(v) => submit(v)} /> : <NumberPad disabled={busy} onSubmit={(v) => submit(v)} />}

          <div className="flex gap-3">
            <button type="button" disabled={busy} onClick={() => submit(null)} className="rounded-full border-2 border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-base font-semibold text-[var(--ink-soft)] disabled:opacity-50">
              🤔 모르겠어
            </button>
            <button type="button" disabled={busy} onClick={quit} className="rounded-full border-2 border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-base font-semibold text-[var(--ink-faint)] disabled:opacity-50">
              그만할래
            </button>
          </div>
        </div>
      )}

      {(phase === "done" || phase === "stopped") && (
        <div className="flex flex-col items-center gap-6 pt-4">
          {phase === "done" && (
            <div className="text-5xl" aria-label={passed ? "별 도장" : "엄지 척"}>
              {passed ? "🌟" : "👍"}
            </div>
          )}
          {phase === "done" && childId && <AttendNudge childId={childId} />}
          <Link href={homeHref} className="rounded-3xl bg-[var(--prime)] px-10 py-4 font-display text-xl font-bold text-[var(--surface)] shadow-[var(--shadow)]">
            처음으로
          </Link>
          {phase === "done" && <p className="text-sm text-[var(--ink-faint)]">부모님은 &lsquo;부모님 화면&rsquo;에서 단원 결과를 볼 수 있어요.</p>}
        </div>
      )}

      {phase === "error" && (
        <div className="flex flex-col items-center gap-4 pt-6 text-center">
          <p className="break-keep text-[var(--redpen)]">{error}</p>
          <Link href={homeHref} className="rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-6 py-3 font-semibold">
            자룡이 홈으로
          </Link>
        </div>
      )}
    </div>
  );
}
