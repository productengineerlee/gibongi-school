"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AttendNudge } from "@/components/attend/AttendNudge";
import type { EnglishWord } from "@/content/english/words";
import { markAttend } from "@/lib/attend/store";
import { logLearned, logReviewed } from "@/lib/english/activity";
import { readGamePlays } from "@/lib/english/game-store";
import { gameOfDay, midPlayed, type GameInfo } from "@/lib/english/games";
import { dayNumber, isRead, planDay, redoWords, reviewKind, sentenceWords, shuffle, type DayPlan } from "@/lib/english/plan";
import { readEnglish, saveDone, saveFirst, saveMic, saveReview, useEnglish } from "@/lib/english/progress";
import { sayEnglish, sayWord, stopEnglish } from "@/lib/english/speech";
import { useSyncStatus } from "@/lib/learn/sync";
import { canListen } from "@/lib/ox/listen";
import { EnglishGame } from "./EnglishGames";
import { EnglishPic } from "./EnglishPic";
import { CARD, ListenButtons, MAIN_BUTTON, StepBar, SUB_BUTTON } from "./EnglishParts";
import { EnglishQuiz, KnowCheck } from "./EnglishQuiz";
import { BlendCards, SentenceBuild, SoundCards, SoundCheck } from "./Phonics";
import { TodayPoints } from "./RewardPanel";
import { SayIt } from "./SayIt";

type Step = "start" | "mic" | "review" | "meet" | "cards" | "check" | "sounds" | "find" | "blend" | "read" | "again" | "game" | "sentence" | "build" | "end" | "redoCards" | "redoCheck";

/** 계정 기록을 기다리는 최대 시간. 인터넷이 느려도 시작할 수 있게 한다. */
const SYNC_WAIT_MS = 4000;

/** 문장 만들기에 쓸 문장 수 */
const BUILD_MAX = 2;
/** 다시 하기에서 말하는 문장 수 */
const REDO_SENTENCES = 5;

/**
 * 오늘의 학습. 1단계: 복습 → 새 단어 만나기 → 카드 → 확인 놀이 → 1분 게임 → 문장 말하기.
 * 2단계: 복습 → 새 소리 → 소리 찾기 → 소리 합쳐 읽기 → 확인 놀이 → 1분 게임 → 문장 말하기 → 문장 만들기. 새것도 복습도 없는 날은 다시 읽기.
 * 다시 하기: 마친 날에 오늘 단어로 카드 → 확인 놀이 → 게임 → 문장을 연습한다. 진도·별·완료 점수는 바뀌지 않는다.
 * 답할 때마다 저장되어 중간에 멈춰도 이어진다.
 */
