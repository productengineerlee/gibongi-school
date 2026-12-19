"use client";

/**
 * 브라우저에 들어 있는 음성 인식(Web Speech API)으로 아이 말을 글자로 바꾼다.
 * 우리 서버를 거치지 않아 사이트가 느려지지 않는다. 녹음 파일은 만들지도 저장하지도 않는다.
 * 지원하지 않는 브라우저(파이어폭스 등)나 실패하면 화면이 이유 보기로 넘어간다.
 */

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

type RecognitionCtor = new () => Recognition;

function ctor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function canListen() {
  return ctor() !== null;
}

export type ListenHandlers = {
  /** 말하는 동안 바뀌는 글자 (중간 결과 포함) */
  onText: (text: string) => void;
  /** 끝났을 때 최종 글자. 아무 말도 못 알아들었으면 빈 글자 */
  onDone: (text: string) => void;
  /** 마이크 권한 거절 등 실패 */
  onError: (reason: "denied" | "failed") => void;
};

/** 듣기 시작. 돌려준 함수를 부르면 멈춘다 (멈추면 onDone이 온다) */
export function listen(h: ListenHandlers): () => void {
  const C = ctor();
  if (!C) {
    h.onError("failed");
    return () => {};
  }
  const r = new C();
  r.lang = "ko-KR";
  r.interimResults = true;
  r.continuous = false;
  r.maxAlternatives = 1;
  let text = "";
  let failed = false;
  r.onresult = (e) => {
    let all = "";
    for (let i = 0; i < e.results.length; i++) all += e.results[i][0].transcript;
    text = all.trim();
    h.onText(text);
  };
  r.onerror = (e) => {
    if (e.error === "no-speech" || e.error === "aborted") return;
    failed = true;
    h.onError(e.error === "not-allowed" || e.error === "service-not-allowed" ? "denied" : "failed");
  };
  r.onend = () => {
    if (!failed) h.onDone(text);
  };
  try {
    r.start();
  } catch {
    h.onError("failed");
  }
  return () => {
    try {
      r.stop();
    } catch {
      /* 이미 멈춤 */
    }
  };
}
