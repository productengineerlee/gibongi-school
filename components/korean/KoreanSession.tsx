"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AttendNudge } from "@/components/attend/AttendNudge";
import { CARD, MAIN_BUTTON, SUB_BUTTON } from "@/components/english/EnglishParts";
import type { KoreanWord } from "@/content/korean/words";
import { markAttend } from "@/lib/attend/store";
import { dayNumber } from "@/lib/day";
import type { WritingPrompt } from "@/content/korean/writing";
import { dayPlay } from "@/content/korean/play";
import type { Reading } from "@/content/korean/readings";
import { DICTATION, dictationWords, nextReading, planDay, promptOrder, redoWords, reviewKind, todayBase, type DayPlan } from "@/lib/korean/plan";
import { readKorean, saveDone, saveFirst, saveLine, saveReview, useKorean } from "@/lib/korean/progress";
import { preloadKorean, sayWordAndSentence, stopKorean } from "@/lib/korean/voice";
import { useSyncStatus } from "@/lib/learn/sync";
import { shuffle } from "@/lib/review";
import { BaseLessonView } from "./BaseLessonView";
import { PlayView } from "./PlayView";
import { TodayWrite } from "./WriteView";
import { ReadingView } from "./ReadingView";
import { Dictation, WordCards, WordQuiz, type QuizItem } from "./KoreanCards";

type Step = "start" | "review" | "base" | "cards" | "spell" | "dictation" | "read" | "play" | "write" | "redo" | "end";

/** 계정 기록을 기다리는 최대 시간. 인터넷이 느려도 시작할 수 있게 한다. */
const SYNC_WAIT_MS = 4000;

/**
 * 오늘의 공부: 복습 → 새 낱말 카드 → 글자 맞추기 → 받아쓰기 → 짧은 글 한 편 → 말놀이 → 한 줄 쓰기 → 출석 도장.
 * 한글 기초를 배우는 아이는 복습 → 한글 기초 한 차시 → 출석 도장.
 * 다시 하기: 마친 날에 오늘 낱말로 글자 맞추기와 받아쓰기를 연습한다. 진도는 바뀌지 않는다.
 * 답할 때마다 저장되어 중간에 멈춰도 이어진다.
 */
