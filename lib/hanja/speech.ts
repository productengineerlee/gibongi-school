"use client";

/** 이름 뒤에 부르는 말: 받침이 있으면 "아", 없으면 "야" (로하야, 지민아) */
export function callName(name: string) {
  const last = name.trim().slice(-1);
  const code = last.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return `${name}야`;
  return `${name}${code % 28 === 0 ? "야" : "아"}`;
}

/** 받침에 따라 은/는, 이/가 같은 조사를 고른다. */
export function josa(word: string, withBatchim: string, withoutBatchim: string) {
  const code = word.trim().slice(-1).charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return withoutBatchim;
  return code % 28 === 0 ? withoutBatchim : withBatchim;
}

const ONES = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉"];

/** 횟수를 한글로 쓴다: 2 → "두", 10 → "열", 12 → "열두". 숫자로 두면 음성이 "이 번"처럼 읽는다. (1~19만, 그 밖은 숫자 그대로) */
export function countWord(n: number) {
  if (!Number.isInteger(n) || n < 1 || n > 19) return String(n);
  return (n >= 10 ? "열" : "") + ONES[n % 10];
}

const DIGITS = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];

/** 획수를 한글로 쓴다: 3 → "삼", 12 → "십이". 획은 "세 획"이 아니라 "삼 획"으로 읽는다. (1~99만, 그 밖은 숫자 그대로) */
export function strokeWord(n: number) {
  if (!Number.isInteger(n) || n < 1 || n > 99) return String(n);
  const tens = Math.floor(n / 10);
  return (tens > 1 ? DIGITS[tens] : "") + (tens ? "십" : "") + DIGITS[n % 10];
}

function pickVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("ko"));
  // 기기마다 다르지만, 자연스러운 음성(Google/Online/Neural)을 우선한다.
  return voices.find((v) => /google|online|neural|natural/i.test(v.name)) ?? voices[0];
}

export function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** 자룡이 목소리: 조금 천천히, 음높이는 거의 그대로 (많이 올리면 기기 음성이 갈라지고 끊겨 들린다) */
const RATE = 0.92;
const PITCH = 1.05;

/**
 * 튜터 목소리로 말한다. 브라우저 정책상 첫 소리는 사용자가 화면을 터치한 뒤에만 난다.
 * 음성을 지원하지 않으면 onEnd만 바로 부른다.
 */
export function speak(text: string, handlers: { onStart?: () => void; onEnd?: () => void } = {}) {
  if (!canSpeak()) {
    handlers.onEnd?.();
    return;
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "ko-KR";
  const voice = pickVoice();
  if (voice) u.voice = voice;
  u.rate = RATE;
  u.pitch = PITCH;
  u.onstart = () => handlers.onStart?.();
  u.onend = () => handlers.onEnd?.();
  u.onerror = () => handlers.onEnd?.();
  synth.speak(u);
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel();
}
