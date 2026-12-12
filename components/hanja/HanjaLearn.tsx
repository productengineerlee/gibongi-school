"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { label, type Hanja } from "@/lib/hanja/data";
import { setQuery, useHanjaSet } from "@/lib/hanja/sets";
import { callName, josa } from "@/lib/hanja/speech";
import { useChildName, useMounted } from "@/lib/hanja/store";
import { StrokeBoard, type BoardMode } from "./StrokeBoard";
import { Loading, TutorBubble, useTutor } from "./Tutor";

const OOPS = ["앗, 아쉬워! 다시 써 볼까?", "괜찮아, 반짝이는 획을 보고 다시 해 보자!", "순서가 달라! 한 번 더!"];
const NICE = ["좋아!", "멋져!", "바로 그거야!", "잘하고 있어!"];
/** 판을 살짝 흔든다. 다시 그리지 않도록 클래스만 바꾼다. */
function shakeIt(el: HTMLElement | null) {
  if (!el) return;
  el.classList.remove("hj-shake");
  void el.offsetWidth;
  el.classList.add("hj-shake");
}
const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];

export function HanjaLearn({ dayParam, dateParam }: { dayParam: number | null; dateParam: string | null }) {
  const mounted = useMounted();
  const [name] = useChildName();
  if (!mounted) return <div className="h-60" />;
  return <LearnLoader dayParam={dayParam} dateParam={dateParam} name={name || "친구"} />;
}

function LearnLoader({ dayParam, dateParam, name }: { dayParam: number | null; dateParam: string | null; name: string }) {
  const s = useHanjaSet(dayParam, dateParam);
  if (!s) return <Loading />;
  const key = s.set.map((h) => h.char).join("");
  return <Learn key={key} set={s.set} name={name} quizHref={`/hanja/quiz${setQuery(s)}`} />;
}

function intro(h: Hanja) {
  const l = label(h);
  return `이 한자는 '${l}'${josa(l, "이야", "야")}. 획순을 잘 봐!`;
}

function Learn({ set, name, quizHref }: { set: Hanja[]; name: string; quizHref: string }) {
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<BoardMode>("watch");
  const [runId, setRunId] = useState(0);
  const [done, setDone] = useState(false);
  const [traced, setTraced] = useState(0);
  const shakeRef = useRef<HTMLDivElement>(null);
  const { message, mood, say } = useTutor(intro(set[0]));
  const h = set[index];

  function goTo(i: number) {
    setIndex(i);
    setMode("watch");
    setRunId((r) => r + 1);
    setDone(false);
    say(intro(set[i]));
  }

  if (index >= set.length) {
    return (
      <div className="flex flex-col items-center gap-6">
        <TutorBubble message={message} mood={mood} gems={4} onTap={() => say(message)} />
        <div className="grid w-full grid-cols-3 gap-3 sm:grid-cols-5">
          {set.map((x) => (
            <div key={x.char} className="hj-pop flex flex-col items-center rounded-2xl border-2 border-[#E9C46A] bg-[#FFFDF6] py-4">
              <span className="font-display text-5xl text-[#1C2A3A]">{x.char}</span>
              <span className="text-sm text-[#5B4A1A]">{label(x)}</span>
            </div>
          ))}
        </div>
        <div className="grid w-full grid-cols-2 gap-3">
          <button type="button" onClick={() => goTo(0)} className="rounded-2xl border-2 border-[#2F8F64] py-4 text-lg font-bold text-[#2F8F64]">
            처음부터 다시
          </button>
          <Link href={quizHref} className="rounded-2xl bg-[#E2B53A] py-4 text-center text-lg font-bold text-[#3D2E05]">
            퀴즈 풀러 가기
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between text-sm text-[var(--ink-faint)]">
        <span>
          {index + 1} / {set.length}
        </span>
        <div className="flex max-w-[70%] flex-1 justify-end gap-1">
          {set.map((x, i) => (
            <span key={x.char} className={`h-2 max-w-8 flex-1 rounded-full ${i < index ? "bg-[#2F8F64]" : i === index ? "bg-[#E2B53A]" : "bg-[var(--border)]"}`} />
          ))}
        </div>
      </div>

      <TutorBubble message={message} mood={mood} gems={Math.round((index / set.length) * 4)} onTap={() => say(message)} size={100} />

      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <div className="flex-1" ref={shakeRef}>
          <StrokeBoard
            char={h.char}
            mode={mode}
            runId={runId}
            onCorrect={(_n, _m, remaining) => {
              if (remaining > 0) say(`${pick(NICE)} ${remaining}획 남았어.`, "idle", { voice: false });
            }}
            onMistake={() => {
              shakeIt(shakeRef.current);
              say(pick(OOPS), "oops");
            }}
            onComplete={() => {
              setDone(true);
              setTraced((t) => t + 1);
              say(`${callName(name)}, 잘했어! '${h.char}'${josa(label(h), "을", "를")} 다 썼어!`, "happy");
            }}
          />
        </div>

        <div className="flex flex-1 flex-col gap-3">
          <div className="flex items-end gap-3">
            <span className="font-display text-6xl leading-none text-[var(--ink)]">{h.char}</span>
            <div className="flex flex-col">
              <span className="text-2xl font-bold text-[var(--ink)]">{label(h)}</span>
              <span className="text-sm text-[var(--ink-faint)]">총 {h.strokes}획</span>
            </div>
          </div>
          <p className="text-[15px] leading-relaxed text-[var(--ink-soft)]">{h.story}</p>
          <ul className="flex flex-col gap-1">
            {h.words.map((w) => (
              <li key={w.word} className="text-sm text-[var(--ink-soft)]">
                <b className="text-[var(--ink)]">
                  {w.word}({w.hanja})
                </b>{" "}
                {w.meaning}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {mode === "watch" ? (
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => setRunId((r) => r + 1)} className="rounded-2xl border-2 border-[var(--border)] py-4 text-lg font-bold text-[var(--ink-soft)]">
            획순 다시 보기
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("trace");
              setDone(false);
              setRunId((r) => r + 1);
              say("이제 흐린 글자 위에 순서대로 따라 써 봐!");
            }}
            className="rounded-2xl bg-[#2F8F64] py-4 text-lg font-bold text-white"
          >
            따라 쓰기
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              setDone(false);
              setRunId((r) => r + 1);
              say("한 번 더 써 보자!", "idle", { voice: false });
            }}
            className="rounded-2xl border-2 border-[var(--border)] py-4 text-lg font-bold text-[var(--ink-soft)]"
          >
            한 번 더 쓰기
          </button>
          <button
            type="button"
            disabled={!done && traced === 0}
            onClick={() => {
              setTraced(0);
              if (index + 1 >= set.length) {
                setIndex(set.length);
                say(`오늘의 한자를 다 배웠어! 이제 퀴즈로 실력을 보여줘!`, "happy");
              } else goTo(index + 1);
            }}
            className="rounded-2xl bg-[#E2B53A] py-4 text-lg font-bold text-[#3D2E05] disabled:opacity-40"
          >
            {index + 1 >= set.length ? "다 배웠어요" : "다음 한자"}
          </button>
        </div>
      )}
    </div>
  );
}