export function KoreanSession() {
  const state = useKorean();
  const { phase } = useSyncStatus();
  const [waited, setWaited] = useState(false);
  const [step, setStep] = useState<Step>("start");
  const [plan, setPlan] = useState<DayPlan | null>(null);
  const [items, setItems] = useState<QuizItem[]>([]);
  const [dictation, setDictation] = useState<KoreanWord[]>([]);
  const [redo, setRedo] = useState<KoreanWord[] | null>(null);
  const [reading, setReading] = useState<Reading | null>(null);
  const [prompts, setPrompts] = useState<WritingPrompt[]>([]);
  const [played, setPlayed] = useState(false);
  const [wrote, setWrote] = useState(false);
  const [redoCount, setRedoCount] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setWaited(true), SYNC_WAIT_MS);
    return () => {
      clearTimeout(t);
      stopKorean();
    };
  }, []);

  const go = (next: Step) => {
    stopKorean();
    setStep(next);
    window.scrollTo({ top: 0 });
  };
  const finish = () => {
    if (!redo) {
      saveDone();
      markAttend();
    }
    go("end");
  };
  const toWriting = () => {
    const s = readKorean();
    if (redo || s.writes[dayNumber()]?.[1]) return finish();
    setPrompts(promptOrder(s));
    go("write");
  };
  const toPlay = () => (redo ? finish() : go("play"));
  const toReading = () => {
    const next = redo ? null : nextReading(readKorean(), dayNumber());
    setReading(next);
    if (next) go("read");
    else toPlay();
  };
  const toDictation = (taught: KoreanWord[], reviewed: KoreanWord[]) => {
    // 이어서 하는 날에는 앞서 오늘 배운 낱말도 받아쓰기에 나온다.
    const s = readKorean();
    const words = dictationWords(s, taught, [...reviewed, ...redoWords(s, dayNumber())], dayNumber());
    setDictation(words);
    if (words.length) go("dictation");
    else toReading();
  };
  const toNew = (p: DayPlan) => {
    if (p.base) go("base");
    else if (p.fresh.length) go("cards");
    else toDictation([], p.review);
  };
  const begin = () => {
    const s = readKorean();
    const p = planDay(s, dayNumber());
    setPlan(p);
    setRedo(null);
    preloadKorean([...p.review, ...p.fresh]);
    if (p.review.length) {
      setItems(p.review.map((word) => ({ word, kind: reviewKind(s, word) })));
      go("review");
    } else toNew(p);
  };
  const beginRedo = () => {
    const s = readKorean();
    const words = redoWords(s, dayNumber());
    if (!words.length) return;
    setPlan(planDay(s, dayNumber()));
    setRedo(words);
    setRedoCount(redoCount + 1);
    setItems(shuffle(words).map((word) => ({ word, kind: "spell" })));
    go("redo");
  };

  if (step === "start") {
    const p = planDay(state, dayNumber());
    const story = nextReading(state, dayNumber());
    const base = todayBase(state, dayNumber());
    if (p.done) {
      return (
        <div className="flex flex-col gap-4">
          <div className={`flex flex-col items-center gap-4 text-center ${CARD}`}>
            <span className="text-6xl" aria-hidden="true">🌙</span>
            <p className="text-lg font-bold text-[var(--ink)]">오늘의 공부를 다 했어요!</p>
            {redoWords(state, dayNumber()).length > 0 && <button type="button" onClick={beginRedo} className={MAIN_BUTTON}>🔄 오늘 배운 것 다시 하기</button>}
            {base && <Link href={`/korean/base/${base.no}`} className={SUB_BUTTON}>🔤 한글 기초 {base.no} 다시 하기</Link>}
            <Link href="/korean" className={SUB_BUTTON}>국어 홈으로</Link>
          </div>
          <AttendNudge />
        </div>
      );
    }
    const loading = phase === "loading" && !waited;
    return (
      <div className={`flex flex-col gap-4 ${CARD}`}>
        <ul className="flex flex-col gap-2 text-[17px] text-[var(--ink)]">
          {p.review.length > 0 && <li>🔁 복습할 낱말 {p.review.length}개</li>}
          {p.fresh.length > 0 && <li>✨ 새 낱말 {p.fresh.length}개</li>}
          {p.backlog && !p.base && <li className="text-[15px] text-[var(--ink-soft)]">복습할 낱말이 많아서 오늘은 새 낱말을 쉬어요.</li>}
          {p.base && <li className="break-keep">🔤 한글 기초 {p.base.no} · {p.base.title}</li>}
          {!p.base && <li>✏️ 받아쓰기 {DICTATION}문장</li>}
          {!p.base && !state.writes[dayNumber()]?.[1] && <li className="order-last">💬 한 줄 쓰기</li>}
          {!p.base && story && <li>📖 짧은 글 ‘{story.title}’</li>}
          {!p.base && <li>🎈 말놀이 세 문제</li>}
        </ul>
        <p className="text-sm text-[var(--ink-soft)]">🔊 소리가 나와요. 소리를 켜 주세요.</p>
        <button type="button" disabled={loading} onClick={begin} className={MAIN_BUTTON}>
          {loading ? "기록을 불러오는 중…" : p.started ? "이어서 하기" : "시작하기"}
        </button>
      </div>
    );
  }

  if (!plan) return null;
  if (step === "review") return <WordQuiz key="review" title="복습" items={items} onFirst={saveReview} onDone={() => toNew(plan)} />;
  if (step === "base" && plan.base) return <BaseLessonView lesson={plan.base} onDone={finish} />;
  if (step === "cards") {
    return (
      <WordCards
        title="새 낱말"
        words={plan.fresh}
        onDone={() => {
          setItems(shuffle(plan.fresh).map((word) => ({ word, kind: "spell" })));
          go("spell");
        }}
      />
    );
  }
  if (step === "spell") return <WordQuiz key="spell" title="글자 맞추기" items={items} onFirst={saveFirst} onDone={() => toDictation(plan.fresh, plan.review)} />;
  if (step === "redo" && redo) return <WordQuiz key={`redo${redoCount}`} title="다시 하기" items={items} onFirst={() => {}} onDone={() => toDictation(shuffle(redo), [])} />;
  if (step === "dictation") return <Dictation key={`dictation${redoCount}`} words={dictation} onDone={toReading} />;
  if (step === "read" && reading) return <ReadingView reading={reading} onDone={toPlay} />;
  if (step === "play") return <PlayView items={dayPlay(dayNumber())} onDone={() => { setPlayed(true); toWriting(); }} />;
  if (step === "write") {
    return (
      <TodayWrite
        prompts={prompts}
        onSave={(no, text) => {
          saveLine(dayNumber(), no, text);
          setWrote(true);
          finish();
        }}
        onSkip={finish}
      />
    );
  }

  const met = redo ?? [...plan.fresh, ...plan.review];
  return (
    <div className="flex flex-col gap-4">
      <div className={`flex flex-col items-center gap-3 text-center ${CARD}`}>
        <span className="text-6xl" aria-hidden="true">🏆</span>
        <p className="font-display text-2xl font-bold text-[var(--ink)]">{redo ? "다시 하기 끝!" : "오늘의 공부 끝!"}</p>
        <p className="break-keep text-[var(--ink-soft)]">
          {(redo ? [`낱말 ${redo.length}개를 한 번 더 연습했어요`] : [plan.review.length && `복습 ${plan.review.length}개`, plan.base && `한글 기초 ${plan.base.no}`, plan.fresh.length && `새 낱말 ${plan.fresh.length}개`, dictation.length && `받아쓰기 ${dictation.length}문장`, reading && `글 ‘${reading.title}’`, played && "말놀이", wrote && "한 줄 쓰기"]).filter(Boolean).join(" · ")}
        </p>
      </div>
      <AttendNudge />
      {met.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {met.map((w) => (
            <button key={w.id} type="button" onClick={() => sayWordAndSentence(w)} className={`break-keep ${SUB_BUTTON}`}>
              🔊 <b className="text-[var(--ink)]">{w.word}</b>
            </button>
          ))}
        </div>
      )}
      {redoWords(state, dayNumber()).length > 0 && <button type="button" onClick={beginRedo} className={SUB_BUTTON}>🔄 오늘 배운 것 다시 하기</button>}
      {plan.base && !redo && <Link href={`/korean/base/${plan.base.no}`} className={`text-center ${SUB_BUTTON}`}>🔤 한글 기초 {plan.base.no} 다시 하기</Link>}
      <Link href="/korean" className={`text-center ${MAIN_BUTTON}`}>국어 홈으로</Link>
    </div>
  );
}
