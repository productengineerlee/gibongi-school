"use client";

import { Fragment, useState } from "react";
import { CARD, MAIN_BUTTON, StepBar } from "@/components/english/EnglishParts";
import { TilePicker } from "@/components/english/TilePicker";
import { MARK_NAMES } from "@/content/korean/play";
import { cutUnits, type CutItem34, type FillItem34, type SentenceItem34, type SentenceLesson34, type SortItem34 } from "@/content/korean/sentences34";
import { saveSentence34 } from "@/lib/korean/progress";
import { shuffle } from "@/lib/review";
import { playCorrect } from "@/lib/sound";

/** 이만큼 틀리면 답을 보여 준다 */
const SHOW_AFTER = 2;
const TILE = "min-h-12 break-keep rounded-xl border-2 px-3 py-2 text-lg font-bold text-[var(--ink)]";
const PLAIN = "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--prime)]";
const GOOD = "border-[#2E9E5B] bg-[rgba(46,158,91,0.12)]";
const PARTS = ["bg-[var(--prime-tint)]", "bg-[var(--surface-soft)] outline outline-1 outline-[var(--border)]"];

/** 문장 공부 한 차시: 설명과 보기 → 타일 문제. 다 풀면 기록하고 onDone을 부른다. 소리로 읽어 주지 않는다. */
export function SentenceView34({ lesson, onDone }: { lesson: SentenceLesson34; onDone: (score: number) => void }) {
  const [step, setStep] = useState(-1);
  const [score, setScore] = useState(0);
  const total = lesson.items.length;

  if (step < 0) {
    return (
      <div className={`flex flex-col gap-4 ${CARD}`}>
        <div className="flex flex-col items-center gap-1 text-center">
          <span className="text-5xl" aria-hidden="true">{lesson.emoji}</span>
          <span className="text-sm text-[var(--ink-soft)]">문장 공부 {lesson.no}</span>
          <h2 className="font-display break-keep text-2xl font-bold text-[var(--ink)]">{lesson.title}</h2>
        </div>
        {lesson.lead.map((l) => (
          <p key={l} className="break-keep text-lg leading-relaxed text-[var(--ink)]">{l}</p>
        ))}
        {lesson.examples.map((e) => (
          <div key={e.text} className="flex flex-col gap-2 rounded-2xl border border-[var(--border)] px-4 py-3">
            <p className="flex flex-wrap gap-1.5 break-keep text-xl font-bold leading-relaxed text-[var(--ink)]">
              {e.text.includes("|") ? e.text.split("|").map((t, i) => <span key={t} className={`rounded-lg px-2 ${PARTS[i]}`}>{t}</span>) : e.text}
            </p>
            <p className="break-keep text-[var(--ink-soft)]">{e.note}</p>
          </div>
        ))}
        <button
          type="button"
          onClick={() => {
            setStep(0);
            window.scrollTo({ top: 0 });
          }}
          className={MAIN_BUTTON}
        >
          알겠어요! 문제 풀기
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <StepBar title={`문장 공부 · ${lesson.title}`} now={step} total={total} />
      <ItemCard
        key={step}
        item={lesson.items[step]}
        last={step + 1 >= total}
        onNext={(ok) => {
          const now = score + (ok ? 1 : 0);
          setScore(now);
          if (step + 1 < total) {
            setStep(step + 1);
            window.scrollTo({ top: 0 });
            return;
          }
          saveSentence34(lesson.no, now);
          onDone(now);
        }}
      />
    </div>
  );
}

function ItemCard({ item, last, onNext }: { item: SentenceItem34; last: boolean; onNext: (firstTry: boolean) => void }) {
  const [misses, setMisses] = useState(0);
  const [ok, setOk] = useState(false);
  const over = ok || misses >= SHOW_AFTER;
  const give = (right: boolean) => {
    if (!right) return setMisses(misses + 1);
    playCorrect();
    setOk(true);
  };
  const again = item.kind === "sort" ? "맞은 것은 그대로 두었어요. 나머지를 다시 나누어 봐요." : "괜찮아요, 다시 생각해 봐요.";

  return (
    <div className={`flex flex-col gap-4 ${CARD}`}>
      <p className="break-keep text-center text-[clamp(19px,5.2vw,23px)] font-bold leading-snug text-[var(--ink)]">{item.ask}</p>
      {item.cue && <p className="-mt-1 break-keep rounded-2xl border border-[var(--border)] px-4 py-3 text-center text-lg text-[var(--ink)]">{item.cue}</p>}
      {over ? <Answer item={item} /> : item.kind === "sort" ? <SortTiles item={item} onGive={give} /> : item.kind === "cut" ? <CutTiles item={item} onGive={give} /> : <FillTiles key={misses} item={item} onGive={give} />}
      <div role="status" className="flex min-h-7 flex-col gap-2 break-keep text-center text-[var(--ink)]">
        {(ok || misses > 0) && (
          <>
            <p className="font-bold">{ok ? (misses ? "맞았어요! 다시 해서 해냈어요 🎉" : "맞았어요! 🎉") : over ? "답은 이거예요. 까닭을 같이 읽어 봐요." : again}</p>
            <p className="rounded-2xl bg-[var(--surface-soft)] px-4 py-3 text-left text-[17px] leading-relaxed">💡 {over ? item.why : item.hint}</p>
          </>
        )}
      </div>
      {over && (
        <button type="button" onClick={() => onNext(ok && misses === 0)} className={MAIN_BUTTON}>
          {last ? "다 풀었어요!" : "다음 문제"}
        </button>
      )}
    </div>
  );
}

function Answer({ item }: { item: SentenceItem34 }) {
  if (item.kind === "sort") {
    return (
      <div className="grid gap-2.5">
        {item.bins.map((bin, i) => (
          <div key={bin} className="flex flex-col gap-2 rounded-2xl bg-[var(--surface-soft)] p-3">
            <p className="break-keep font-bold text-[var(--ink)]">{bin}</p>
            <div className="flex flex-wrap gap-2">
              {item.groups[i].map((t) => <span key={t} className={`${TILE} ${GOOD}`}>{t}</span>)}
            </div>
          </div>
        ))}
      </div>
    );
  }
  const box = "whitespace-pre-line break-keep rounded-2xl bg-[var(--surface-soft)] px-4 py-5 text-center text-xl font-bold leading-loose text-[var(--ink)]";
  if (item.kind === "fill") {
    return (
      <p className={box}>
        {item.frame.split("_").map((text, i) => (
          <Fragment key={i}>
            {i > 0 && <mark className={`rounded-md border-2 px-1.5 text-[var(--ink)] ${GOOD}`}>{item.answer[i - 1]}</mark>}
            {text}
          </Fragment>
        ))}
      </p>
    );
  }
  const parts = item.text.split(item.by === "word" ? "|" : " ");
  return (
    <p className={box}>
      {parts.map((p, i) => (
        <Fragment key={i}>
          {i > 0 && (item.by === "word" ? " " : <span className="px-1 text-[#2E9E5B]">∨</span>)}
          {item.by === "word" ? <span className={`rounded-lg px-2 py-1 ${PARTS[i]}`}>{p}</span> : <span className="whitespace-nowrap">{p}</span>}
        </Fragment>
      ))}
    </p>
  );
}

function FillTiles({ item, onGive }: { item: FillItem34; onGive: (ok: boolean) => void }) {
  const [tiles] = useState(() => shuffle([...item.answer, ...item.extra]));
  return <TilePicker lang="ko" tiles={tiles} slots={item.answer.length} frame={item.frame.split("_")} names={MARK_NAMES} disabled={false} onSubmit={(p) => onGive(p.join("/") === item.answer.join("/"))} />;
}

/** 조각을 누르면 그 뒤를 자른다. 두 부분으로 나누는 문제는 자르는 곳이 하나라 다른 곳을 누르면 옮겨 간다 */
function CutTiles({ item, onGive }: { item: CutItem34; onGive: (ok: boolean) => void }) {
  const [{ units, cuts }] = useState(() => cutUnits(item));
  const [picked, setPicked] = useState<number[]>([]);
  const letter = item.by === "letter";
  const press = (i: number) => {
    if (picked.includes(i)) setPicked(picked.filter((x) => x !== i));
    else if (!letter) setPicked([i]);
    else if (picked.length < cuts.length) setPicked([...picked, i]);
  };
  return (
    <>
      <p className="-mt-2 break-keep text-center text-sm text-[var(--ink-soft)]">{letter ? "띄고 싶은 곳 바로 앞 글자를 눌러요. 다시 누르면 없어져요." : "앞부분이 끝나는 낱말을 눌러요."}</p>
      <div className="flex flex-wrap justify-center gap-x-1 gap-y-2.5">
        {units.map((u, i) => {
          const on = picked.includes(i);
          const part = picked.filter((x) => x < i).length % 2;
          return (
            <Fragment key={i}>
              <button
                type="button"
                disabled={i === units.length - 1}
                aria-pressed={on}
                aria-label={`${u} 뒤에서 ${letter ? "띄기" : "나누기"}`}
                onClick={() => press(i)}
                className={`min-h-13 rounded-lg text-xl font-bold text-[var(--ink)] enabled:hover:outline-2 enabled:hover:outline-[var(--prime)] ${letter ? "min-w-10 px-1" : "px-3"} ${picked.length ? PARTS[part] : "bg-[var(--surface-soft)]"}`}
              >
                {u}
              </button>
              {on && <span aria-hidden="true" className="self-center px-0.5 text-xl font-bold text-[var(--prime)]">{letter ? "∨" : "✂️"}</span>}
            </Fragment>
          );
        })}
      </div>
      <button type="button" disabled={picked.length < cuts.length} onClick={() => onGive(cuts.every((c) => picked.includes(c)))} className={MAIN_BUTTON}>
        {letter && picked.length < cuts.length ? `${cuts.length - picked.length}군데 남았어요` : "이거예요!"}
      </button>
    </>
  );
}

/** 타일을 고르고 상자를 누르면 들어간다. 고르지 않으면 남은 첫 타일이 들어간다. 상자 안의 타일을 누르면 나온다 */
function SortTiles({ item, onGive }: { item: SortItem34; onGive: (ok: boolean) => void }) {
  const [tiles] = useState(() => shuffle(item.groups.flatMap((g, bin) => g.map((text) => ({ text, bin })))));
  const [placed, setPlaced] = useState<Record<number, number>>({});
  const [locked, setLocked] = useState<number[]>([]);
  const [chosen, setChosen] = useState<number | null>(null);
  const rest = tiles.map((_, i) => i).filter((i) => placed[i] === undefined);
  const now = chosen !== null && rest.includes(chosen) ? chosen : rest[0];

  const check = () => {
    const right = tiles.map((_, i) => i).filter((i) => placed[i] === tiles[i].bin);
    if (right.length < tiles.length) {
      setLocked(right);
      setPlaced(Object.fromEntries(right.map((i) => [i, placed[i]])));
    }
    onGive(right.length === tiles.length);
  };

  return (
    <>
      <p className="-mt-2 break-keep text-center text-sm text-[var(--ink-soft)]">타일을 고르고, 들어갈 상자를 눌러요.</p>
      {rest.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2">
          {rest.map((i) => (
            <button key={i} type="button" aria-pressed={i === now} onClick={() => setChosen(i)} className={`${TILE} ${i === now ? "border-[var(--prime)] bg-[var(--prime-tint)]" : PLAIN}`}>
              {tiles[i].text}
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-2.5">
        {item.bins.map((bin, b) => (
          <div key={bin} className="flex flex-col gap-2 rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--surface-soft)] p-2">
            <button type="button" disabled={now === undefined} onClick={() => setPlaced({ ...placed, [now]: b })} className="min-h-12 break-keep rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 font-bold text-[var(--ink)] enabled:hover:border-[var(--prime)]">
              {now === undefined ? "" : "⬇️ "}
              {bin}
            </button>
            <div className="flex min-h-12 flex-wrap gap-2">
              {tiles.map((t, i) =>
                placed[i] !== b ? null : (
                  <button
                    key={i}
                    type="button"
                    disabled={locked.includes(i)}
                    aria-label={locked.includes(i) ? `${t.text} 맞음` : `${t.text} 빼기`}
                    onClick={() => setPlaced(Object.fromEntries(Object.entries(placed).filter(([k]) => Number(k) !== i)))}
                    className={`${TILE} ${locked.includes(i) ? GOOD : PLAIN}`}
                  >
                    {t.text}
                  </button>
                ),
              )}
            </div>
          </div>
        ))}
      </div>
      <button type="button" disabled={rest.length > 0} onClick={check} className={MAIN_BUTTON}>
        {rest.length > 0 ? `${rest.length}개 남았어요` : "다 나누었어요!"}
      </button>
    </>
  );
}
