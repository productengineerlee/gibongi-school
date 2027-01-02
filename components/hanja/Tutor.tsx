"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Jaryong, type Mood } from "./Jaryong";
import { prepareSpeech, speakWithFiles, stopSpeaking, warmUpVoices } from "@/lib/hanja/speech";

/**
 * 튜터의 말풍선/표정/목소리를 함께 다룬다.
 * auto: 화면이 열리면 첫 말을 소리로도 들려준다. 브라우저는 사용자가 한 번이라도
 * 화면을 누른 뒤에만 소리를 내 주므로, 아직 누른 적이 없으면 첫 터치 때 말한다.
 */
export function useTutor(initial: string, opts: { auto?: boolean } = {}) {
  const [message, setMessage] = useState(initial);
  const [mood, setMood] = useState<Mood>("idle");
  const [talking, setTalking] = useState(false);
  const moodTimer = useRef<number | undefined>(undefined);
  /** 말을 시작한 횟수: 첫 터치 때 두 번 겹쳐 말하지 않으려고 센다 */
  const spoken = useRef(0);

  const say = useCallback((text: string, nextMood: Mood = "idle", opts: { voice?: boolean; onEnd?: () => void } = {}) => {
    window.clearTimeout(moodTimer.current);
    setMessage(text);
    setMood(nextMood);
    // 기쁨/아쉬움 표정은 잠시 뒤 기본 표정으로 돌아온다.
    if (nextMood !== "idle") moodTimer.current = window.setTimeout(() => setMood("idle"), 2200);
    if (opts.voice === false) return;
    spoken.current++;
    speakWithFiles(text, {
      onStart: () => setTalking(true),
      onEnd: () => {
        setTalking(false);
        opts.onEnd?.();
      },
    });
  }, []);

  useEffect(() => warmUpVoices(), []);
  useEffect(() => prepareSpeech(initial), [initial]);

  useEffect(
    () => () => {
      window.clearTimeout(moodTimer.current);
      stopSpeaking();
    },
    [],
  );

  const messageRef = useRef(message);
  useEffect(() => {
    messageRef.current = message;
  }, [message]);

  const auto = opts.auto ?? false;
  useEffect(() => {
    if (!auto) return;
    const run = () =>
      speakWithFiles(messageRef.current, {
        onStart: () => setTalking(true),
        onEnd: () => setTalking(false),
      });
    const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
    if (!activation || activation.hasBeenActive) {
      run();
      return;
    }
    const before = spoken.current;
    const once = () => {
      remove();
      // 그 터치로 이미 다른 말을 시작했으면 첫 말은 건너뛴다
      if (spoken.current === before) run();
    };
    const remove = () => {
      window.removeEventListener("click", once);
      window.removeEventListener("keydown", once);
    };
    window.addEventListener("click", once);
    window.addEventListener("keydown", once);
    return remove;
  }, [auto]);

  // 말하는 중에는 기본 표정 대신 입을 움직인다.
  const shownMood: Mood = talking && mood === "idle" ? "talk" : mood;
  return { message, mood: shownMood, say };
}

export function TutorBubble({
  message,
  mood,
  gems = 0,
  onTap,
  size = 120,
}: {
  message: string;
  mood: Mood;
  gems?: number;
  onTap?: () => void;
  size?: number;
}) {
  return (
    <div className="flex items-end gap-3">
      <button
        type="button"
        onClick={onTap}
        aria-label="자룡이 말 듣기"
        className="shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--prime)]"
      >
        <Jaryong mood={mood} gems={gems} size={size} />
      </button>
      <div
        aria-live="polite"
        className="relative mb-6 rounded-2xl rounded-bl-sm border-2 border-[#E2B53A] bg-[var(--surface)] px-4 py-3 text-[17px] font-medium leading-snug text-[var(--ink)] shadow-[var(--shadow)]"
      >
        {message}
      </div>
    </div>
  );
}

export function Loading() {
  return <p className="py-16 text-center text-sm text-[var(--ink-faint)]">자룡이가 오늘의 한자를 가져오고 있어요…</p>;
}
