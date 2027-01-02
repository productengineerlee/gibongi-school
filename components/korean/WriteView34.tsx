"use client";

import { useState } from "react";
import { CARD, MAIN_BUTTON, StepBar, SUB_BUTTON } from "@/components/english/EnglishParts";
import { WRITE_KINDS_34, type WriteKind34, type WriteTopic34 } from "@/content/korean/writing34";
import { keepDraft34, readDraft34 } from "@/lib/korean/draft34";
import { cleanLine, hasEnding, lineLength, PARA_MAX, paraFits, partFits } from "@/lib/korean/line";
import { topicOrder34, type Paragraph34 } from "@/lib/korean/plan34";
import { readKorean } from "@/lib/korean/progress";

type Parts = Paragraph34["parts"];
const EMPTY: Parts = ["", "", ""];
const NAMES = ["중심 문장", "뒷받침 문장 하나", "뒷받침 문장 둘"] as const;
const CHIP = "min-h-12 break-keep rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-left text-lg font-bold text-[var(--ink)] hover:border-[var(--prime)]";
const SAFE = <p className="break-keep text-center text-sm text-[var(--ink-soft)]">주소나 전화번호는 쓰지 않아요.</p>;
const top = () => window.scrollTo({ top: 0 });

/**
 * 오늘의 문단 쓰기: 글감 고르기 → 세 문장 쓰기 → 스스로 확인하기. 공책에 써도 된다 (onSave의 parts가 null).
 * 쓰던 글이 있으면 그 글감부터 보여 준다.
 */
export function TodayWrite34({ onSave, onSkip }: { onSave: (no: number, parts: Parts | null) => void; onSkip?: (no: number) => void }) {
  const [draft, setDraft] = useState(readDraft34);
  const [topics] = useState(() => topicOrder34(readKorean().g34.paras));
  const [topic, setTopic] = useState(() => topics.find((t) => t.no === draft?.no) ?? topics[0]);
  const [mode, setMode] = useState<"topic" | "screen" | "paper">("topic");
  const kind = WRITE_KINDS_34[topic.kind];
  const going = draft?.no === topic.no;
  const go = (m: typeof mode) => {
    setDraft(readDraft34());
    setMode(m);
    top();
  };
  const save = (parts: Parts | null) => {
    keepDraft34(topic.no, null);
    onSave(topic.no, parts);
  };

  if (mode === "screen") return <WriteView34 topic={topic} initial={going ? draft.parts : EMPTY} draft onSave={save} onBack={() => go("topic")} backLabel="글감으로 돌아가기" />;
  if (mode === "paper") return <PaperView topic={topic} onSave={() => save(null)} onBack={() => go("topic")} />;
  return (
    <div className={`flex flex-col gap-4 ${CARD}`}>
      <div className="flex flex-col items-center gap-1 text-center">
        <span className="text-5xl" aria-hidden="true">{topic.emoji}</span>
        <span className="text-sm text-[var(--ink-soft)]">{kind.name}</span>
        <h2 className="break-keep text-[clamp(22px,6vw,28px)] font-bold leading-snug text-[var(--ink)]">{topic.title}</h2>
      </div>
      <p className="break-keep text-lg leading-relaxed text-[var(--ink)]">{kind.how}</p>
      <details className="rounded-2xl bg-[var(--surface-soft)] px-4 py-3">
        <summary className="min-h-8 cursor-pointer font-semibold text-[var(--ink-soft)]">💡 이렇게 쓸 수 있어요</summary>
        <div className="mt-2 flex flex-col gap-2">
          {kind.example.map((s, i) => (
            <p key={s} className="break-keep text-lg font-semibold text-[var(--ink)]">
              <span className="block text-sm text-[var(--prime)]">{NAMES[i]}</span>
              {s}
            </p>
          ))}
        </div>
      </details>
      <button type="button" onClick={() => go("screen")} className={MAIN_BUTTON}>{going ? "쓰던 글 이어서 쓰기" : "이 글감으로 쓰기"}</button>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => go("paper")} className={`break-keep ${SUB_BUTTON}`}>📒 공책에 쓰기</button>
        <button type="button" onClick={() => setTopic(topics[(topics.indexOf(topic) + 1) % topics.length])} className={`break-keep ${SUB_BUTTON}`}>🎲 다른 글감</button>
        {onSkip && <button type="button" onClick={() => onSkip(topic.no)} className={`col-span-2 break-keep ${SUB_BUTTON}`}>오늘은 쉴래요</button>}
      </div>
      <details className="rounded-2xl bg-[var(--surface-soft)] px-4 py-3">
        <summary className="min-h-8 cursor-pointer font-semibold text-[var(--ink-soft)]">글감 {topics.length}개 모두 보기</summary>
        {(Object.keys(WRITE_KINDS_34) as WriteKind34[]).map((k) => (
          <div key={k} className="mt-3 flex flex-col gap-2">
            <p className="text-sm font-semibold text-[var(--prime)]">{WRITE_KINDS_34[k].name}</p>
            {topics.filter((t) => t.kind === k).sort((a, b) => a.no - b.no).map((t) => (
              <button
                key={t.no}
                type="button"
                aria-pressed={t === topic}
                onClick={() => {
                  setTopic(t);
                  top();
                }}
                className={`${CHIP} ${t === topic ? "border-[var(--prime)]" : ""}`}
              >
                {t.emoji} {t.title}
              </button>
            ))}
          </div>
        ))}
      </details>
      {SAFE}
    </div>
  );
}

