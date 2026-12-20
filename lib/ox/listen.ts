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

/** 말을 멈춘 뒤 이만큼 조용하면 다 말한 것으로 본다 (아이가 숨 쉬거나 생각하는 1~2초는 기다린다) */
const SILENCE_MS = 3500;
/** 아무 말도 없이 이만큼 지나면 끝낸다 */
const NO_SPEECH_MS = 8000;
/** 한 번에 듣는 최대 시간 */
const MAX_MS = 30000;

/**
 * 듣기 시작. 돌려준 함수를 부르면 멈춘다 (멈추면 onDone이 온다).
 *
 * 안드로이드 크롬은 1초쯤 조용하면 듣기를 스스로 끝낸다. 그래서 끝날 때마다 바로 다시 듣기를 시작하고,
 * 앞에서 들은 글자를 이어 붙인다. 진짜 끝은 아이가 버튼을 누르거나, 말한 뒤 3.5초 조용하거나, 30초가 지났을 때다.
 * (continuous 모드는 안드로이드에서 같은 글자가 겹쳐 나오는 문제가 있어 쓰지 않는다)
 */
export function listen(h: ListenHandlers): () => void {
  const C = ctor();
  if (!C) {
    h.onError("failed");
    return () => {};
  }

  let committed = ""; // 앞 듣기에서 확정된 글자
  let current = ""; // 지금 듣기에서 들은 글자 (중간 결과 포함)
  let stopped = false;
  let finished = false;
  let r: Recognition | null = null;
  const startedAt = Date.now();
  let lastSpeechAt = Date.now();
  let heardAny = false;

  const joined = () => [committed, current].filter(Boolean).join(" ").trim();

  const finish = () => {
    if (finished) return;
    finished = true;
    clearInterval(timer);
    h.onDone(joined());
  };

  const fail = (reason: "denied" | "failed") => {
    if (finished) return;
    finished = true;
    stopped = true;
    clearInterval(timer);
    h.onError(reason);
  };

  const stopNow = () => {
    stopped = true;
    try {
      r?.stop();
    } catch {
      finish();
    }
  };

  // 조용한 시간과 최대 시간을 지켜본다
  const timer = setInterval(() => {
    const now = Date.now();
    const quiet = now - lastSpeechAt;
    if (now - startedAt > MAX_MS || (heardAny && quiet > SILENCE_MS) || (!heardAny && quiet > NO_SPEECH_MS)) stopNow();
  }, 250);

  const begin = () => {
    const rec = new C();
    r = rec;
    rec.lang = "ko-KR";
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    current = "";
    rec.onresult = (e) => {
      let all = "";
      for (let i = 0; i < e.results.length; i++) all += e.results[i][0].transcript;
      const next = all.trim();
      if (next && next !== current) {
        heardAny = true;
        lastSpeechAt = Date.now();
      }
      current = next;
      h.onText(joined());
    };
    rec.onerror = (e) => {
      // 조용함(no-speech)·멈춤(aborted)·잠깐 끊김(network)은 다시 듣기로 넘긴다
      if (e.error === "not-allowed" || e.error === "service-not-allowed") fail("denied");
      else if (e.error === "audio-capture") fail("failed");
    };
    rec.onend = () => {
      if (finished) return;
      if (current) committed = joined();
      current = "";
      if (stopped) return finish();
      // 아직 끝이 아니면 바로 다시 듣는다 (숨 쉬거나 생각하는 동안 끊기지 않게)
      try {
        begin();
      } catch {
        finish();
      }
    };
    rec.start();
  };

  try {
    begin();
  } catch {
    fail("failed");
  }
  return stopNow;
}
