"use client";

import { useEffect, useState } from "react";
import type { EnglishWord } from "@/content/english/words";
import { isRead, makeQuestion, type EnglishQuestion, type QuizKind } from "@/lib/english/plan";
import { sayWord, stopEnglish } from "@/lib/english/speech";
import { playCorrect } from "@/lib/sound";
import { EnglishPic } from "./EnglishPic";
import { CARD, HearWord, ListenButtons, MAIN_BUTTON, StepBar, SUB_BUTTON } from "./EnglishParts";
import { TilePicker } from "./TilePicker";

type Item = { word: EnglishWord; kind: QuizKind };

const tone = (answered: boolean, isAnswer: boolean, isPicked: boolean) =>
  !answered
    ? isPicked
      ? "border-[var(--prime)] bg-[var(--prime-tint)]"
      : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--prime)]"
    : isAnswer
      ? "border-[#2E9E5B] bg-[rgba(46,158,91,0.12)]"
      : isPicked
        ? "border-[#E0483F] bg-[rgba(224,72,63,0.10)]"
        : "border-[var(--border)] bg-[var(--surface)] opacity-60";

/** 그림 보기 4개 */
function PicChoices({ q, picked, onPick }: { q: EnglishQuestion; picked: string | null; onPick: (id: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {q.choices.map((c, i) => (
        <button
          key={c.id}
          type="button"
          disabled={picked !== null}
          aria-label={`${i + 1}번 그림: ${c.ko}`}
          onClick={() => onPick(c.id)}
          className={`flex min-h-32 items-center justify-center rounded-2xl border-2 p-3 ${tone(picked !== null, c.id === q.word.id, c.id === picked)}`}
        >
          <EnglishPic word={c} size={88} />
        </button>
      ))}
    </div>
  );
}

/** 확인 놀이. 틀린 문제는 끝에 한 번 더 나온다. onFirst는 단어마다 첫 답에만 부른다. */
export function EnglishQuiz({ title, items, onFirst, onDone }: { title: string; items: Item[]; onFirst: (word: EnglishWord, ok: boolean) => void; onDone: () => void }) {
  const [queue, setQueue] = useState(() => items.map((i) => makeQuestion(i.word, i.kind)));
  const [index, setIndex] = useState(0);
  const [touched, setTouched] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const q = queue[index];
  const answered = picked !== null;
  const ok = picked === q.word.id;

  useEffect(() => {
    if (q.kind === "pic" || q.kind === "spell") sayWord(q.word);
    return stopEnglish;
  }, [q]);

  const answer = (id: string) => {
    if (answered) return;
    const right = id === q.word.id;
    setPicked(id);
    if (index < items.length) {
      onFirst(q.word, right);
      if (!right) setQueue((qs) => [...qs, makeQuestion(q.word, q.kind)]);
    }
    if (right) {
      stopEnglish();
      playCorrect();
    } else sayWord(q.word);
  };
  const next = () => {
    if (index + 1 >= queue.length) return onDone();
    setTouched(null);
    setPicked(null);
    setIndex(index + 1);
  };

  return (
    <div className="flex flex-col gap-4">
      <StepBar title={index < items.length ? title : `${title} · 한 번 더`} now={index} total={queue.length} />
      {q.kind === "pic" ? (
        <>
          <div className={`flex flex-col gap-3 text-center ${CARD}`}>
            <p className="text-lg font-bold text-[var(--ink)]">잘 듣고 그림을 골라요</p>
            <HearWord word={q.word} />
          </div>
          <PicChoices q={q} picked={picked} onPick={answer} />
        </>
      ) : q.kind === "read" ? (
        <>
          <div className={`flex flex-col items-center gap-3 text-center ${CARD}`}>
            <p lang="en" className="text-[clamp(40px,12vw,64px)] font-bold leading-none text-[var(--ink)]">{q.word.id}</p>
            <p className="text-lg font-bold text-[var(--ink)]">소리 내어 읽고 그림을 골라요</p>
          </div>
          <PicChoices q={q} picked={picked} onPick={answer} />
        </>
      ) : q.kind === "spell" ? (
        <div className={`flex flex-col gap-4 text-center ${CARD}`}>
          <div className="flex justify-center">
            <EnglishPic word={q.word} size={96} />
          </div>
          <p className="text-lg font-bold text-[var(--ink)]">잘 듣고 글자를 차례로 놓아요</p>
          <HearWord word={q.word} />
          <TilePicker key={index} tiles={q.tiles} slots={isRead(q.word) ? q.word.parts.length : 0} disabled={answered} onSubmit={(p) => answer(p.join(""))} />
        </div>
      ) : (
        <>
          <div className={`flex flex-col items-center gap-3 text-center ${CARD}`}>
            <EnglishPic word={q.word} size={120} />
            <p className="text-lg font-bold text-[var(--ink)]">눌러서 들어 보고, 맞는 것을 골라요</p>
          </div>
          <div className="grid gap-2.5">
            {q.choices.map((c) => (
              <button
                key={c.id}
                type="button"
                disabled={answered}
                aria-pressed={touched === c.id}
                onClick={() => (setTouched(c.id), sayWord(c))}
                className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-xl font-bold text-[var(--ink)] ${tone(answered, c.id === q.word.id, c.id === (picked ?? touched))}`}
              >
                <span aria-hidden="true">🔊</span>
                <span lang="en">{c.id}</span>
              </button>
            ))}
          </div>
          {!answered && (
            <button type="button" disabled={!touched} onClick={() => touched && answer(touched)} className={MAIN_BUTTON}>
              이거예요!
            </button>
          )}
        </>
      )}
      {answered && (
        <div role="status" className="flex flex-col items-center gap-3 rounded-2xl bg-[var(--prime-tint)] p-4 text-center">
          <p className="font-display text-xl font-bold text-[var(--ink)]">{ok ? "맞았어요! 🎉" : "괜찮아요. 다시 들어 봐요."}</p>
          <p className="text-lg text-[var(--ink)]">
            <b lang="en">{q.word.id}</b> · {q.word.ko}
          </p>
          {(!ok || q.kind === "read") && <ListenButtons word={q.word} />}
          <button type="button" onClick={next} className={`w-full ${MAIN_BUTTON}`}>
            다음 →
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * 새 단어를 가르치기 전에 이미 아는지 짧게 본다.
 * 모르는 단어가 limit개 모이거나 후보가 끝나면 마친다.
 */
export function KnowCheck({ words, limit, onDone }: { words: EnglishWord[]; limit: number; onDone: (known: EnglishWord[], unknown: EnglishWord[]) => void }) {
  const [questions] = useState(() => words.map((w) => makeQuestion(w, "pic")));
  const [known, setKnown] = useState<EnglishWord[]>([]);
  const [unknown, setUnknown] = useState<EnglishWord[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const index = known.length + unknown.length;
  const q = questions[index];

  useEffect(() => {
    if (q) sayWord(q.word);
    return stopEnglish;
  }, [q]);

  if (!q) return null;
  const settle = (knew: boolean) => {
    const k = knew ? [...known, q.word] : known;
    const u = knew ? unknown : [...unknown, q.word];
    setPicked(null);
    if (u.length >= limit || k.length + u.length >= words.length) return onDone(k, u);
    setKnown(k);
    setUnknown(u);
  };
  const ok = picked === q.word.id;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm font-semibold text-[var(--ink-soft)]">새 단어 만나기</p>
      <div className={`flex flex-col gap-3 text-center ${CARD}`}>
        <p className="break-keep text-lg font-bold text-[var(--ink)]">이 말을 알아요? 모르면 &ldquo;처음 들어요&rdquo;를 눌러요</p>
        <HearWord word={q.word} />
      </div>
      <PicChoices
        q={q}
        picked={picked}
        onPick={(id) => {
          setPicked(id);
          stopEnglish();
          if (id === q.word.id) playCorrect();
        }}
      />
      {picked === null ? (
        <button type="button" onClick={() => settle(false)} className={SUB_BUTTON}>
          🙋 처음 들어요
        </button>
      ) : (
        <div role="status" className="flex flex-col items-center gap-3 rounded-2xl bg-[var(--prime-tint)] p-4 text-center">
          <p className="font-display text-xl font-bold text-[var(--ink)]">{ok ? "벌써 알고 있네요! 🌟" : "괜찮아요. 이제 같이 배워요!"}</p>
          <button type="button" onClick={() => settle(ok)} className={`w-full ${MAIN_BUTTON}`}>
            다음 →
          </button>
        </div>
      )}
    </div>
  );
}
