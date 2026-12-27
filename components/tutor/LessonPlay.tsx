"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AttendNudge } from "@/components/attend/AttendNudge";
import { Jaryong, type Mood } from "@/components/hanja/Jaryong";
import { speak, stopSpeaking } from "@/lib/hanja/speech";
import { tutorSpeech } from "@/lib/math/say";
import { beatLine, BONUS_NO, BONUS_YES, isItemBeat, type Beat, type BeatInput, type DoubtPart } from "@/lib/tutor/lesson";
import type { AskReply, LessonStart, StepReply } from "@/app/tutor/lesson-actions";
import type { ItemView } from "@/lib/tutor/quiz";
import type { Scene as SceneData } from "@/lib/tutor/diagnosis";
import { Scene } from "./Scene";
import { ChoicePad, NumberPad } from "./AnswerPad";
import { REST_ASK, RESUME_HELLO } from "@/lib/tutor/feelings";

/**
 * 수업 화면 (대본 재생과 문제, AI 없음). 판정·힌트·진행 위치는 서버가 정하고, 화면은 돌려받은 말을 하고 다음 단계를 보여 준다.
 * 문제 칸(복습·빠른 확인·혼자 해 보기)은 서버가 보내 준 지금 문제(정답 없음)를 그린다.
 * 음성 중심 모드는 글을 숨기고 '다시 듣기'만, 글 모드는 자룡이 말을 글로도 보여 준다 (아이가 바꿀 수 있다).
 * 지쳐 보이면(서버가 판단) 또는 아이가 '그만할래'를 누르면 쉬기를 묻는다: '조금 더 할래' / '오늘은 그만할래'.
 */

export type LessonApi = {
  start: () => Promise<LessonStart>;
  step: (lessonId: string, at: number, key: string, input: BeatInput) => Promise<StepReply>;
  rest: (lessonId: string, choice: "more" | "stop") => Promise<StepReply>;
  /** 글 모드에서 자룡이에게 말하기 (없으면 말하기 칸을 보이지 않는다) */
  ask?: (lessonId: string, text: string) => Promise<AskReply>;
};

type Phase = "intro" | "loading" | "beat" | "rest" | "done" | "error";
type Ready = Extract<LessonStart, { ok: true }>;

const BIG = "rounded-3xl bg-[var(--prime)] px-10 py-5 font-display text-2xl font-bold text-[var(--surface)] shadow-[var(--shadow)] active:scale-95 disabled:opacity-50";
const SOFT = "rounded-full border-2 border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-base font-semibold text-[var(--ink-soft)] disabled:opacity-50";

const THINKING = "음, 어디 보자…";

/** 세기 그림이면 눌러 센 수를 '다 셌어'로 낸다 */
function countsByTap(scene: SceneData | null): boolean {
  return scene?.kind === "objects";
}

