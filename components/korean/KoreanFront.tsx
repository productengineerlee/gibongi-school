"use client";

import { LearnBar } from "@/components/learn/LearnBar";
import { TutorHeader } from "@/components/tutor/TutorChrome";
import type { Band } from "@/lib/korean/plan";
import { saveBand, useKorean } from "@/lib/korean/progress";
import { Home34 } from "./Home34";
import { KoreanHome } from "./KoreanHome";

const BANDS: { band: Band; label: string; title: string; minutes: number }[] = [
  { band: 1, label: "1·2학년", title: "듣고, 맞추고, 받아써요", minutes: 10 },
  { band: 3, label: "3·4학년", title: "뜻을 짐작하고, 글을 읽어요", minutes: 15 },
];

/** 초등국어 첫 화면: 학년 묶음을 고르면 그 묶음의 홈이 나온다. 고르지 않았으면 1·2학년이다. */
export function KoreanFront() {
  const { band } = useKorean();
  const { title, minutes } = BANDS.find((b) => b.band === band)!;
  return (
    <>
      <TutorHeader eyebrow="초등국어" title={title} lede={`하루 ${minutes}분이면 돼요. 배운 낱말은 잊을 만할 때 다시 나와요.`} />
      <LearnBar />
      <div role="group" aria-label="학년 고르기" className="grid grid-cols-2 gap-1 rounded-2xl bg-[var(--surface-soft)] p-1">
        {BANDS.map((b) => (
          <button
            key={b.band}
            type="button"
            aria-pressed={b.band === band}
            onClick={() => b.band !== band && saveBand(b.band)}
            className={`min-h-12 rounded-xl text-lg font-bold ${b.band === band ? "bg-[var(--prime)] text-[var(--surface)]" : "text-[var(--ink-soft)] hover:text-[var(--ink)]"}`}
          >
            {b.label}
          </button>
        ))}
      </div>
      {band === 3 ? <Home34 /> : <KoreanHome />}
    </>
  );
}
