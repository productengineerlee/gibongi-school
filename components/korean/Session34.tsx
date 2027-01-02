"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AttendNudge } from "@/components/attend/AttendNudge";
import { CARD, MAIN_BUTTON, SUB_BUTTON } from "@/components/english/EnglishParts";
import { plain34, type Word34 } from "@/content/korean/words34";
import { markAttend } from "@/lib/attend/store";
import { dayNumber } from "@/lib/day";
import { nextStudy34, planDay34, redoWords34, reviewKind34, studyName34, type Plan34, type Study34 } from "@/lib/korean/plan34";
import { erasePara34, readKorean, saveDone34, savePara34, saveWord34, useKorean } from "@/lib/korean/progress";
import { preloadTexts, sayKorean, stopKorean } from "@/lib/korean/voice";
import { useSyncStatus } from "@/lib/learn/sync";
import { shuffle } from "@/lib/review";
import { ReadingView34 } from "./ReadingView34";
import { Quiz34, type Item34 } from "./Quiz34";
import { SentenceView34 } from "./SentenceView34";
import { TodayWrite34 } from "./WriteView34";

/** 계정 기록을 기다리는 최대 시간. 인터넷이 느려도 시작할 수 있게 한다. */
const SYNC_WAIT_MS = 4000;

type Step = "start" | "review" | "guess" | "use" | "study" | "again" | "end";

const toUse = (words: Word34[]): Item34[] => shuffle(words).map((word) => ({ word, kind: "use" }));

/**
 * 3·4학년 오늘의 공부: 복습 → 새 낱말 뜻 짐작하고 확인하기 → 다른 문장에 넣기 → 글 읽기·문장 공부·문단 쓰기 가운데 하나 → 출석 도장.
 * 그날 홈에서 그 가운데 하나를 이미 했으면 그것은 건너뛴다. 새 낱말도 복습도 오늘의 공부도 없는 날과 다시 하기는 배운 낱말을 연습한다. 연습은 복습 날짜를 바꾸지 않는다.
 * 답할 때마다 저장되어 중간에 멈춰도 이어진다.
 */
