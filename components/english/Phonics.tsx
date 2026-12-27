"use client";

import { useEffect, useState } from "react";
import type { ReadWord, Sound } from "@/content/english/phonics";
import type { EnglishWord } from "@/content/english/words";
import { makeSoundQuestion, shuffle } from "@/lib/english/plan";
import { sayEnglish, sayWord, stopEnglish } from "@/lib/english/speech";
import { playCorrect } from "@/lib/sound";
import { EnglishPic } from "./EnglishPic";
import { CARD, ListenButtons, MAIN_BUTTON, StepBar, SUB_BUTTON, useEnglishVoice } from "./EnglishParts";
import { SayIt } from "./SayIt";
import { TilePicker } from "./TilePicker";

/** 단어에서 배우는 소리 자리만 색으로 보여 준다 */
export function MarkedWord({ word, sound }: { word: string; sound: Sound }) {
  const cut = sound.at === "start" ? 0 : word.length - sound.g.length;
  return (
    <span lang="en">
      {word.slice(0, cut)}
      <span className="text-[var(--prime)]">{word.slice(cut, cut + sound.g.length)}</span>
      {word.slice(cut + sound.g.length)}
    </span>
  );
}

/** 소리 하나를 진짜 단어 셋으로 들려준다. 낱소리만 읽히면 기기 음성이 글자 이름으로 읽는다. */
export const saySound = (s: Sound) => sayEnglish(s.examples.join(". "), true);

