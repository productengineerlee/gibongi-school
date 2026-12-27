"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { saveGamePlay } from "@/lib/english/game-store";
import { makeBalloons, makeFrog, makePairs, pairStars, starsFor, type GameInfo } from "@/lib/english/games";
import { readEnglish } from "@/lib/english/progress";
import { sayEnglish, sayWord, stopEnglish } from "@/lib/english/speech";
import { playCorrect } from "@/lib/sound";
import { CARD, HearWord, MAIN_BUTTON, StepBar, SUB_BUTTON, useEnglishVoice } from "./EnglishParts";
import { EnglishPic } from "./EnglishPic";
import { MarkedWord } from "./Phonics";

type Play = { onDone: (stars: number) => void };

/** 화면을 떠나면 취소되는 타이머 */
function useLater() {
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const all = timers.current;
    return () => all.forEach(clearTimeout);
  }, []);
  return useCallback((fn: () => void, ms: number) => {
    timers.current.add(setTimeout(fn, ms));
  }, []);
}

const LANES = ["left-0", "left-1/3", "left-2/3"];
const BALLOON_COLORS = ["#E8584F", "#3E8EDE", "#F2A71B"];
const DELAYS = [[0, 1.4, 0.7], [0.7, 0, 1.4], [1.4, 0.7, 0]];

/** 소리를 듣고 맞는 그림 풍선을 터뜨린다. 잘하면 조금씩 빨라지고, 놓친 풍선은 다시 올라온다. */
function BalloonGame({ onDone }: Play) {
  const [questions] = useState(() => makeBalloons(readEnglish()));
  const [index, setIndex] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [popped, setPopped] = useState(false);
  const [hits, setHits] = useState(0);
  const [streak, setStreak] = useState(0);
  const later = useLater();
  const q = questions[index];

  useEffect(() => {
    sayWord(q.word);
    return stopEnglish;
  }, [q]);

  const pick = (id: string) => {
    if (popped || wrong.includes(id)) return;
    if (id !== q.word.id) {
      setWrong([...wrong, id]);
      setStreak(0);
      sayWord(q.word);
      return;
    }
    const first = wrong.length === 0;
    const total = hits + (first ? 1 : 0);
    setPopped(true);
    setHits(total);
    if (first) setStreak(streak + 1);
    stopEnglish();
    playCorrect();
    later(() => {
      if (index + 1 >= questions.length) return onDone(starsFor(total, questions.length));
      setWrong([]);
      setPopped(false);
      setIndex(index + 1);
    }, 1300);
  };

  return (
    <div className="flex flex-col gap-3">
      <StepBar title="풍선 터뜨리기" now={index} total={questions.length} />
      <div className="flex min-h-14 flex-col items-center justify-center gap-2" role="status">
        {popped ? (
          <p className="text-2xl font-bold text-[var(--ink)]">
            🎉 <span lang="en">{q.word.id}</span> · {q.word.ko}
          </p>
        ) : (
          <HearWord word={q.word} />
        )}
      </div>
      <div className="relative h-[400px] overflow-hidden rounded-3xl bg-gradient-to-b from-[#9FD4F5] to-[#E6F6FE]">
        {q.choices.map((c, i) => {
          const hit = popped && c.id === q.word.id;
          const off = wrong.includes(c.id) || (popped && !hit);
          return (
            <button
              key={`${index}-${c.id}`}
              type="button"
              disabled={popped || off}
              aria-label={`${i + 1}번 풍선: ${c.ko}`}
              onClick={() => pick(c.id)}
              className={`en-rise absolute flex w-1/3 flex-col items-center ${LANES[i]} ${off ? "opacity-30" : ""}`}
              style={{
                animationDuration: `${Math.max(6.5, 11 - streak * 0.6)}s`,
                animationDelay: `${DELAYS[index % DELAYS.length][i]}s`,
                animationPlayState: popped ? "paused" : "running",
              }}
            >
              {hit ? (
                <span aria-hidden="true" className="hj-pop flex h-32 items-center text-7xl">
                  💥
                </span>
              ) : (
                <>
                  <span
                    className="flex h-32 w-[104px] items-center justify-center rounded-[50%] border-[6px] bg-white p-1 [--ink-soft:#3A3A44]"
                    style={{ borderColor: BALLOON_COLORS[i] }}
                  >
                    <EnglishPic word={c} size={c.label ? 48 : 60} />
                  </span>
                  <span aria-hidden="true" className="h-8 w-0.5 bg-[#6B7A8C]" />
                </>
              )}
            </button>
          );
        })}
      </div>
      <p className="min-h-6 text-center font-semibold text-[var(--ink-soft)]">{wrong.length > 0 && !popped ? "괜찮아요. 다시 들어 봐요." : ""}</p>
    </div>
  );
}

