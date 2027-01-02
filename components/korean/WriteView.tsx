"use client";

import { useEffect, useState } from "react";
import { CARD, MAIN_BUTTON, SUB_BUTTON } from "@/components/english/EnglishParts";
import type { WritingPrompt } from "@/content/korean/writing";
import { addWord, cleanLine, dropWord, hasEnding, LINE_MAX, lineLength } from "@/lib/korean/line";
import { preloadTexts, sayKorean, stopKorean } from "@/lib/korean/voice";
import { Listen } from "./KoreanParts";

const CHIP = "min-h-12 break-keep rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-lg font-bold text-[var(--ink)] hover:border-[var(--prime)]";

/**
 * 한 줄 쓰기. 자판으로 쓰거나 말을 눌러 넣는다. 맞고 틀림도 점수도 없다.
 * onSave(null)은 공책에 썼다는 뜻이다.
 */
export function WriteView({ prompt, initial = "", onSave, onOther, onSkip, skipLabel }: { prompt: WritingPrompt; initial?: string; onSave: (text: string | null) => void; onOther?: () => void; onSkip?: () => void; skipLabel?: string }) {
  const [text, setText] = useState(initial);
  const line = cleanLine(text);
  /** 쓰던 글이 사라지지 않게, 글이 있으면 다른 글감이나 공책으로 넘어가는 단추를 숨긴다 */
  const canLeave = !line && !initial;
  const long = lineLength(line) > LINE_MAX;

  useEffect(() => {
    preloadTexts([prompt.ask, prompt.example]);
    sayKorean([prompt.ask]);
    return stopKorean;
  }, [prompt]);

  return (
    <div className={`flex flex-col gap-4 ${CARD}`}>
      <p className="text-center text-sm font-semibold text-[var(--ink-soft)]">✏️ 한 줄 쓰기</p>
      <h2 className="break-keep text-center text-[clamp(22px,6vw,28px)] font-bold leading-snug text-[var(--ink)]">{prompt.ask}</h2>
      <Listen say={(slow) => sayKorean([prompt.ask], slow)} />
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        lang="ko"
        autoComplete="off"
        aria-label="내가 쓰는 한 줄"
        aria-describedby="line-help"
        placeholder={`${prompt.starter} …`}
        className="w-full resize-none break-keep rounded-2xl border-2 border-[var(--border)] bg-[var(--surface-soft)] px-4 py-3 text-2xl font-semibold leading-relaxed text-[var(--ink)] placeholder:text-[var(--ink-faint)] focus:border-[var(--prime)] focus:outline-none"
      />
      <div id="line-help" role="status" className="-mt-2 flex items-center justify-between gap-3 text-sm text-[var(--ink-soft)]">
        <span className="break-keep">{long ? "조금만 줄여 봐요." : "소리 나는 대로 써도 괜찮아요."}</span>
        <span className={long ? "font-bold text-[var(--composite)]" : ""}>
          {lineLength(line)} / {LINE_MAX}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm text-[var(--ink-soft)]">눌러서 넣을 수도 있어요</p>
        <div className="flex flex-wrap gap-2">
          {!line && (
            <button type="button" onClick={() => setText(prompt.starter)} className={`${CHIP} border-dashed`}>
              {prompt.starter}
            </button>
          )}
          {prompt.hints.map((h) => (
            <button key={h} type="button" onClick={() => setText((t) => addWord(t, h))} className={CHIP}>
              {h}
            </button>
          ))}
          {line && !hasEnding(line) && (
            <button type="button" aria-label="마침표 찍기" onClick={() => setText((t) => `${t.trimEnd()}.`)} className={`${CHIP} border-[var(--prime)]`}>
              . 마침표
            </button>
          )}
          {line && (
            <button type="button" onClick={() => setText(dropWord)} className={`${CHIP} text-[var(--ink-soft)]`}>
              ⌫ 한 낱말 지우기
            </button>
          )}
        </div>
      </div>
      <details className="rounded-2xl bg-[var(--surface-soft)] px-4 py-3">
        <summary className="cursor-pointer font-semibold text-[var(--ink-soft)]">💡 이렇게 쓸 수 있어요</summary>
        <button type="button" onClick={() => sayKorean([prompt.example])} className="mt-2 break-keep text-left text-lg font-semibold text-[var(--ink)]">
          🔊 {prompt.example}
        </button>
      </details>
      <button type="button" disabled={!line || long} onClick={() => onSave(line)} className={MAIN_BUTTON}>
        다 썼어요!
      </button>
      <div className="grid grid-cols-2 gap-2">
        {canLeave && <button type="button" onClick={() => onSave(null)} className={`break-keep ${SUB_BUTTON}`}>📒 공책에 썼어요</button>}
        {canLeave && onOther && <button type="button" onClick={onOther} className={`break-keep ${SUB_BUTTON}`}>🎲 다른 글감</button>}
        {onSkip && <button type="button" onClick={onSkip} className={`break-keep ${canLeave && !onOther ? "" : "col-span-2"} ${SUB_BUTTON}`}>{skipLabel}</button>}
      </div>
      <p className="break-keep text-center text-sm text-[var(--ink-soft)]">주소나 전화번호는 쓰지 않아요.</p>
    </div>
  );
}

/** 오늘의 글감. ‘다른 글감’을 누르면 차례대로 넘긴다 */
export function TodayWrite({ prompts, onSave, onSkip }: { prompts: WritingPrompt[]; onSave: (no: number, text: string | null) => void; onSkip?: () => void }) {
  const [at, setAt] = useState(0);
  const prompt = prompts[at % prompts.length];
  return <WriteView key={prompt.no} prompt={prompt} onSave={(text) => onSave(prompt.no, text)} onOther={() => setAt(at + 1)} onSkip={onSkip} skipLabel="오늘은 쉴래요" />;
}