/** 새 소리 카드: 글자, 그 소리로 시작하는(끝나는) 단어 셋, 소리 내는 법 */
export function SoundCards({ sounds, onDone }: { sounds: Sound[]; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const sound = sounds[index];
  useEffect(() => {
    saySound(sound);
    return stopEnglish;
  }, [sound]);

  return (
    <div className="flex flex-col gap-4">
      <StepBar title="새 소리" now={index} total={sounds.length} />
      <div className={`flex flex-col items-center gap-4 ${CARD}`}>
        <p lang="en" className="text-[clamp(72px,22vw,120px)] font-bold leading-none text-[var(--prime)]">
          {sound.g}
        </p>
        <p className="break-keep text-center text-lg font-bold text-[var(--ink)]">{sound.at === "start" ? "단어의 첫소리를 잘 들어 봐요" : "단어의 끝소리를 잘 들어 봐요"}</p>
        <button type="button" onClick={() => saySound(sound)} className={SUB_BUTTON}>
          🔊 모두 듣기
        </button>
        <div className="grid w-full grid-cols-3 gap-2">
          {sound.examples.map((w) => (
            <button key={w} type="button" onClick={() => sayEnglish(w, true)} className="rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-1 py-4 text-xl font-bold text-[var(--ink)] hover:border-[var(--prime)]">
              <MarkedWord word={w} sound={sound} />
            </button>
          ))}
        </div>
        <p className="break-keep text-center leading-relaxed text-[var(--ink-soft)]">💡 {sound.hint}</p>
      </div>
      <button type="button" onClick={() => (index + 1 >= sounds.length ? onDone() : setIndex(index + 1))} className={MAIN_BUTTON}>
        다음 →
      </button>
    </div>
  );
}

/** 소리 찾기 놀이: 단어를 듣고 첫소리(끝소리) 글자를 고른다. 진도에는 쓰지 않는다. */
export function SoundCheck({ sounds, lessonId, onDone }: { sounds: Sound[]; lessonId: string; onDone: () => void }) {
  // 새 소리가 적은 날은 소리마다 두 번 묻는다.
  const [questions] = useState(() => shuffle(sounds.length > 2 ? sounds : [...sounds, ...sounds]).map((s) => makeSoundQuestion(s, lessonId)));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const voice = useEnglishVoice();
  const q = questions[index];
  const ok = picked === q.sound.g;

  useEffect(() => {
    sayEnglish(q.word);
    return stopEnglish;
  }, [q]);

  return (
    <div className="flex flex-col gap-4">
      <StepBar title="소리 찾기" now={index} total={questions.length} />
      <div className={`flex flex-col items-center gap-3 text-center ${CARD}`}>
        <p className="break-keep text-lg font-bold text-[var(--ink)]">{q.sound.at === "start" ? "어떤 글자 소리로 시작해요?" : "어떤 글자 소리로 끝나요?"}</p>
        {(!voice || picked) && (
          <p className="text-3xl font-bold text-[var(--ink)]">
            <MarkedWord word={q.word} sound={q.sound} />
          </p>
        )}
        <div className="flex justify-center gap-2">
          <button type="button" onClick={() => sayEnglish(q.word)} className={SUB_BUTTON}>
            🔊 듣기
          </button>
          <button type="button" onClick={() => sayEnglish(q.word, true)} className={SUB_BUTTON}>
            🐢 느리게
          </button>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {q.choices.map((g) => (
          <button
            key={g}
            type="button"
            lang="en"
            disabled={picked !== null}
            onClick={() => {
              setPicked(g);
              if (g === q.sound.g) playCorrect();
              else sayEnglish(q.word, true);
            }}
            className={`rounded-2xl border-2 py-5 text-4xl font-bold text-[var(--ink)] ${
              picked === null
                ? "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--prime)]"
                : g === q.sound.g
                  ? "border-[#2E9E5B] bg-[rgba(46,158,91,0.12)]"
                  : "border-[var(--border)] bg-[var(--surface)] opacity-60"
            }`}
          >
            {g}
          </button>
        ))}
      </div>
      {picked !== null && (
        <div role="status" className="flex flex-col items-center gap-3 rounded-2xl bg-[var(--prime-tint)] p-4 text-center">
          <p className="font-display text-xl font-bold text-[var(--ink)]">{ok ? "맞았어요! 🎉" : "괜찮아요. 다시 들어 봐요."}</p>
          <button
            type="button"
            onClick={() => {
              if (index + 1 >= questions.length) return onDone();
              setPicked(null);
              setIndex(index + 1);
            }}
            className={`w-full ${MAIN_BUTTON}`}
          >
            다음 →
          </button>
        </div>
      )}
    </div>
  );
}

const LIGHT_MS = 550;

/** 소리 합쳐 읽기: 먼저 스스로 읽어 보고, 글자를 하나씩 짚은 다음 이어진 소리와 그림을 본다. */
export function BlendCards({ words, mic, onDone }: { words: ReadWord[]; mic: boolean; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  return (
    <div className="flex flex-col gap-4">
      <StepBar title="소리 합쳐 읽기" now={index} total={words.length} />
      <BlendCard key={words[index].id} word={words[index]} mic={mic} onNext={() => (index + 1 >= words.length ? onDone() : setIndex(index + 1))} />
    </div>
  );
}

function BlendCard({ word, mic, onNext }: { word: ReadWord; mic: boolean; onNext: () => void }) {
  /** 지금까지 짚은 글자 수. null이면 아직 시작하지 않음 */
  const [lit, setLit] = useState<number | null>(null);
  const shown = lit !== null && lit > word.parts.length;

  useEffect(() => {
    if (lit === null || lit > word.parts.length) return;
    const t = setTimeout(() => {
      if (lit === word.parts.length) sayWord(word, true);
      setLit(lit + 1);
    }, LIGHT_MS);
    return () => clearTimeout(t);
  }, [lit, word]);
  useEffect(() => stopEnglish, []);

  return (
    <div className={`flex flex-col items-center gap-4 ${CARD}`}>
      <div lang="en" aria-label={word.id} className={`flex justify-center transition-all ${shown ? "gap-0" : "gap-2"}`}>
        {word.parts.map((p, i) => (
          <span
            key={i}
            aria-hidden="true"
            className={`rounded-2xl py-3 text-[clamp(36px,11vw,60px)] font-bold leading-none ${shown ? "px-0.5 text-[var(--ink)]" : "px-4"} ${
              lit !== null && !shown && i < lit ? "bg-[var(--prime)] text-[var(--surface)]" : shown ? "" : "bg-[var(--surface-soft)] text-[var(--ink)]"
            }`}
          >
            {p}
          </span>
        ))}
      </div>
      {!shown ? (
        <>
          <p className="break-keep text-center text-lg font-bold text-[var(--ink)]">{lit === null ? "소리를 이어서 스스로 읽어 봐요" : "소리를 이어 봐요…"}</p>
          <button type="button" disabled={lit !== null} onClick={() => setLit(0)} className={`w-full ${MAIN_BUTTON}`}>
            🔗 소리 합치기
          </button>
        </>
      ) : (
        <>
          <EnglishPic word={word} size={120} />
          <p className="break-keep text-[17px] text-[var(--ink-soft)]">{word.ko}</p>
          <ListenButtons word={word} />
          <SayIt word={word} mic={mic} onNext={onNext} />
        </>
      )}
    </div>
  );
}

const SHOW_AFTER = 2;

/** 문장 만들기: 듣고 낱말을 차례로 놓는다. 두 번 틀리면 답을 보여 준다. 진도에는 쓰지 않는다. */
export function SentenceBuild({ words, onDone }: { words: EnglishWord[]; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  return (
    <div className="flex flex-col gap-4">
      <StepBar title="문장 만들기" now={index} total={words.length} />
      <BuildCard key={words[index].id} word={words[index]} onNext={() => (index + 1 >= words.length ? onDone() : setIndex(index + 1))} />
    </div>
  );
}

function BuildCard({ word, onNext }: { word: EnglishWord; onNext: () => void }) {
  const answer = word.sentence.split(" ");
  const [tiles] = useState(() => shuffle(answer));
  const [misses, setMisses] = useState(0);
  const [ok, setOk] = useState(false);
  const over = ok || misses >= SHOW_AFTER;

  useEffect(() => {
    sayEnglish(word.sentence);
    return stopEnglish;
  }, [word]);

  return (
    <div className={`flex flex-col gap-4 ${CARD}`}>
      <div className="flex justify-center">
        <EnglishPic word={word} size={96} />
      </div>
      <p className="break-keep text-center text-lg font-bold text-[var(--ink)]">잘 듣고 문장을 만들어요</p>
      <p className="break-keep text-center text-[var(--ink-soft)]">{word.sentenceKo}</p>
      <ListenButtons word={word} sentence />
      {!over ? (
        <TilePicker
          key={misses}
          tiles={tiles}
          slots={answer.length}
          disabled={false}
          onSubmit={(picked) => {
            if (picked.join(" ") === word.sentence) {
              playCorrect();
              setOk(true);
            } else {
              setMisses(misses + 1);
              sayEnglish(word.sentence, true);
            }
          }}
        />
      ) : (
        <p lang="en" className="text-center text-[clamp(24px,6vw,34px)] font-bold text-[var(--ink)]">
          {word.sentence}
        </p>
      )}
      <p role="status" className="min-h-7 break-keep text-center font-bold text-[var(--ink)]">
        {ok ? "문장을 만들었어요! 🎉" : misses >= SHOW_AFTER ? "이렇게 말해요. 같이 읽어 봐요!" : misses ? "다시 들어 보고 한 번 더 해 봐요." : ""}
      </p>
      {over && (
        <button type="button" onClick={onNext} className={MAIN_BUTTON}>
          다음 →
        </button>
      )}
    </div>
  );
}
