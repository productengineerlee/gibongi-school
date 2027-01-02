"use client";

import { RULES, hanjaOf } from "@/lib/hanja/grade8";
import { LEARN_LINES } from "@/lib/hanja/lines";
import type { Hanja } from "@/lib/hanja/data";
import { markRule, useChildName, useMounted, useProgress } from "@/lib/hanja/store";
import { Learn } from "./HanjaLearn";

const SET = RULES.map((r) => hanjaOf(r.char)).filter((h): h is Hanja => !!h);

/** 필순 7원칙: 원칙마다 예시 한자를 보고 따라 쓴다. 학습 지도 맨 앞의 필수 단계. */
export function HanjaRules({ startParam }: { startParam: number | null }) {
  const mounted = useMounted();
  const [name] = useChildName();
  const progress = useProgress();
  if (!mounted) return <div className="h-60" />;
  const firstTodo = RULES.findIndex((_, i) => !progress.rules.includes(i));
  const start = startParam !== null && startParam < SET.length ? startParam : Math.max(0, firstTodo);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-2">
        <h1 className="font-display text-xl font-bold text-[var(--ink)]">✍️ 필순 7원칙</h1>
        <span className="font-mono-num text-sm text-[var(--ink-soft)]">
          {progress.rules.length} / {RULES.length} 익힘
        </span>
      </div>
      <Learn
        key={start}
        set={SET}
        start={start}
        name={name || "친구"}
        rules={RULES}
        learnedBefore={RULES.map((_, i) => progress.rules.includes(i))}
        onLearned={markRule}
        finish={{ href: "/hanja", label: "한자 배우러 가기", say: LEARN_LINES.finishRules }}
      />
    </div>
  );
}
