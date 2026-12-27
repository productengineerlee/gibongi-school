"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Jaryong, type Mood } from "@/components/hanja/Jaryong";
import { speak, stopSpeaking } from "@/lib/hanja/speech";
import { chunks, toSpeech } from "@/lib/math/say";
import { playCorrect } from "@/lib/sound";
import { Rich } from "./Rich";

/** 수와 식을 또박또박: 조금 천천히, 음높이는 거의 그대로 (많이 올리면 기기 음성이 갈라지고 끊겨 들린다) */
const TONE = { rate: 0.92, pitch: 1.05 };
/** 앞말을 멈추자마자 이어 말하면 첫소리가 잘리는 브라우저가 있어 잠깐 쉰다 */
const BREATH = 120;

/** 소리 끄기: 이 기기에만 기억한다 */
const KEY = "math-voice-off";
const EVENT = "math-voice";
/** 저장소를 못 쓰는 기기에서도 화면이 열려 있는 동안은 기억한다 */
let offNow: boolean | null = null;
function isOff() {
  if (offNow !== null) return offNow;
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
function setOff(off: boolean) {
  offNow = off;
  try {
    if (off) window.localStorage.setItem(KEY, "1");
    else window.localStorage.removeItem(KEY);
  } catch {
    // 이 화면에서만 기억한다
  }
  window.dispatchEvent(new Event(EVENT));
}
function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

/**
 * 1~2학년에게 읽어 주는 자룡이의 목소리와 표정. enabled가 거짓이면(3학년부터) 아무 일도 하지 않는다.
 * auto(이미 toSpeech를 거친 말)는 autoKey가 바뀔 때마다 한 번 읽는다.
 */
export function useMathVoice(enabled: boolean, auto: string, autoKey: unknown) {
  const off = useSyncExternalStore(subscribe, isOff, () => false);
  const [mood, setMood] = useState<Mood>("idle");
  const [talking, setTalking] = useState(false);
  /** 말할 때마다 커진다. 앞선 말이 뒤늦게 끝났다고 알려 와도 무시하려고 쓴다. */
  const turn = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  function stop() {
    turn.current++;
    window.clearTimeout(timer.current);
    stopSpeaking();
    setTalking(false);
    setMood("idle");
  }

  /** 이미 풀어 쓴 말을 읽는다 */
  function run(speech: string) {
    if (!enabled || isOff()) return;
    const mine = ++turn.current;
    window.clearTimeout(timer.current);
    stopSpeaking();
    const list = chunks(speech);
    const step = (i: number) => {
      if (mine !== turn.current) return;
      if (i >= list.length) {
        setTalking(false);
        setMood("idle");
        return;
      }
      speak(list[i], { onStart: () => mine === turn.current && setTalking(true), onEnd: () => step(i + 1) }, TONE);
    };
    timer.current = window.setTimeout(() => step(0), BREATH);
  }

  function say(text: string, nextMood: Mood = "idle") {
    if (!enabled) return;
    setMood(nextMood);
    run(toSpeech(text));
  }

  /** 딩동댕을 먼저 들려주고 칭찬한다 */
  function cheer(text: string) {
    if (!enabled) return;
    stop();
    setMood("happy");
    if (isOff()) return;
    playCorrect();
    const mine = turn.current;
    timer.current = window.setTimeout(() => mine === turn.current && run(toSpeech(text)), 1000);
  }

  const runRef = useRef(run);
  useEffect(() => {
    runRef.current = run;
  });

  useEffect(() => {
    if (!enabled) return;
    const read = () => runRef.current(auto);
    // 브라우저는 화면을 한 번 누른 뒤에만 소리를 내 준다. 아직이면 첫 터치 때 읽는다.
    const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
    const waiting = activation !== undefined && !activation.hasBeenActive;
    // 그 터치가 '다시 듣기'나 답 고르기였으면 그 말이 이미 시작됐으니 겹쳐 읽지 않는다.
    const before = turn.current;
    const first = () => turn.current === before && read();
    if (waiting) window.addEventListener("click", first, { once: true });
    else read();
    const [counter, delay] = [turn, timer];
    return () => {
      window.removeEventListener("click", first);
      counter.current++;
      window.clearTimeout(delay.current);
      stopSpeaking();
      setTalking(false);
      setMood("idle");
    };
    // auto는 autoKey와 함께 바뀐다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, autoKey]);

  return {
    off,
    mood: talking && mood === "idle" ? ("talk" as const) : mood,
    say,
    cheer,
    stop,
    /** 자룡이를 눌러 다시 듣기 */
    again: () => run(auto),
    toggle: () => {
      if (!off) stop();
      setOff(!off);
    },
  };
}
export type MathVoice = ReturnType<typeof useMathVoice>;

/** 자룡이와 문제 글. 자룡이를 누르면 다시 읽어 준다. */
export function TutorSays({ voice, children }: { voice: MathVoice; children: string }) {
  return (
    <div className="flex items-center gap-3">
      <button type="button" onClick={voice.again} disabled={voice.off} aria-label="자룡이가 다시 읽어 주기" className="shrink-0 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[var(--prime)]">
        <Jaryong mood={voice.mood} size={72} />
      </button>
      <p className="min-w-0 flex-1 break-keep rounded-2xl rounded-bl-sm border-2 border-[#E2B53A] px-4 py-3 text-[19px] font-bold leading-[1.7] text-[var(--ink)]">
        <Rich>{children}</Rich>
      </p>
    </div>
  );
}

const pill = "rounded-full border-2 border-[var(--border)] px-3.5 py-2 text-sm font-bold text-[var(--ink)] hover:border-[var(--prime)]";

/** 다시 듣기·소리 끄기 */
export function VoiceButtons({ voice, children }: { voice: MathVoice; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap gap-2">
      {!voice.off && (
        <button type="button" onClick={voice.again} className={pill}>
          🔊 다시 듣기
        </button>
      )}
      {!voice.off && children}
      <button type="button" onClick={voice.toggle} className={pill}>
        {voice.off ? "🔇 소리 켜기" : "🔇 소리 끄기"}
      </button>
    </div>
  );
}

/** 1~2학년 개념 카드 글: 첫 문단(문제)은 바로 읽고, 힌트와 풀이는 누르면 읽는다 */
export function SpokenCard({ body, scene }: { body: string; scene?: ReactNode }) {
  const [ask, ...rest] = body.split("\n\n");
  const voice = useMathVoice(true, toSpeech(ask), body);
  return (
    <>
      <TutorSays voice={voice}>{ask}</TutorSays>
      {scene}
      <p className="break-keep text-[18px] leading-[1.95] text-[var(--ink)]">
        <Rich>{rest.join("\n\n")}</Rich>
      </p>
      <VoiceButtons voice={voice}>
        <button type="button" onClick={() => voice.say(rest.map((s) => s.replace("**풀이**", "풀이는 이래.")).join(" "))} className={pill}>
          💡 풀이 듣기
        </button>
      </VoiceButtons>
    </>
  );
}