/** 세 문장을 차례로 쓰고 다시 읽는다. 이미 쓴 글을 고칠 때는 다시 읽기부터 시작한다. draft면 쓰던 글을 이 탭에 남긴다 */
export function WriteView34({ topic, initial, draft = false, onSave, onBack, backLabel }: { topic: WriteTopic34; initial: Parts; draft?: boolean; onSave: (parts: Parts) => void; onBack: () => void; backLabel: string }) {
  const [parts, setParts] = useState(initial);
  const clean = parts.map(cleanLine) as Parts;
  const [step, setStep] = useState(() => {
    const first = initial.findIndex((p) => !cleanLine(p));
    return first < 0 ? 3 : first;
  });
  const kind = WRITE_KINDS_34[topic.kind];
  const go = (n: number) => {
    setStep(n);
    top();
  };
  const put = (text: string) => {
    const next = parts.map((p, i) => (i === step ? text : p)) as Parts;
    setParts(next);
    if (draft) keepDraft34(topic.no, next);
  };
  const back = <button type="button" onClick={onBack} className={SUB_BUTTON}>{backLabel}</button>;

  if (step === 3) {
    const open = clean.findIndex((p) => !hasEnding(p));
    return (
      <div className="flex flex-col gap-4">
        <StepBar title="다시 읽기" now={3} total={4} />
        <div className={`flex flex-col gap-4 ${CARD}`}>
          <h2 className="break-keep text-center text-xl font-bold text-[var(--ink)]">{topic.emoji} 내가 쓴 문단을 읽어 봐요</h2>
          <p className="break-keep break-words rounded-2xl bg-[var(--surface-soft)] px-4 py-4 indent-[1em] text-xl font-semibold leading-relaxed text-[var(--ink)]">{clean.join(" ")}</p>
          <div className="grid gap-2">
            {NAMES.map((n, i) => (
              <button key={n} type="button" onClick={() => go(i)} className={`text-left ${SUB_BUTTON}`}>✏️ {n} 고치기</button>
            ))}
          </div>
          {open >= 0 && <p role="status" className="break-keep text-center text-[var(--ink)]">💡 {NAMES[open]} 끝에 문장 부호가 있는지 봐요.</p>}
          {!paraFits(clean) && <p role="status" className="break-keep text-center font-bold text-[var(--composite)]">글이 조금 길어요. 한 문장을 줄여 봐요.</p>}
          <Checks items={kind.checks} disabled={!paraFits(clean)} onDone={() => onSave(clean)} />
          {back}
        </div>
      </div>
    );
  }

  const text = parts[step];
  const line = clean[step];
  const long = !partFits(line, step);
  const starters = step ? kind.starters[step - 1] : [];
  /** 직접 쓴 중심 문장이 사라지지 않게, 비어 있거나 고른 그대로일 때만 바꿀 수 있다 */
  const canPick = step === 0 && (!line || topic.mains.includes(line));
  /** 아직 비어 있는 다른 문장. 없으면 (고치러 온 것이면) 바로 다시 읽기로 간다 */
  const rest = clean.findIndex((p, i) => i !== step && !p);
  return (
    <div className="flex flex-col gap-4">
      <StepBar title={NAMES[step]} now={step} total={4} />
      <div className={`flex flex-col gap-4 ${CARD}`}>
        <p className="break-keep text-center text-sm font-semibold text-[var(--ink-soft)]">{topic.emoji} {topic.title}</p>
        {step > 0 && <p className="break-keep break-words rounded-2xl bg-[var(--surface-soft)] px-4 py-3 text-lg leading-relaxed text-[var(--ink)]">{clean.slice(0, step).join(" ")}</p>}
        <h2 className="break-keep text-center text-[clamp(20px,5.6vw,25px)] font-bold leading-snug text-[var(--ink)]">{step ? topic.asks[step - 1] : "중심 문장을 고르거나 직접 써요"}</h2>
        {canPick && (
          <div className="grid gap-2">
            {topic.mains.map((m) => (
              <button key={m} type="button" aria-pressed={m === line} onClick={() => put(m)} className={`${CHIP} ${m === line ? "border-[var(--prime)] bg-[var(--prime-tint)]" : ""}`}>{m}</button>
            ))}
          </div>
        )}
        <textarea
          key={step}
          value={text}
          onChange={(e) => put(e.target.value)}
          rows={3}
          lang="ko"
          autoComplete="off"
          aria-label={NAMES[step]}
          aria-describedby="part-help"
          placeholder={step ? `${starters[0]} …` : "내 문장으로 써도 좋아요"}
          className="w-full resize-none break-keep rounded-2xl border-2 border-[var(--border)] bg-[var(--surface-soft)] px-4 py-3 text-xl font-semibold leading-relaxed text-[var(--ink)] placeholder:text-[var(--ink-faint)] focus:border-[var(--prime)] focus:outline-none"
        />
        <div id="part-help" role="status" className="-mt-2 flex items-center justify-between gap-3 text-sm text-[var(--ink-soft)]">
          <span className="break-keep">{long ? "조금만 줄여 봐요." : step ? "앞 문장과 이어지게 써요." : "고른 문장을 바꾸어 써도 돼요."}</span>
          <span className={long ? "font-bold text-[var(--composite)]" : ""}>{lineLength(line)} / {PARA_MAX[step]}</span>
        </div>
        {((step > 0 && !line) || (line && !hasEnding(line))) && (
          <div className="flex flex-wrap gap-2">
            {!line && starters.map((w) => <button key={w} type="button" onClick={() => put(`${w} `)} className={`${CHIP} border-dashed`}>{w}</button>)}
            {line && <button type="button" aria-label="마침표 찍기" onClick={() => put(`${text.trimEnd()}.`)} className={`${CHIP} border-[var(--prime)]`}>. 마침표</button>}
          </div>
        )}
        <button type="button" disabled={!line || long} onClick={() => go(rest < 0 ? 3 : rest)} className={MAIN_BUTTON}>
          {rest < 0 ? "다시 읽어 보기" : "다음 문장"}
        </button>
        {step > 0 && <button type="button" onClick={() => go(step - 1)} className={SUB_BUTTON}>앞 문장으로</button>}
        {back}
        {SAFE}
      </div>
    </div>
  );
}