export function EnglishSession() {
  const state = useEnglish();
  const { phase } = useSyncStatus();
  const [waited, setWaited] = useState(false);
  const [step, setStep] = useState<Step>("start");
  const [plan, setPlan] = useState<DayPlan | null>(null);
  const [known, setKnown] = useState<EnglishWord[]>([]);
  const [taught, setTaught] = useState<EnglishWord[]>([]);
  const [sentences, setSentences] = useState<EnglishWord[]>([]);
  const [game, setGame] = useState<GameInfo | null>(null);
  /** 다시 하기로 연습하는 단어. null이면 진짜 학습 */
  const [redo, setRedo] = useState<EnglishWord[] | null>(null);
  const [redoCount, setRedoCount] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setWaited(true), SYNC_WAIT_MS);
    return () => {
      clearTimeout(t);
      stopEnglish();
    };
  }, []);

  const go = (next: Step) => {
    stopEnglish();
    setStep(next);
    window.scrollTo({ top: 0 });
  };
  const finish = () => {
    if (!redo) {
      saveDone();
      logLearned();
      markAttend();
    }
    go("end");
  };
  const afterGame = (words: EnglishWord[]) => {
    if (words.length) return go("sentence");
    finish();
  };
  const toSentence = (newWords: EnglishWord[], reviewed: EnglishWord[]) => {
    const words = sentenceWords(newWords, reviewed, readEnglish());
    setSentences(words);
    // 멈췄다가 이어 하는 날에는 게임을 다시 하지 않는다.
    const day = dayNumber();
    const next = midPlayed(readGamePlays(), day) ? null : gameOfDay(readEnglish(), day);
    setGame(next);
    if (next) return go("game");
    afterGame(words);
  };
  const toNew = (p: DayPlan) => {
    if (p.fresh.length) return go("meet");
    if (p.lesson) {
      // 단어 몇 개를 이미 확인한 차시는 소리를 다시 배우지 않고 이어 한다.
      const { lesson, words } = p.lesson;
      return go(lesson.sounds.length && words.length === lesson.words.length ? "sounds" : "blend");
    }
    if (p.again.length) return go("again");
    toSentence([], p.review);
  };
  const beginRedo = () => {
    const s = readEnglish();
    const day = dayNumber();
    const words = redoWords(s, day);
    setPlan(planDay(s, day));
    setRedo(words);
    setSentences(words.slice(0, REDO_SENTENCES));
    // 할 때마다 다른 게임이 나오게 한다.
    setGame(gameOfDay(s, day + redoCount + 1));
    setRedoCount(redoCount + 1);
    go("redoCards");
  };
  const begin = () => {
    const p = planDay(readEnglish(), dayNumber());
    setPlan(p);
    if (p.review.length) go("review");
    else toNew(p);
  };

  if (step === "start") {
    const p = planDay(state, dayNumber());
    if (p.done) {
      return (
        <div className={`flex flex-col items-center gap-4 text-center ${CARD}`}>
          <span className="text-6xl" aria-hidden="true">🌙</span>
          <p className="text-lg font-bold text-[var(--ink)]">오늘의 학습을 다 했어요!</p>
          <Link href="/english/play" className={MAIN_BUTTON}>🎮 놀이방 가기</Link>
          <button type="button" onClick={beginRedo} className={SUB_BUTTON}>🔄 오늘 배운 것 다시 하기</button>
          <Link href="/english/words" className={SUB_BUTTON}>단어장 보기</Link>
        </div>
      );
    }
    const loading = phase === "loading" && !waited;
    return (
      <div className={`flex flex-col gap-4 ${CARD}`}>
        <ul className="flex flex-col gap-2 text-[17px] text-[var(--ink)]">
          {p.review.length > 0 && <li>🔁 복습할 단어 {p.review.length}개</li>}
          {p.fresh.length > 0 && <li>✨ 새 단어 {Math.min(p.newLimit, p.fresh.length)}개</li>}
          {p.lesson && (
            <li>
              🔤 {p.lesson.lesson.sounds.length ? "새 소리 " : ""}
              <b lang="en">{p.lesson.lesson.title}</b> · 읽을 단어 {p.lesson.words.length}개
            </li>
          )}
          {p.again.length > 0 && <li>📖 배운 단어 다시 읽기 {p.again.length}개</li>}
          {p.backlog && <li className="text-[15px] text-[var(--ink-soft)]">복습할 단어가 많아서 오늘은 새것을 쉬어요.</li>}
          <li>🎮 1분 게임</li>
          <li>💬 문장 따라 말하기</li>
        </ul>
        <p className="text-sm text-[var(--ink-soft)]">🔊 소리가 나와요. 소리를 켜 주세요.</p>
        <button type="button" disabled={loading} onClick={() => (state.mic === null && canListen() ? go("mic") : begin())} className={MAIN_BUTTON}>
          {loading ? "기록을 불러오는 중…" : p.started ? "이어서 하기" : "시작하기"}
        </button>
      </div>
    );
  }

  if (step === "mic") {
    const choose = (on: boolean) => {
      saveMic(on);
      begin();
    };
    return (
      <div className={`flex flex-col gap-4 break-keep ${CARD}`}>
        <h2 className="font-display text-xl font-bold text-[var(--ink)]">부모님께 여쭤봐요 🎤</h2>
        <p className="leading-relaxed text-[var(--ink-soft)]">
          아이가 영어를 따라 말하면 마이크로 듣고 알려 줘요. 아이가 자기 목소리를 들어 볼 수 있게 녹음도 하는데, 이 화면에서만 들을 수 있고 저장하거나 보내지 않아요. 다만 말을 알아듣는 기능은 브라우저에 따라 목소리가 브라우저 회사(구글, 애플 등)의 서버에서 글자로 바뀔 수 있어요.
        </p>
        <p className="text-sm text-[var(--ink-soft)]">마이크 없이도 모두 배울 수 있고, 초등영어 첫 화면에서 언제든 바꿀 수 있어요.</p>
        <button type="button" onClick={() => choose(true)} className={MAIN_BUTTON}>부모님이 동의해요 · 마이크 켜기</button>
        <button type="button" onClick={() => choose(false)} className={SUB_BUTTON}>마이크 없이 하기</button>
      </div>
    );
  }

  if (!plan) return null;
  const mic = state.mic === 1;

  if (redo && step === "redoCards") return <SayCards key={`redo${redoCount}`} title="다시 하기" words={redo} mic={mic} onDone={() => go("redoCheck")} />;
  if (redo && step === "redoCheck") {
    return (
      <EnglishQuiz
        key={`redo${redoCount}`}
        title="확인 놀이"
        items={shuffle(redo).map((word) => ({ word, kind: isRead(word) ? "read" : "pic" }))}
        onFirst={() => {}}
        onDone={() => (game ? go("game") : afterGame(sentences))}
      />
    );
  }
  if (step === "review") {
    return (
      <EnglishQuiz
        key="review"
        title="복습"
        items={plan.review.map((word) => ({ word, kind: reviewKind(state, word) }))}
        onFirst={saveReview}
        onDone={() => {
          logReviewed();
          toNew(plan);
        }}
      />
    );
  }
  if (step === "meet") {
    return (
      <KnowCheck
        words={plan.fresh}
        limit={plan.newLimit}
        onDone={(k, u) => {
          setKnown(k);
          setTaught(u);
          go(u.length ? "cards" : "check");
        }}
      />
    );
  }
  if (step === "cards") return <SayCards key="cards" title="새 단어" words={taught} mic={mic} onDone={() => go("check")} />;
  if (step === "check") {
    return <CheckStep known={known} taught={taught} onDone={() => toSentence(taught, plan.review)} />;
  }
  if (plan.lesson && step === "sounds") return <SoundCards sounds={plan.lesson.lesson.sounds} onDone={() => go("find")} />;
  if (plan.lesson && step === "find") return <SoundCheck sounds={plan.lesson.lesson.sounds} lessonId={plan.lesson.lesson.id} onDone={() => go("blend")} />;
  if (plan.lesson && step === "blend") return <BlendCards words={plan.lesson.words} mic={mic} onDone={() => go("read")} />;
  if (plan.lesson && step === "read") {
    const { words } = plan.lesson;
    return (
      <EnglishQuiz
        key="read"
        title="확인 놀이"
        items={words.map((word) => ({ word, kind: "read" }))}
        onFirst={(word, ok) => saveFirst(word, false, ok)}
        onDone={() => {
          setTaught(words);
          toSentence(words, plan.review);
        }}
      />
    );
  }
  if (step === "again") {
    return (
      <EnglishQuiz
        key="again"
        title="다시 읽기"
        items={plan.again.map((word, i) => ({ word, kind: i % 2 ? "spell" : "read" }))}
        onFirst={() => {}}
        onDone={() => toSentence([], plan.again)}
      />
    );
  }
  if (step === "game" && game) return <EnglishGame game={game} mid practice={redo !== null} onExit={() => afterGame(sentences)} />;
  if (step === "build") return <SentenceBuild words={sentences.slice(0, BUILD_MAX)} onDone={finish} />;
  if (step === "sentence") {
    return (
      <SayCards
        key="sentence"
        title="문장 말하기"
        words={sentences}
        sentence
        mic={mic}
        onDone={() => (sentences.some(isRead) ? go("build") : finish())}
      />
    );
  }

  const met = redo ?? [...taught, ...known];
  return (
    <div className="flex flex-col gap-4">
      <div className={`flex flex-col items-center gap-3 text-center ${CARD}`}>
        <span className="text-6xl" aria-hidden="true">🏆</span>
        <p className="font-display text-2xl font-bold text-[var(--ink)]">{redo ? "다시 하기 끝!" : "오늘의 학습 끝!"}</p>
        <p className="text-[var(--ink-soft)]">
          {redo ? `${redo.length}개를 한 번 더 연습했어요` : [plan.review.length && `복습 ${plan.review.length}개`, taught.length && `새 단어 ${taught.length}개`, known.length && `알고 있던 단어 ${known.length}개`, plan.again.length && `다시 읽은 단어 ${plan.again.length}개`].filter(Boolean).join(" · ")}
        </p>
      </div>
      <AttendNudge />
      {!redo && <TodayPoints />}
      {met.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {met.map((w) => (
            <button key={w.id} type="button" onClick={() => sayWord(w)} className="flex flex-col items-center gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
              <EnglishPic word={w} size={52} />
              <span lang="en" className="break-all font-bold text-[var(--ink)]">{w.id}</span>
            </button>
          ))}
        </div>
      )}
      <Link href="/english/play" className={`text-center ${MAIN_BUTTON}`}>🎮 놀이방 가기</Link>
      <button type="button" onClick={beginRedo} className={SUB_BUTTON}>🔄 오늘 배운 것 다시 하기</button>
      <Link href="/english" className={`text-center ${SUB_BUTTON}`}>영어 홈으로</Link>
    </div>
  );
}

