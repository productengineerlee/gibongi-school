"use client";

import { useSyncExternalStore } from "react";
import { VOICE_KEY } from "./keys";
import type { VoiceId } from "./voiceFiles";

/**
 * 자룡이 음성 파일의 목소리. 두 목소리를 며칠 비교해 보고 하나로 정할 때까지 쓰는 시험용이라 이 기기에만 저장한다.
 * 정한 뒤에는 이 파일과 VoicePicker를 지우고, scripts/make-hanja-voice.mjs의 VOICES에 하나만 남긴다.
 */
export const VOICES: { id: VoiceId; name: string }[] = [
  { id: "sunhi", name: "선희" },
  { id: "seohyeon", name: "서현" },
];
const DEFAULT_VOICE: VoiceId = "sunhi";
const EVENT = "hanja-voice";

/** 저장하지 못하는 기기에서도 화면을 여는 동안은 고른 목소리를 쓴다. */
let picked: VoiceId | null = null;

export function currentVoice(): VoiceId {
  if (picked) return picked;
  try {
    const saved = window.localStorage.getItem(VOICE_KEY);
    return VOICES.find((v) => v.id === saved)?.id ?? DEFAULT_VOICE;
  } catch {
    return DEFAULT_VOICE;
  }
}

function setVoice(id: VoiceId) {
  picked = id;
  try {
    window.localStorage.setItem(VOICE_KEY, id);
  } catch {
    /* 사생활 보호 모드 등에서는 저장하지 않는다 */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

export function useVoice(): [VoiceId, (id: VoiceId) => void] {
  return [useSyncExternalStore(subscribe, currentVoice, () => DEFAULT_VOICE), setVoice];
}
