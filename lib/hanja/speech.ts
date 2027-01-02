"use client";

import { VOICE_FILES } from "./voiceFiles";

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
  // 기기마다 다르지만, 자연스러운 음성부터 찾는다. 아이폰에는 장난스러운 음성도 섞여 있어 기본 음성인 유나를 먼저 쓴다.
  for (const good of [/online|neural|natural/i, /premium|enhanced|프리미엄|향상/i, /google/i, /yuna|유나/i]) {
    const found = voices.find((v) => good.test(v.name));
    if (found) return found;
  }
  return voices[0];
}

/** 음성 목록은 늦게 준비된다. 화면이 열릴 때 미리 불러 둬야 첫마디부터 좋은 음성으로 말한다. */
export function warmUpVoices() {
  if (canSpeak()) window.speechSynthesis.getVoices();
}

export function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** 이 기기에서 쓰는 한국어 음성의 이름. 없으면 null */
export function koreanVoiceName() {
  return canSpeak() ? (pickVoice()?.name ?? null) : null;
}

/** 자룡이 목소리: 조금 천천히, 음높이는 거의 그대로 (많이 올리면 기기 음성이 갈라지고 끊겨 들린다) */
const RATE = 0.92;
const PITCH = 1.05;

/** 이름을 부르며 건네는 첫마디("지민아, 안녕?"). 쉼표에서 끊지 않고 평소 말하는 빠르기로 부른 뒤, 한 번 쉬고 이어 간다. */
const CALL = /^(.{1,14}[아야], (?:안녕|준비됐어)\?) (.+)$/;
const CALL_RATE = 1.05;

/** 미리 만든 음성 파일(칭찬·격려). 바로 나오도록 퀴즈를 열 때 받아 둔다. */
const clips = new Map<string, string>();
let player: HTMLAudioElement | null = null;
/** 마지막으로 시작한 말의 번호. 앞선 말이 뒤늦게 끼어들지 않게 한다. */
let turn = 0;

export function preloadVoiceFiles() {
  for (const [text, file] of Object.entries(VOICE_FILES)) {
    if (clips.has(text)) continue;
    clips.set(text, `/hanja/voice/${file}`);
    fetch(`/hanja/voice/${file}`)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error("no voice file"))))
      .then((b) => clips.set(text, URL.createObjectURL(b)))
      .catch(() => clips.delete(text));
  }
}

/**
 * 튜터 목소리로 말한다. 브라우저 정책상 첫 소리는 사용자가 화면을 터치한 뒤에만 난다.
 * 음성 파일이 있는 말은 파일로, 나머지는 기기 음성으로 말한다. 음성을 지원하지 않으면 onEnd만 바로 부른다.
 */
export function speak(text: string, handlers: { onStart?: () => void; onEnd?: () => void } = {}) {
  stopSpeaking();
  const clip = clips.get(text);
  if (!clip) {
    speakByDevice(text, handlers);
    return;
  }
  const mine = turn;
  player ??= new Audio();
  player.src = clip;
  player.onended = () => {
    if (mine === turn) handlers.onEnd?.();
  };
  player.play().then(
    () => {
      if (mine === turn) handlers.onStart?.();
    },
    () => {
      // 파일을 틀 수 없으면 기기 음성으로 읽는다. 그 사이 다른 말을 시작했으면 그만둔다.
      if (mine === turn) speakByDevice(text, handlers);
    },
  );
}

function speakByDevice(text: string, handlers: { onStart?: () => void; onEnd?: () => void }) {
  if (!canSpeak()) {
    handlers.onEnd?.();
    return;
  }
  const synth = window.speechSynthesis;
  const voice = pickVoice();
  const call = text.match(CALL);
  const parts = call ? [call[1].replace(",", ""), call[2]] : [text];
  parts.forEach((part, i) => {
    const u = new SpeechSynthesisUtterance(part);
    u.lang = "ko-KR";
    if (voice) u.voice = voice;
    u.rate = call && i === 0 ? CALL_RATE : RATE;
    u.pitch = PITCH;
    if (i === 0) u.onstart = () => handlers.onStart?.();
    if (i === parts.length - 1) u.onend = () => handlers.onEnd?.();
    u.onerror = () => handlers.onEnd?.();
    synth.speak(u);
  });
}

export function stopSpeaking() {
  turn++;
  player?.pause();
  if (canSpeak()) window.speechSynthesis.cancel();
}