function CheckStep({ known, taught, onDone }: { known: EnglishWord[]; taught: EnglishWord[]; onDone: () => void }) {
  // 이미 아는 단어는 그림 찾기를 맞혔으니 소리 고르기로 한 번 더 본다.
  const [items] = useState(() =>
    shuffle([...taught.map((word) => ({ word, kind: "pic" as const })), ...known.map((word) => ({ word, kind: "sound" as const }))]),
  );
  return <EnglishQuiz title="확인 놀이" items={items} onFirst={(word, ok) => saveFirst(word, known.includes(word), ok)} onDone={onDone} />;
}

/** 단어(또는 문장) 카드를 한 장씩: 보기 → 듣기 → 따라 말하기 */
function SayCards({ title, words, sentence = false, mic, onDone }: { title: string; words: EnglishWord[]; sentence?: boolean; mic: boolean; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const [ko, setKo] = useState(false);
  const word = words[index];

  useEffect(() => {
    if (sentence) sayEnglish(word.sentence);
    else sayWord(word);
    return stopEnglish;
  }, [word, sentence]);

  return (
    <div className="flex flex-col gap-4">
      <StepBar title={title} now={index} total={words.length} />
      <div className={`flex flex-col items-center gap-4 ${CARD}`}>
        <EnglishPic word={word} size={sentence ? 110 : 150} />
        <p lang="en" className={`text-center font-bold text-[var(--ink)] ${sentence ? "text-[clamp(24px,6vw,34px)]" : "text-[clamp(34px,9vw,52px)]"}`}>
          {sentence ? word.sentence : word.id}
        </p>
        {(sentence || !word.label) && (
          <button type="button" onClick={() => setKo(true)} disabled={ko} className={`min-h-10 break-keep px-4 text-[17px] text-[var(--ink-soft)] ${ko ? "" : "rounded-full bg-[var(--surface-soft)] font-semibold"}`}>
            {ko ? (sentence ? word.sentenceKo : word.ko) : "💡 뜻 보기"}
          </button>
        )}
        <ListenButtons word={word} sentence={sentence} />
        <SayIt
          key={word.id}
          word={word}
          sentence={sentence}
          mic={mic}
          onNext={() => {
            if (index + 1 >= words.length) return onDone();
            setKo(false);
            setIndex(index + 1);
          }}
        />
      </div>
    </div>
  );
}
