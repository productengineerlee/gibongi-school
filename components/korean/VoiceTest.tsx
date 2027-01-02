"use client";

import { useEffect, useState } from "react";
import { CARD, MAIN_BUTTON, StepBar, SUB_BUTTON } from "@/components/english/EnglishParts";
import { canSpeak, koreanVoiceName, speak, stopSpeaking, warmUpVoices } from "@/lib/hanja/speech";

/** [낱말, 바른 소리, 예문] */
const WORDS: [word: string, sound: string, sentence: string][] = [
  ["의자", "의자", "의자에 바르게 앉아요."],
  ["돼지", "돼지", "돼지가 꿀꿀 울어요."],
  ["왕관", "왕관", "임금님이 왕관을 썼어요."],
  ["찌개", "찌개", "보글보글 찌개가 끓어요."],
  ["베개", "베개", "베개를 베고 잠을 자요."],
  ["그네", "그네", "놀이터에서 그네를 타요."],
  ["웃음", "우슴", "하하하 웃음이 나와요."],
  ["목요일", "모교일", "수요일 다음은 목요일이에요."],
  ["꽃", "꼳", "봄에 예쁜 꽃이 피어요."],
  ["부엌", "부억", "부엌에서 맛있는 냄새가 나요."],
  ["무릎", "무릅", "넘어져서 무릎이 아파요."],
  ["닦다", "닥따", "밥을 먹고 이를 닦아요."],
  ["앉다", "안따", "친구 옆에 앉아요."],
  ["읽다", "익따", "재미있는 책을 읽어요."],
  ["넓다", "널따", "운동장이 아주 넓어요."],
  ["국물", "궁물", "따뜻한 국물을 마셔요."],
  ["축하", "추카", "생일을 축하해요."],
  ["같이", "가치", "친구와 같이 놀아요."],
  ["해돋이", "해도지", "바닷가에서 해돋이를 봐요."],
  ["설날", "설랄", "설날에 떡국을 먹어요."],
];

/** 이만큼 바르게 들리면 기기 음성을 쓴다 (plan/korean-app-plan.md 07장) */
const PASS = 18;

export function VoiceTest() {
  const [results, setResults] = useState<boolean[]>([]);
  const [heard, setHeard] = useState(false);
  const [shown, setShown] = useState(false);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    warmUpVoices();
    return stopSpeaking;
  }, []);

  const now = results.length;

  if (now >= WORDS.length) {
    const wrong = WORDS.filter((_, i) => !results[i]).map(([word]) => word);
    const good = WORDS.length - wrong.length;
    return (
      <div className={`${CARD} flex flex-col gap-4`}>
        <h2 className="text-2xl font-bold text-[var(--ink)]">
          {WORDS.length}개 가운데 {good}개가 바르게 들렸어요
        </h2>
        <p className="break-keep text-[var(--ink-soft)]">{good >= PASS ? "이 기기의 목소리로 받아쓰기를 해도 좋아요." : "이 기기의 목소리로는 부족해요. 녹음한 목소리가 필요해요."}</p>
        <dl className="flex flex-col gap-2 break-keep text-[var(--ink)]">
          <div>
            <dt className="text-sm font-semibold text-[var(--ink-soft)]">이상하게 들린 낱말</dt>
            <dd>{wrong.length ? wrong.join(", ") : "없음"}</dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-[var(--ink-soft)]">이 기기의 목소리</dt>
            <dd>{koreanVoiceName() ?? "한국어 목소리를 찾지 못했어요"}</dd>
          </div>
        </dl>
        <p className="break-keep text-sm text-[var(--ink-soft)]">결과는 저장되지 않아요. 이 화면을 캡처해 두세요.</p>
        <button type="button" onClick={() => setResults([])} className={SUB_BUTTON}>
          처음부터 다시
        </button>
      </div>
    );
  }

  const [word, sound, sentence] = WORDS[now];

  const say = (text: string) => {
    if (!canSpeak()) setProblem("이 브라우저는 소리 내어 읽기를 지원하지 않아요. 크롬이나 사파리로 열어 주세요.");
    else setProblem(koreanVoiceName() ? "" : "이 기기에서 한국어 목소리를 찾지 못했어요. 소리가 안 나거나 이상할 수 있어요.");
    speak(text);
    setHeard(true);
  };

  const answer = (ok: boolean) => {
    stopSpeaking();
    setResults([...results, ok]);
    setHeard(false);
    setShown(false);
  };

  return (
    <div className={`${CARD} flex flex-col gap-5`}>
      <StepBar title="듣고 확인하기" now={now} total={WORDS.length} />
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => say(word)} className={SUB_BUTTON}>
          🔊 낱말만
        </button>
        <button type="button" onClick={() => say(`${word}. ${sentence}`)} className={SUB_BUTTON}>
          🔊 예문까지
        </button>
      </div>
      {problem && (
        <p role="alert" className="break-keep text-sm font-semibold text-[var(--ink)]">
          {problem}
        </p>
      )}
      {shown ? (
        <>
          <div className="break-keep text-center text-[var(--ink)]">
            <p className="text-4xl font-bold">{word}</p>
            <p className="mt-2 text-[var(--ink-soft)]">바른 소리 [{sound}]</p>
            <p className="mt-2 text-lg">{sentence}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => answer(true)} className={MAIN_BUTTON}>
              바르게 들려요
            </button>
            <button type="button" onClick={() => answer(false)} className={SUB_BUTTON}>
              이상해요
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="break-keep text-center text-[var(--ink-soft)]">먼저 듣고 어떤 낱말인지 생각한 뒤, 글자를 확인해요.</p>
          <button type="button" disabled={!heard} onClick={() => setShown(true)} className={MAIN_BUTTON}>
            글자 보기
          </button>
        </>
      )}
    </div>
  );
}
