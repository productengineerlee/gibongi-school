"use client";

import { lineId } from "./lines";
import { NAME_VOICES } from "./nameVoices";
import { VOICE_FILES } from "./voiceFiles";

export { countWord, josa, strokeWord } from "./lines";

/** 이름 뒤에 부르는 말: 받침이 있으면 "아", 없으면 "야" (로하야, 지민아) */
export function callName(name: string) {
  const last = name.trim().slice(-1);
  const code = last.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return `${name}야`;
  return `${name}${code % 28 === 0 ? "야" : "아"}`;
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
const CALL = /^(.{1,14}[아야], (?:안녕\?|준비됐어\?|잘했어!|수고했어!))(?: (.+))?$/;
const CALL_RATE = 1.05;

/** 미리 받아 둔 음성 파일: 말 → 소리 주소. 받아 두지 않은 말은 틀 때 받는다. */
const clips = new Map<string, string>();
const loading = new Set<string>();
let player: HTMLAudioElement | null = null;
/** 마지막으로 시작한 말의 번호. 앞선 말이 뒤늦게 끼어들지 않게 한다. */
let turn = 0;

/** 이 말의 음성 파일 주소. 없으면 null */
function fileUrl(text: string) {
  if (VOICE_FILES[text]) return `/hanja/voice/${VOICE_FILES[text]}`;
  const id = lineId(text);
  return NAME_VOICES.has(id) ? `/hanja/voice-name/${id}.mp3` : null;
}

/** 곧 할 말을 미리 받아 둔다. 그래야 누르자마자 소리가 난다. */
export function preloadVoiceFiles(texts: string[]) {
  for (const text of texts) {
    const url = fileUrl(text);
    if (!url || clips.has(text) || loading.has(text)) continue;
    loading.add(text);
    fetch(url)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error("no voice file"))))
      .then((b) => clips.set(text, URL.createObjectURL(b)))
      .catch(() => {})
      .finally(() => loading.delete(text));
  }
}

type Part = { text: string; file: boolean };

/** 말을 음성 파일이 있는 토막(되도록 길게)과 기기 음성으로 읽을 토막으로 나눈다. */
function toParts(text: string): Part[] {
  const sentences = text.match(/[^.!?]+[.!?]*/g)?.map((s) => s.trim()).filter(Boolean) ?? [];
  const parts: Part[] = [];
  for (let i = 0; i < sentences.length; ) {
    let end = sentences.length;
    while (end > i && !fileUrl(sentences.slice(i, end).join(" "))) end--;
    if (end > i) {
      parts.push({ text: sentences.slice(i, end).join(" "), file: true });
      i = end;
      continue;
    }
    const last = parts[parts.length - 1];
    if (last && !last.file) last.text += ` ${sentences[i]}`;
    else parts.push({ text: sentences[i], file: false });
    i++;
  }
  return parts;
}

/** 이 말을 이루는 토막을 미리 받아 둔다. */
export const prepareSpeech = (text: string) => preloadVoiceFiles(toParts(text).map((p) => p.text));

/** 아주 짧은 빈 소리. 휴대폰은 화면을 누른 그 순간에 한 번 튼 재생기만 나중에도 틀게 해 준다. */
const silence = () => `data:audio/wav;base64,${btoa(`RIFF\xb4\x01\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0\x40\x1f\0\0\x40\x1f\0\0\x01\0\x08\0data\x90\x01\0\0${"\x80".repeat(400)}`)}`;

type Handlers = { onStart?: () => void; onEnd?: () => void };

/**
 * 한자 튜터 목소리로 말한다. 음성 파일이 있는 토막은 파일로, 나머지(아이 이름 등)는 기기 음성으로 이어 읽는다.
 */
export function speakWithFiles(text: string, handlers: Handlers = {}) {
  const parts = toParts(text);
  if (!parts.some((p) => p.file)) {
    speak(text, handlers);
    return;
  }
  stopSpeaking();
  const mine = turn;
  const audio = (player ??= new Audio());
  preloadVoiceFiles(parts.map((p) => p.text));
  let started = false;
  const onStart = () => {
    if (mine !== turn || started) return;
    started = true;
    handlers.onStart?.();
  };
  const play = (i: number) => {
    if (mine !== turn) return;
    if (i >= parts.length) {
      handlers.onEnd?.();
      return;
    }
    let over = false;
    const next = () => {
      if (over) return;
      over = true;
      play(i + 1);
    };
    let device = false;
    const byDevice = () => {
      if (device || over || mine !== turn) return;
      device = true;
      speakByDevice(parts[i].text, { onStart, onEnd: next });
    };
    if (!parts[i].file) {
      byDevice();
      return;
    }
    audio.onended = next;
    audio.onerror = byDevice;
    audio.src = clips.get(parts[i].text) ?? fileUrl(parts[i].text)!;
    audio.play().then(onStart, byDevice);
  };
  if (!parts[0].file) {
    audio.onended = audio.onerror = null;
    audio.src = silence();
    audio.play().catch(() => {});
  }
  play(0);
}

/**
 * 기기 음성으로 말한다. 브라우저 정책상 첫 소리는 사용자가 화면을 터치한 뒤에만 난다.
 * 음성을 지원하지 않으면 onEnd만 바로 부른다.
 */
export function speak(text: string, handlers: Handlers = {}) {
  stopSpeaking();
  speakByDevice(text, handlers);
}

function speakByDevice(text: string, handlers: Handlers) {
  if (!canSpeak()) {
    handlers.onEnd?.();
    return;
  }
  const synth = window.speechSynthesis;
  const voice = pickVoice();
  const call = text.match(CALL);
  const parts = call ? [call[1].replace(",", ""), call[2]].filter(Boolean) : [text];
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
