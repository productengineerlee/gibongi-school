"use client";

import { useState } from "react";
import { ChoicePad, NumberPad } from "./AnswerPad";
import { Scene } from "./Scene";
import { BANKS, judgeItem, makeItem, templateIdFor, type ItemLevel, type QuizItem } from "@/lib/tutor/items";
import { objectiveById } from "@/lib/tutor/curriculum";
import { challengeTemplates, makeChallengeItem } from "@/lib/tutor/challenge-items";

/**
 * 개발용: 수업 퀴즈 문제 틀 미리보기 (/tutor/dev?view=items).
 * 학습목표·난이도·씨앗을 바꿔 가며 문제, 정답, 함정 답, 힌트 사다리, 풀이를 보고, 답을 눌러 채점해 본다.
 * 도전 문제(있으면)는 맨 아래에 난이도와 상관없이 보여 준다 (힌트는 L2까지만 쓴다).
 */
export function QuizGallery() {
  const ids = Object.keys(BANKS);
  const [objectiveId, setObjectiveId] = useState(ids[0]);
  const [level, setLevel] = useState<ItemLevel>(2);
  const [seed, setSeed] = useState(7);
  const bank = BANKS[objectiveId];
  const templates = [templateIdFor(objectiveId, "calc"), templateIdFor(objectiveId, "story"), ...bank.think.map((_, i) => templateIdFor(objectiveId, "think", i))];
  const o = objectiveById(objectiveId);
  return (
    <div className="flex flex-col gap-4 px-4">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <select value={objectiveId} onChange={(e) => setObjectiveId(e.target.value)} className="rounded border px-2 py-1">
          {ids.map((id) => (
            <option key={id} value={id}>
              {id} {objectiveById(id).calc}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1">
          난이도
          {([1, 2, 3] as const).map((lv) => (
            <button key={lv} type="button" onClick={() => setLevel(lv)} className={`rounded border px-2 py-0.5 ${lv === level ? "bg-[var(--ink)] text-[var(--surface)]" : ""}`}>
              {lv}
            </button>
          ))}
        </label>
        <label className="flex items-center gap-1">
          씨앗
          <input type="number" value={seed} onChange={(e) => setSeed(Number(e.target.value) || 0)} className="w-20 rounded border px-2 py-1" />
        </label>
        <button type="button" onClick={() => setSeed((s) => s + 1)} className="rounded border px-2 py-1">
          다음 씨앗
        </button>
      </div>
      <p className="text-sm text-[var(--ink-soft)]">
        계산: {o.calc} · 생각: {o.think} · 오개념: {o.misconceptions.map((m) => `${m.id.split(":")[1]}) ${m.text}`).join(", ") || "없음"}
      </p>
      {templates.map((tid) => (
        <ItemCard key={`${tid}-${level}-${seed}`} item={makeItem(tid, level, seed)} />
      ))}
      {challengeTemplates(objectiveId).map((tid) => (
        <ItemCard key={`${tid}-${seed}`} item={makeChallengeItem(tid, seed)} />
      ))}
    </div>
  );
}

const VERDICT_LABEL = { strong: "강한 정답", weak: "약한 정답", wrong: "오답" } as const;

function ItemCard({ item }: { item: QuizItem }) {
  const [result, setResult] = useState<string | null>(null);
  const answer = (given: string) => {
    const j = judgeItem(item, { given, seconds: 3 });
    setResult(`${given} → ${VERDICT_LABEL[j.verdict]}${j.misconceptionId ? ` · 오개념 ${j.misconceptionId}` : ""}`);
  };
  return (
    <section className="flex flex-col items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="self-stretch text-xs text-[var(--ink-faint)]">
        {item.templateId} · {item.kind === "think" ? "생각" : item.kind === "story" ? "이야기" : "계산"} · 난이도 {item.kind === "think" ? "-" : item.level} · {item.format} · 정답{" "}
        <b className="text-[var(--ink)]">{item.answer}</b>
        {Object.keys(item.traps).length > 0 && ` · 함정 ${Object.entries(item.traps).map(([k, v]) => `${k}→${v}`).join(", ")}`}
      </div>
      <p className="break-keep text-center text-[17px]">{item.say}</p>
      {item.scene && <Scene scene={item.scene} />}
      {item.choices ? <ChoicePad choices={item.choices} scene={item.scene} onPick={answer} /> : <NumberPad onSubmit={answer} />}
      {result && <p className="text-sm font-semibold text-[var(--ink)]">{result}</p>}
      <ol className="self-stretch text-sm text-[var(--ink-soft)]">
        {item.hints.map((h, i) => (
          <li key={i}>
            <b>L{i + 1}</b> {h}
          </li>
        ))}
        <li>
          <b>풀이</b> {item.reveal}
        </li>
      </ol>
    </section>
  );
}