/** 공책에 쓸 때: 물음을 한눈에 보여 주고, 다 쓰면 똑같이 스스로 확인한다 */
function PaperView({ topic, onSave, onBack }: { topic: WriteTopic34; onSave: () => void; onBack: () => void }) {
  const kind = WRITE_KINDS_34[topic.kind];
  return (
    <div className={`flex flex-col gap-4 ${CARD}`}>
      <p className="text-center text-sm font-semibold text-[var(--ink-soft)]">📒 공책에 세 문장을 이어서 써요</p>
      <h2 className="break-keep text-center text-xl font-bold text-[var(--ink)]">{topic.emoji} {topic.title}</h2>
      <ol className="flex flex-col gap-2">
        {NAMES.map((n, i) => (
          <li key={n} className="break-keep rounded-2xl bg-[var(--surface-soft)] px-4 py-3 text-lg text-[var(--ink)]">
            <span className="block text-sm font-semibold text-[var(--prime)]">{i + 1}. {n}</span>
            {i ? `${topic.asks[i - 1]} (${kind.starters[i - 1].join(", ")} …)` : `보기: ${topic.mains[0]}`}
          </li>
        ))}
      </ol>
      <Checks items={kind.checks} onDone={onSave} />
      <button type="button" onClick={onBack} className={SUB_BUTTON}>글감으로 돌아가기</button>
    </div>
  );
}

/** 스스로 확인하는 목록. 세 가지를 모두 살펴보면 마칠 수 있다 */
function Checks({ items, disabled = false, onDone }: { items: readonly string[]; disabled?: boolean; onDone: () => void }) {
  const [seen, setSeen] = useState<string[]>([]);
  const left = items.length - seen.length;
  return (
    <>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-bold text-[var(--ink)]">스스로 확인해요</legend>
        {items.map((c) => (
          <label key={c} className="flex min-h-12 cursor-pointer items-center gap-3 break-keep rounded-2xl border-2 border-[var(--border)] px-4 py-2 text-lg text-[var(--ink)] has-checked:border-[var(--prime)] has-checked:bg-[var(--prime-tint)]">
            <input type="checkbox" checked={seen.includes(c)} onChange={(e) => setSeen(e.target.checked ? [...seen, c] : seen.filter((x) => x !== c))} className="size-6 shrink-0 accent-[var(--prime)]" />
            {c}
          </label>
        ))}
      </fieldset>
      <button type="button" disabled={disabled || left > 0} onClick={onDone} className={MAIN_BUTTON}>{left > 0 ? `${left}가지 더 확인해요` : "다 썼어요!"}</button>
    </>
  );
}
