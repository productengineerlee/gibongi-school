"use client";

import type { EnglishWord } from "@/content/english/words";

/**
 * 영어 읽어 주기. 기기에 든 미국식 영어 음성을 쓴다 (기기마다 품질이 다르다).
 * public/english/audio/<id>.mp3를 넣고 아래 목록에 id를 적으면 단어는 그 파일을 먼저 쓴다.
 */
const AUDIO_WORDS = new Set<string>([]);

let playing: HTMLAudioElement | null = null;

const ready = () => typeof window !== "undefined" && "speechSynthesis" in window;
const english = () => window.speechSynthesis.getVoices().filter((v) => /^en\b/i.test(v.lang.replace("_", "-")));

/** 이 기기에 영어 음성이 있는지. 아직 모르면(음성 목록을 읽는 중) true */
export function hasEnglishVoice(): boolean {
  if (!ready()) return false;
  return window.speechSynthesis.getVoices().length === 0 || english().length > 0;
}

export function subscribeVoices(cb: () => void) {
  if (!ready()) return () => {};
  window.speechSynthesis.addEventListener?.("voiceschanged", cb);
  return () => window.speechSynthesis.removeEventListener?.("voiceschanged", cb);
}

function pickVoice(): SpeechSynthesisVoice | undefined {
  const all = english();
  const us = all.filter((v) => /^en[-_]us/i.test(v.lang));
  const pool = us.length ? us : all;
  return pool.find((v) => /google|online|neural|natural|samantha/i.test(v.name)) ?? pool[0];
}

export function stopEnglish() {
  playing?.pause();
  playing = null;
  if (ready()) window.speechSynthesis.cancel();
}

export function sayEnglish(text: string, slow = false) {
  stopEnglish();
  if (!ready()) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  const voice = pickVoice();
  if (voice) u.voice = voice;
  u.rate = slow ? 0.55 : 0.85;
  window.speechSynthesis.speak(u);
}

/** 녹음한 아이 목소리를 들려준다. */
export function playClip(url: string) {
  stopEnglish();
  playing = new Audio(url);
  // 휴대폰은 화면을 누른 때가 아니면 막을 수 있다. 그때는 아이가 버튼을 눌러 듣는다.
  playing.play().catch(() => {});
}

export function sayWord(word: EnglishWord, slow = false) {
  if (!AUDIO_WORDS.has(word.id)) return sayEnglish(word.id, slow);
  stopEnglish();
  playing = new Audio(`/english/audio/${word.id}.mp3`);
  playing.playbackRate = slow ? 0.65 : 1;
  playing.play().catch(() => sayEnglish(word.id, slow));
}