export function Session34() {
  const state = useKorean().g34;
  const { phase } = useSyncStatus();
  const [waited, setWaited] = useState(false);
  const [step, setStep] = useState<Step>("start");
  const [plan, setPlan] = useState<Plan34 | null>(null);
  const [items, setItems] = useState<Item34[]>([]);
  const [study, setStudy] = useState<Study34 | null>(null);
  const [round, setRound] = useState(0);
  const [redo, setRedo] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setWaited(true), SYNC_WAIT_MS);
    return () => {
      clearTimeout(t);
      stopKorean();
    };
  }, []);

  const go = (next: Step, nextItems: Item34[] = []) => {
    stopKorean();
    setItems(nextItems);
    setStep(next);
    window.scrollTo({ top: 0 });
  };
  const finish = () => {
    saveDone34();
    markAttend();
    go("end");
  };
  const toStudy = () => {
    const next = nextStudy34(readKorean().g34, dayNumber());
    setStudy(next);
    if (next) go("study");
    else finish();
  };
  const toNew = (p: Plan34) => (p.fresh.length ? go("guess", p.fresh.map((word) => ({ word, kind: "guess" }))) : toStudy());
  const practice = () => {
    setRound(round + 1);
    go("again", toUse(redoWords34(readKorean().g34, dayNumber())));
  };
  const begin = () => {
    const s = readKorean().g34;
    const p = planDay34(s, dayNumber());
    setPlan(p);
    setRedo(false);
    setStudy(null);
    preloadTexts([...p.review, ...p.fresh].flatMap((w) => [w.word, plain34(w.guess), plain34(w.use)]));
    if (p.review.length) go("review", p.review.map((word) => ({ word, kind: reviewKind34(s, word) })));
    else if (p.fresh.length || nextStudy34(s, dayNumber())) toNew(p);
    else practice();
  };
  const beginRedo = () => {
    setPlan(planDay34(readKorean().g34, dayNumber()));
    setRedo(true);
    practice();
  };

  if (step === "start") {
    const p = planDay34(state, dayNumber());
    const next = nextStudy34(state, dayNumber());
    if (p.done) {
      return (
        <div className="flex flex-col gap-4">
          <div className={`flex flex-col items-center gap-4 text-center ${CARD}`}>
            <span className="text-6xl" aria-hidden="true">🌙</span>
            <p className="text-lg font-bold text-[var(--ink)]">오늘의 공부를 다 했어요!</p>
            <button type="button" onClick={beginRedo} className={MAIN_BUTTON}>🔄 오늘 배운 것 다시 하기</button>
            <Link href="/korean" className={SUB_BUTTON}>국어 홈으로</Link>
          </div>
          <AttendNudge />
        </div>
      );
    }
    const loading = phase === "loading" && !waited;
    return (
      <div className={`flex flex-col gap-4 ${CARD}`}>
        <ul className="flex flex-col gap-2 break-keep text-[17px] text-[var(--ink)]">
          {p.review.length > 0 && <li>🔁 복습할 낱말 {p.review.length}개</li>}
          {p.fresh.length > 0 && <li>🔎 새 낱말 {p.fresh.length}개 뜻 짐작하기</li>}
          {p.fresh.length > 0 && <li>✏️ 다른 문장에 넣어 보기</li>}
          {next && <li>{next.kind === "read" ? `📖 ${next.reading.kind} ‘${next.reading.title}’` : `${next.kind === "sent" ? "🧩" : "✍️"} ${studyName34(next)}`}</li>}
          {p.review.length + p.fresh.length === 0 && !next && <li>🔁 배운 낱말 한 번 더 보기</li>}
          {p.backlog && <li className="text-[15px] text-[var(--ink-soft)]">복습할 낱말이 많아서 오늘은 새 낱말을 쉬어요.</li>}
        </ul>
        <p className="text-sm text-[var(--ink-soft)]">🔊 소리가 나와요. 소리를 켜 주세요.</p>
        <button type="button" disabled={loading} onClick={begin} className={MAIN_BUTTON}>
          {loading ? "기록을 불러오는 중…" : p.started ? "이어서 하기" : "시작하기"}
        </button>
      </div>
    );
  }

  if (!plan) return null;
  if (step === "review") return <Quiz34 key="review" title="복습" items={items} onFirst={saveWord34} onDone={() => toNew(plan)} />;
  if (step === "guess") return <Quiz34 key="guess" title="뜻 짐작하기" items={items} retry={false} onDone={() => go("use", toUse(plan.fresh))} />;
  if (step === "use") return <Quiz34 key="use" title="다른 문장에 넣기" items={items} onFirst={saveWord34} onDone={toStudy} />;
  if (step === "study" && study?.kind === "read") return <ReadingView34 reading={study.reading} onDone={finish} />;
  if (step === "study" && study?.kind === "sent") return <SentenceView34 lesson={study.lesson} onDone={finish} />;
  if (step === "study" && study) {
    return (
      <TodayWrite34
        onSave={(no, parts) => {
          savePara34(dayNumber(), no, parts);
          finish();
        }}
        onSkip={(no) => {
          erasePara34(dayNumber(), no);
          setStudy(null);
          finish();
        }}
      />
    );
  }
  if (step === "again") return <Quiz34 key={`again${round}`} title="한 번 더" items={items} onDone={() => (redo ? go("end") : finish())} />;

  const met = [...plan.fresh, ...plan.review];
  return (
    <div className="flex flex-col gap-4">
      <div className={`flex flex-col items-center gap-3 text-center ${CARD}`}>
        <span className="text-6xl" aria-hidden="true">🏆</span>
        <p className="font-display text-2xl font-bold text-[var(--ink)]">{redo ? "다시 하기 끝!" : "오늘의 공부 끝!"}</p>
        {!redo && (met.length > 0 || study) && (
          <p className="break-keep text-[var(--ink-soft)]">{[plan.review.length && `복습 ${plan.review.length}개`, plan.fresh.length && `새 낱말 ${plan.fresh.length}개`, study && studyName34(study)].filter(Boolean).join(" · ")}</p>
        )}
      </div>
      <AttendNudge />
      {!redo && met.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {met.map((w) => (
            <button key={w.id} type="button" onClick={() => sayKorean([w.word, plain34(w.guess)])} className={`break-keep ${SUB_BUTTON}`}>
              🔊 <b className="text-[var(--ink)]">{w.word}</b>
            </button>
          ))}
        </div>
      )}
      <button type="button" onClick={beginRedo} className={SUB_BUTTON}>🔄 오늘 배운 것 다시 하기</button>
      <Link href="/korean" className={`text-center ${MAIN_BUTTON}`}>국어 홈으로</Link>
    </div>
  );
}