/** 카드를 두 장씩 뒤집어 그림과 단어의 짝을 찾는다. 단어 카드는 뒤집을 때 읽어 준다. */
function PairsGame({ onDone }: Play) {
  const [cards] = useState(() => makePairs(readEnglish()));
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const [turns, setTurns] = useState(0);
  const later = useLater();
  const pairs = cards.length / 2;

  useEffect(() => stopEnglish, []);

  const flip = (i: number) => {
    if (open.length === 2 || open.includes(i)) return;
    const card = cards[i];
    if (card.side === "word") sayWord(card.word);
    if (!open.length) return setOpen([i]);
    setOpen([open[0], i]);
    const used = turns + 1;
    setTurns(used);
    if (cards[open[0]].word.id !== card.word.id) return later(() => setOpen([]), 1500);
    playCorrect();
    const all = [...found, card.word.id];
    setFound(all);
    if (card.side === "pic") later(() => sayWord(card.word), 700);
    later(() => (all.length === pairs ? onDone(pairStars(used, pairs)) : setOpen([])), all.length === pairs ? 1800 : 900);
  };

  return (
    <div className="flex flex-col gap-3">
      <StepBar title="짝 맞추기" now={found.length} total={pairs} />
      <div className={`grid gap-2.5 ${pairs > 4 ? "grid-cols-3 sm:grid-cols-4" : "grid-cols-2 sm:grid-cols-4"}`}>
        {cards.map((c, i) => {
          const done = found.includes(c.word.id);
          const up = done || open.includes(i);
          return (
            <button
              key={i}
              type="button"
              disabled={up}
              aria-label={up ? (c.side === "pic" ? `그림: ${c.word.ko}` : c.word.id) : `${i + 1}번 카드 뒤집기`}
              onClick={() => flip(i)}
              className={`flex h-28 items-center justify-center overflow-hidden rounded-2xl border-2 p-1 text-[var(--ink)] ${
                done ? "border-[#2E9E5B] bg-[rgba(46,158,91,0.12)]" : up ? "border-[var(--prime)] bg-[var(--surface)]" : "border-[var(--border)] bg-[var(--prime-tint)] hover:border-[var(--prime)]"
              }`}
            >
              {!up ? (
                <span aria-hidden="true" className="text-3xl">⭐</span>
              ) : c.side === "pic" ? (
                <span className="hj-pop">
                  <EnglishPic word={c.word} size={56} />
                </span>
              ) : (
                <span lang="en" className={`hj-pop font-bold ${c.word.id.length > 7 ? "text-base" : "text-2xl"}`}>
                  {c.word.id}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const SPOTS = ["16.66%", "50%", "83.33%"];

/** 단어를 듣고 첫소리 글자가 적힌 돌로 개구리를 보낸다. */
function FrogGame({ onDone }: Play) {
  const [questions] = useState(() => makeFrog(readEnglish()));
  const [index, setIndex] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [at, setAt] = useState<number | null>(null);
  const [hits, setHits] = useState(0);
  const voice = useEnglishVoice();
  const later = useLater();
  const q = questions[index];

  useEffect(() => {
    sayEnglish(q.word);
    return stopEnglish;
  }, [q]);

  const pick = (g: string, i: number) => {
    if (at !== null || wrong.includes(g)) return;
    if (g !== q.sound.g) {
      setWrong([...wrong, g]);
      sayEnglish(q.word, true);
      return;
    }
    const total = hits + (wrong.length ? 0 : 1);
    setAt(i);
    setHits(total);
    stopEnglish();
    playCorrect();
    later(() => {
      if (index + 1 >= questions.length) return onDone(starsFor(total, questions.length));
      setWrong([]);
      setAt(null);
      setIndex(index + 1);
    }, 1500);
  };

  return (
    <div className="flex flex-col gap-3">
      <StepBar title="개구리 징검다리" now={index} total={questions.length} />
      <div className="flex flex-col items-center gap-2 text-center">
        <p className="break-keep text-lg font-bold text-[var(--ink)]">어떤 글자 소리로 시작해요?</p>
        <p className="min-h-9 text-3xl font-bold text-[var(--ink)]">{(!voice || at !== null) && <MarkedWord word={q.word} sound={q.sound} />}</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => sayEnglish(q.word)} className={SUB_BUTTON}>
            🔊 듣기
          </button>
          <button type="button" onClick={() => sayEnglish(q.word, true)} className={SUB_BUTTON}>
            🐢 느리게
          </button>
        </div>
      </div>
      <div key={index} className="relative h-72 overflow-hidden rounded-3xl bg-gradient-to-b from-[#8FD0EA] to-[#4FA9CF]">
        {q.choices.map((g, i) => (
          <button
            key={g}
            type="button"
            lang="en"
            disabled={at !== null || wrong.includes(g)}
            onClick={() => pick(g, i)}
            className={`absolute top-12 flex h-24 w-[29%] -translate-x-1/2 items-center justify-center rounded-[50%] border-4 border-[#7C8794] bg-[#DDE3EA] text-4xl font-bold text-[#22262E] transition-all duration-500 ${wrong.includes(g) ? "translate-y-6 opacity-30" : ""}`}
            style={{ left: SPOTS[i] }}
          >
            {g}
          </button>
        ))}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -translate-x-1/2 text-6xl leading-none transition-all duration-500 ease-out motion-reduce:transition-none"
          style={at === null ? { left: "50%", top: 212 } : { left: SPOTS[at], top: 8 }}
        >
          🐸
        </span>
      </div>
      <p role="status" className="min-h-6 text-center font-semibold text-[var(--ink-soft)]">
        {at !== null ? "폴짝! 건넜어요 🎉" : wrong.length > 0 ? "괜찮아요. 다시 들어 봐요." : ""}
      </p>
    </div>
  );
}

const BOARDS = { balloon: BalloonGame, pairs: PairsGame, frog: FrogGame };

/** 게임 한 판: 하는 방법 → 게임 → 별. mid면 오늘의 학습 중간에 하는 판이라 건너뛸 수 있다. practice면 별을 저장하지 않는다. */
export function EnglishGame({ game, mid = false, practice = false, onExit }: { game: GameInfo; mid?: boolean; practice?: boolean; onExit: () => void }) {
  const [stage, setStage] = useState<"how" | "play" | "end">("how");
  const [stars, setStars] = useState(0);
  const Board = BOARDS[game.id];
  const leave = mid ? "건너뛰기" : "그만하기";
  const board = useRef<HTMLDivElement>(null);

  // 휴대폰에서 게임판이 한눈에 들어오게 올린다.
  useEffect(() => {
    if (stage === "play") board.current?.scrollIntoView({ block: "start" });
    else window.scrollTo({ top: 0 });
  }, [stage]);

  if (stage === "how") {
    return (
      <div className={`flex flex-col items-center gap-4 text-center ${CARD}`}>
        {mid && <p className="text-sm font-semibold text-[var(--ink-soft)]">잠깐 쉬어 가요 · 1분 게임</p>}
        <span className="text-7xl" aria-hidden="true">{game.emoji}</span>
        <h2 className="font-display text-2xl font-bold text-[var(--ink)]">{game.title}</h2>
        <p className="break-keep text-lg leading-relaxed text-[var(--ink)]">{game.how}</p>
        <button type="button" onClick={() => setStage("play")} className={`w-full ${MAIN_BUTTON}`}>
          게임 시작!
        </button>
        <button type="button" onClick={onExit} className={SUB_BUTTON}>
          {leave}
        </button>
      </div>
    );
  }
  if (stage === "play") {
    return (
      <div ref={board} className="flex min-h-dvh scroll-mt-28 flex-col gap-3">
        <Board
          onDone={(n) => {
            if (!practice) saveGamePlay(game.id, n, mid);
            setStars(n);
            setStage("end");
          }}
        />
        <button type="button" onClick={onExit} className={`self-center ${SUB_BUTTON}`}>
          {leave}
        </button>
      </div>
    );
  }
  return (
    <div role="status" className={`flex flex-col items-center gap-4 text-center ${CARD}`}>
      <p className="hj-pop text-6xl" aria-label={`별 ${stars}개`}>
        {"⭐".repeat(stars)}
      </p>
      <p className="font-display text-2xl font-bold text-[var(--ink)]">{stars === 3 ? "정말 잘했어요!" : "끝까지 해냈어요!"}</p>
      <p className="text-[var(--ink-soft)]">{practice ? "연습이라 별은 모으지 않아요." : `별 ${stars}개를 모았어요.`}</p>
      <button type="button" onClick={onExit} className={`w-full ${MAIN_BUTTON}`}>
        {mid ? "이어서 배우기 →" : "놀이방으로"}
      </button>
    </div>
  );
}