export function LessonPlay({ name, voiceMode, api, homeHref, childId }: { name: string; voiceMode: "voice" | "text"; api: LessonApi; homeHref: string; childId?: string }) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [lesson, setLesson] = useState<Ready | null>(null);
  const [at, setAt] = useState(0);
  const [part, setPart] = useState<DoubtPart | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [message, setMessage] = useState(`${name}, 자룡이랑 수업할 준비 됐어?`);
  const [mood, setMood] = useState<Mood>("idle");
  const [talking, setTalking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showText, setShowText] = useState(voiceMode === "text");
  const [error, setError] = useState<string | null>(null);
  const [taps, setTaps] = useState(0);
  const [item, setItem] = useState<ItemView | null>(null);
  const [stars, setStars] = useState(3);
  const [passed, setPassed] = useState<boolean | null>(null);
  const [paused, setPaused] = useState(false);
  /** 끝났을 때 도전 도장 수 (도전 문제를 풀지 않았으면 null) */
  const [stamps, setStamps] = useState<number | null>(null);
  /** 다시 해 봐도 되는 오류인지 (시간이 다 됨·할 것 없음은 아니다) */
  const [retryable, setRetryable] = useState(true);
  const [chat, setChat] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  /** 끝 인사를 바꿀 때 (시간이 됨·그만함) */
  const byeOverride = useRef<string | null>(null);

  const readyAt = useRef(0);

  const safety = useRef<number | undefined>(undefined);
  const thinking = useRef<number | undefined>(undefined);

  /**
   * 자룡이가 말한다. 말이 끝나면 onEnd. 음성이 끝났다는 신호가 오지 않는 기기도 있어서,
   * 말 길이만큼(글자당 0.22초 + 1.5초) 기다려도 신호가 없으면 그냥 넘어간다 (onEnd는 한 번만).
   */
  const talk = useCallback((text: string, onEnd?: () => void) => {
    window.clearTimeout(safety.current);
    setMessage(text);
    let called = false;
    const finish = () => {
      if (called) return;
      called = true;
      window.clearTimeout(safety.current);
      setTalking(false);
      onEnd?.();
    };
    if (!text) {
      finish();
      return;
    }
    const speech = tutorSpeech(text);
    if (onEnd) safety.current = window.setTimeout(finish, 1500 + speech.length * 220);
    speak(speech, { onStart: () => setTalking(true), onEnd: finish });
  }, []);

  useEffect(
    () => () => {
      window.clearTimeout(safety.current);
      window.clearTimeout(thinking.current);
      stopSpeaking();
    },
    [],
  );

  const beat = lesson && at < lesson.beats.length ? lesson.beats[at] : null;

  /** 단계 보여 주기: 자룡이가 말하고, 말이 끝난 때부터 시간을 잰다 */
  const present = useCallback(
    (l: Ready, nextAt: number, nextPart: DoubtPart | null, nextItem: ItemView | null, lead = "") => {
      setAt(nextAt);
      setPart(nextPart);
      setItem(nextItem);
      setTaps(0);
      setAttempt((a) => a + 1);
      setBusy(false);
      setMood("idle");
      if (nextAt >= l.beats.length) {
        setPhase("done");
        setMood("happy");
        talk(byeOverride.current ?? l.bye);
        return;
      }
      setPhase("beat");
      readyAt.current = Date.now();
      const say = beatLine(l.beats[nextAt], nextPart, nextItem?.say ?? null);
      talk(lead ? `${lead} ${say}` : say, () => (readyAt.current = Date.now()));
    },
    [talk],
  );

  async function begin() {
    setPhase("loading");
    const res = await api.start();
    if (!res.ok) {
      setError(res.error);
      setRetryable(!res.reason);
      setPhase("error");
      // 시간이 다 됐으면 자룡이가 직접 말한다
      if (res.reason === "time_up") talk(res.error);
      return;
    }
    setLesson(res);
    present(res, res.at, res.part, res.item, res.resumed ? RESUME_HELLO : "");
  }

  /** 글 모드: 자룡이에게 말하기. 답을 들은 뒤 말풍선은 지금 문제로 돌아간다 */
  async function sendChat() {
    const text = chat.trim();
    if (!lesson || !api.ask || !text || chatBusy) return;
    setChatBusy(true);
    const before = message;
    const reply = await api.ask(lesson.lessonId, text);
    setChatBusy(false);
    if (!reply.ok) return;
    setChat("");
    stopSpeaking();
    talk(reply.line, () => window.setTimeout(() => setMessage(before), 2500));
  }

  /** 끝났으면 끝 인사·별을 정해 둔다 */
  function noteDone(reply: Extract<StepReply, { ok: true }>) {
    if (!reply.done) return;
    setStars(reply.stars ?? 3);
    setPassed(reply.passed);
    setPaused(reply.paused);
    setStamps(reply.stamps);
    byeOverride.current = reply.bye;
  }

  /** '그만할래': 쉬기를 묻는다 */
  function askRest() {
    if (!lesson || busy) return;
    stopSpeaking();
    setPhase("rest");
    setMood("idle");
    talk(`${lesson.tired} ${REST_ASK}`);
  }

  async function chooseRest(choice: "more" | "stop") {
    if (!lesson || busy) return;
    setBusy(true);
    stopSpeaking();
    const reply = await api.rest(lesson.lessonId, choice);
    if (!reply.ok) {
      setError(reply.error);
      setPhase("error");
      return;
    }
    noteDone(reply);
    const go = () => present(lesson, reply.at, reply.part, reply.item);
    if (reply.line) talk(reply.line, () => window.setTimeout(go, 300));
    else go();
  }

  async function send(given: string | null) {
    if (!lesson || !beat || busy) return;
    setBusy(true);
    stopSpeaking();
    const input: BeatInput = { given, seconds: Math.max(0, (Date.now() - readyAt.current) / 1000), taps };
    const key = isItemBeat(beat) ? `${beat.key}#${item?.idx ?? -1}` : beat.key;
    // 대답이 늦어지면(AI 힌트, 느린 인터넷) 자룡이가 생각하는 중이라고 알려 준다
    window.clearTimeout(thinking.current);
    thinking.current = window.setTimeout(() => {
      setMessage(THINKING);
      speak(THINKING);
    }, 900);
    const reply = await api.step(lesson.lessonId, at, key, input);
    window.clearTimeout(thinking.current);
    if (!reply.ok) {
      // 다른 곳에서 이미 넘어갔으면 서버 위치로 맞춘다
      if (reply.error === "stale" && reply.at !== undefined) {
        present(lesson, reply.at, reply.part ?? null, reply.item ?? null);
        return;
      }
      setError(reply.error);
      setPhase("error");
      return;
    }
    const good = reply.result === "right" || reply.result === "ask_count";
    setMood(good ? "happy" : "idle");
    noteDone(reply);
    const moveOn = () => {
      if (reply.rest) {
        // 쉬기를 물었다: 고를 때까지 기다린다 (자리는 서버가 그대로 두었다)
        setAt(reply.at);
        setPart(reply.part);
        setItem(reply.item);
        setBusy(false);
        setMood("idle");
        setPhase("rest");
        return;
      }
      if (reply.at !== at || reply.part !== part || (reply.item?.idx ?? null) !== (item?.idx ?? null)) present(lesson, reply.at, reply.part, reply.item);
      else {
        // 같은 단계 다시: 그림을 새로 그리고(누른 표시 지우기) 시간을 다시 잰다
        setAttempt((a) => a + 1);
        setTaps(0);
        setBusy(false);
        setMood("idle");
        readyAt.current = Date.now();
      }
    };
    if (reply.line) talk(reply.line, () => window.setTimeout(moveOn, 400));
    else moveOn();
  }

  const shownMood: Mood = talking && mood === "idle" ? "talk" : mood;
  const total = lesson?.beats.length ?? 0;

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-page flex-col gap-6 px-4 sm:px-6 pb-16 pt-6">
      <div className="flex items-center justify-between gap-3">
        <Link href={homeHref} onClick={() => stopSpeaking()} className="text-sm text-[var(--ink-faint)] hover:underline">
          ← 나가기
        </Link>
        {lesson && phase === "beat" && (
          <div className="flex flex-wrap gap-1.5" aria-label={`${total}단계 중 ${at + 1}단계`}>
            {lesson.beats.map((b, i) => (
              <span key={b.key} className={`h-2.5 w-2.5 rounded-full ${i < at ? "bg-[#E2B53A]" : i === at ? "bg-[var(--prime)]" : "bg-[var(--border)]"}`} />
            ))}
          </div>
        )}
        <div className="flex items-center gap-2">
          {phase === "beat" && (
            <button type="button" disabled={busy} onClick={askRest} className="rounded-full border border-[var(--border)] px-3 py-1 text-xs text-[var(--ink-soft)] disabled:opacity-50">
              그만할래
            </button>
          )}
          <button type="button" onClick={() => setShowText((v) => !v)} className="rounded-full border border-[var(--border)] px-3 py-1 text-xs text-[var(--ink-soft)]">
            {showText ? "🔊 소리만" : "가 글도 보기"}
          </button>
        </div>
      </div>

      {lesson?.preview && <p className="rounded-lg bg-[#FFF3C4] px-3 py-2 text-center text-xs text-[#7A5B00]">관리자 미리보기: 이 수업은 진도와 보고서에 쓰지 않아요.</p>}

      {/* 자룡이와 말풍선 */}
      <div className="flex items-end gap-3">
        <button type="button" onClick={() => talk(message)} aria-label="자룡이 말 다시 듣기" className="shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--prime)]">
          <Jaryong mood={shownMood} size={phase === "beat" || phase === "rest" ? 96 : 140} />
        </button>
        <div
          aria-live="polite"
          className="relative mb-4 min-w-0 flex-1 break-keep rounded-2xl rounded-bl-sm border-2 border-[#E2B53A] bg-[var(--surface)] px-4 py-3 text-[18px] font-medium leading-snug text-[var(--ink)] shadow-[var(--shadow)]"
        >
          {(phase === "beat" || phase === "rest") && !showText ? (
            <button type="button" onClick={() => talk(message)} className="flex items-center gap-2 text-[var(--composite)]">
              🔊 <span className="text-[var(--ink-soft)]">다시 듣기</span>
            </button>
          ) : (
            message
          )}
        </div>
      </div>

      {phase === "intro" && (
        <div className="flex flex-col items-center gap-4 pt-6">
          <button type="button" onClick={begin} className={BIG}>
            수업 시작!
          </button>
          <p className="text-sm text-[var(--ink-faint)]">소리가 나와요. 소리를 켜 주세요 🔊</p>
        </div>
      )}

      {phase === "loading" && <p className="py-12 text-center text-[var(--ink-faint)]">자룡이가 수업을 준비하고 있어요…</p>}

      {phase === "beat" && beat && isItemBeat(beat) && item && <ItemBeatView key={`${at}-${item.idx}-${attempt}`} item={item} busy={busy} onTaps={setTaps} send={send} />}
      {phase === "beat" && beat && !isItemBeat(beat) && <BeatView key={`${at}-${part}-${attempt}`} beat={beat} part={part} busy={busy} onTaps={setTaps} taps={taps} send={send} />}

      {phase === "beat" && showText && api.ask && (
        <form
          className="mx-auto flex w-full max-w-[520px] items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void sendChat();
          }}
        >
          <input
            value={chat}
            onChange={(e) => setChat(e.target.value)}
            maxLength={100}
            placeholder="자룡이에게 말하기 💬"
            aria-label="자룡이에게 말하기"
            className="min-w-0 flex-1 rounded-full border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-base text-[var(--ink)]"
          />
          <button type="submit" disabled={chatBusy || !chat.trim()} className={SOFT}>
            {chatBusy ? "…" : "말하기"}
          </button>
        </form>
      )}

      {phase === "rest" && (
        <div className="flex flex-col items-center gap-4 pt-6">
          <button type="button" disabled={busy} onClick={() => chooseRest("more")} className={BIG}>
            조금 더 할래 💪
          </button>
          <button type="button" disabled={busy} onClick={() => chooseRest("stop")} className="rounded-3xl border-2 border-[var(--border)] bg-[var(--surface)] px-8 py-4 font-display text-xl font-bold text-[var(--ink-soft)] disabled:opacity-50">
            오늘은 그만할래 🌙
          </button>
        </div>
      )}

      {phase === "done" && (
        <div className="flex flex-col items-center gap-6 pt-4">
          {paused ? (
            <>
              <div className="text-5xl" aria-label="오늘은 여기까지">
                🌙
              </div>
              <p className="text-base font-semibold text-[var(--ink-soft)]">오늘은 여기까지! 다음에 이어서 해요.</p>
            </>
          ) : (
            <div className="text-5xl tracking-widest" aria-label={`별 ${stars}개`}>
              {"⭐".repeat(stars)}
            </div>
          )}
          {!paused && passed !== null && <p className="text-base font-semibold text-[var(--ink-soft)]">{passed ? "오늘 목표를 해냈어요!" : "끝까지 열심히 했어요! 다음에 또 해 봐요."}</p>}
          {!paused && stamps !== null && (
            <p className="rounded-full bg-[#E8F1FF] px-4 py-1.5 text-base font-semibold text-[#1F4E8C]">
              {stamps > 0 ? `🏔️ 도전 도장 ${stamps}개!` : "🏔️ 어려운 문제에 끝까지 도전했어요!"}
            </p>
          )}
          {childId && <AttendNudge childId={childId} />}
          <Link href={homeHref} onClick={() => stopSpeaking()} className="rounded-3xl bg-[var(--prime)] px-10 py-4 font-display text-xl font-bold text-[var(--surface)] shadow-[var(--shadow)]">
            처음으로
          </Link>
        </div>
      )}

      {phase === "error" && (
        <div className="flex flex-col items-center gap-4 pt-6 text-center">
          <p className="break-keep text-[var(--ink-soft)]">{error}</p>
          <div className="flex gap-3">
            {retryable && (
              <button type="button" onClick={begin} className="rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-6 py-3 font-semibold">
                다시 해 보기
              </button>
            )}
            <Link href={homeHref} className="rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-6 py-3 font-semibold">
              처음으로
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

const PURPOSE_LABEL: Record<ItemView["purpose"], string> = {
  review: "지난번에 배운 것 🔁",
  verify: "이것도 알까? 🔍",
  quiz: "혼자 해 보기 ✏️",
  retry: "한 번 더 ✏️",
  challenge: "도전 문제 🏔️",
};

/** 문제 칸: 서버가 보낸 문제(정답 없음)의 그림과 답하는 곳. 세기 그림은 눌러 볼 수 있고(하나씩 셈 기록), 답은 숫자판·보기로 */
function ItemBeatView({ item, busy, onTaps, send }: { item: ItemView; busy: boolean; onTaps: (n: number) => void; send: (given: string | null) => void }) {
  return (
    <div className="flex flex-col items-center gap-7">
      <p className="rounded-full bg-[#FFF3C4] px-4 py-1 text-sm font-semibold text-[#7A5B00]">{PURPOSE_LABEL[item.purpose]}</p>
      {item.scene && item.scene.kind !== "shapes" && (
        <div className="flex min-h-[120px] w-full items-center justify-center rounded-3xl bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
          <Scene scene={item.scene} onTaps={onTaps} />
        </div>
      )}
      {item.choices ? <ChoicePad choices={item.choices} scene={item.scene} disabled={busy} onPick={(v) => send(v)} /> : <NumberPad disabled={busy} onSubmit={(v) => send(v)} />}
      <button type="button" disabled={busy} onClick={() => send(null)} className={SOFT}>
        🤔 모르겠어
      </button>
    </div>
  );
}

/** 한 단계의 그림과 답하는 곳 */
function BeatView({
  beat,
  part,
  busy,
  taps,
  onTaps,
  send,
}: {
  beat: Exclude<Beat, { kind: "items" | "quiz" | "bonus" }>;
  part: DoubtPart | null;
  busy: boolean;
  taps: number;
  onTaps: (n: number) => void;
  send: (given: string | null) => void;
}) {
  const scene = beat.kind === "goal" || beat.kind === "think" || beat.kind === "other_ways" || beat.kind === "bonus_ask" ? null : beat.scene;
  const next = (
    <button type="button" disabled={busy} onClick={() => send(null)} className={BIG}>
      {beat.kind === "goal" ? "좋아!" : "다음"}
    </button>
  );
  const dontKnow = (
    <button type="button" disabled={busy} onClick={() => send(null)} className={SOFT}>
      🤔 모르겠어
    </button>
  );
  const doneCounting = (
    <button type="button" disabled={busy || taps === 0} onClick={() => send(String(taps))} className={BIG}>
      다 셌어
    </button>
  );
  /** 숫자로 답하기: 세기 그림이면 눌러 세고 '다 셌어', 아니면 숫자판 */
  const countAnswer = countsByTap(scene) ? doneCounting : <NumberPad disabled={busy} onSubmit={(v) => send(v)} />;

  let answer: React.ReactNode;
  switch (beat.kind) {
    case "goal":
    case "story":
      answer = next;
      break;
    case "step": {
      const s = beat.step;
      if (s.action === "watch") answer = next;
      else if (s.action === "choose") answer = <ChoicePad choices={s.choices} scene={scene} disabled={busy} onPick={(v) => send(v)} />;
      else if (s.action === "tap_count") answer = countAnswer;
      else answer = <NumberPad disabled={busy} onSubmit={(v) => send(v)} />;
      break;
    }
    case "think":
      answer = (
        <div className="flex w-full flex-col items-center gap-4">
          <ChoicePad choices={beat.think.choices.map((c) => c.label)} scene={null} disabled={busy} onPick={(v) => send(v)} />
          <p className="break-keep text-center text-sm text-[var(--ink-faint)]">{beat.think.sentenceFrame}</p>
        </div>
      );
      break;
    case "other_ways":
      answer = <ChoicePad choices={[...beat.ways.map((w) => w.name), "잘 모르겠어"]} scene={null} disabled={busy} onPick={(v) => send(v === "잘 모르겠어" ? null : v)} />;
      break;
    case "doubt":
      answer = part === "count" ? countAnswer : <ChoicePad choices={["맞아", "틀려"]} scene={scene} disabled={busy} onPick={(v) => send(v)} />;
      break;
    case "closing":
      answer = /^\d+$/.test(beat.closing.answer.trim()) ? countAnswer : next;
      break;
    case "bonus_ask":
      answer = (
        <div className="flex flex-col items-center gap-4">
          <button type="button" disabled={busy} onClick={() => send(BONUS_YES)} className={BIG}>
            {BONUS_YES} 🏔️
          </button>
          <button type="button" disabled={busy} onClick={() => send(BONUS_NO)} className="rounded-3xl border-2 border-[var(--border)] bg-[var(--surface)] px-8 py-4 font-display text-xl font-bold text-[var(--ink-soft)] disabled:opacity-50">
            {BONUS_NO}
          </button>
        </div>
      );
      break;
  }

  const askable = !(beat.kind === "goal" || beat.kind === "story" || (beat.kind === "step" && beat.step.action === "watch") || beat.kind === "other_ways" || beat.kind === "bonus_ask");

  return (
    <div className="flex flex-col items-center gap-7">
      {beat.kind === "doubt" && part !== "count" && <p className="rounded-full bg-[#FFF3C4] px-4 py-1 text-sm font-semibold text-[#7A5B00]">자룡이 말이 맞을까? 🤔</p>}
      {scene && scene.kind !== "shapes" && (
        <div className="flex min-h-[120px] w-full items-center justify-center rounded-3xl bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
          <Scene scene={scene} onTaps={onTaps} />
        </div>
      )}
      {answer}
      {askable && beat.kind !== "think" && dontKnow}
    </div>
  );
}
