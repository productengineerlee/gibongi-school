"use client";

import { plainSentence, type KoreanWord } from "@/content/korean/words";
import { speak, stopSpeaking } from "@/lib/hanja/speech";
import { KOREAN_VOICE } from "./voiceFiles";

/** 초등국어 소리: 미리 만든 선희 음성 파일을 튼다. 파일을 못 받으면 기기 음성으로 읽는다. */
const url = (text: string) => `/korean/voice/${KOREAN_VOICE[text]}`;
const SLOW = 0.75;

let player: HTMLAudioElement | null = null;
/** 마지막으로 시작한 말의 번호. 앞선 말이 뒤늦게 끼어들지 않게 한다. */
let turn = 0;

export function stopKorean() {
  turn++;
  player?.pause();
  stopSpeaking();
}

/** 글을 차례로 읽는다. 아이폰에서도 이어 나오게 재생기 하나를 계속 쓴다. onLine은 읽기 시작한 글의 번호, 다 읽으면 null */
export function sayKorean(texts: string[], slow = false, onLine?: (i: number | null) => void) {
  stopKorean();
  const mine = turn;
  player ??= new Audio();
  const audio = player;
  const play = (i: number) => {
    if (mine !== turn) return;
    onLine?.(i < texts.length ? i : null);
    if (i >= texts.length) return;
    audio.onended = () => play(i + 1);
    audio.src = url(texts[i]);
    audio.playbackRate = slow ? SLOW : 1;
    audio.play().catch((e: unknown) => {
      // 아직 화면을 누르지 않아 막힌 것이면 듣기 버튼을 기다린다.
      if (mine !== turn || (e instanceof DOMException && ["NotAllowedError", "AbortError"].includes(e.name))) return;
      speak(texts[i], { onEnd: () => play(i + 1) });
    });
  };
  play(0);
}

/** 소리가 같은 낱말이 있어서 낱말 뒤에 늘 문장을 이어 들려준다 */
export const sayWordAndSentence = (w: KoreanWord, slow = false) => sayKorean([w.word, plainSentence(w)], slow);
export const saySentence = (w: KoreanWord, slow = false) => sayKorean([plainSentence(w)], slow);

/** 짧은 글의 소리를 미리 받아 둔다 */
export const preloadTexts = (texts: string[]) => texts.forEach((t) => KOREAN_VOICE[t] && void fetch(url(t)).catch(() => {}));

/** 오늘 쓸 소리를 미리 받아 둔다 */
export function preloadKorean(words: KoreanWord[]) {
  preloadTexts(words.flatMap((w) => [w.word, plainSentence(w)]));
}
