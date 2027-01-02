"use client";

import { useState } from "react";
import { CARD, SUB_BUTTON } from "@/components/english/EnglishParts";
import { WRITING_PROMPTS, type WritingPrompt } from "@/content/korean/writing";
import { WRITE_TOPICS_34, type WriteTopic34 } from "@/content/korean/writing34";
import { writings } from "@/lib/korean/plan";
import { paragraphs34, type Paragraph34 } from "@/lib/korean/plan34";
import { eraseLine, erasePara34, saveLine, savePara34, useKorean } from "@/lib/korean/progress";
import { WriteView } from "./WriteView";
import { WriteView34 } from "./WriteView34";

const dateOf = (day: number) => new Date(day * 86_400_000).toLocaleDateString("ko-KR", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric", weekday: "short" });

/** 모은 글 하나: 한 줄 쓰기거나 3·4학년 문단 쓰기 */
export type Piece = { day: number; text: string } & ({ kind: "line"; prompt: WritingPrompt } | { kind: "para"; topic: WriteTopic34; parts: Paragraph34["parts"] });
const keyOf = (p: Piece) => `${p.kind}${p.day}`;

/** 내 글 모음: 한 줄 쓰기와 문단 쓰기를 날짜대로 함께 보여 준다 */
export function WritingBook({ onEdit }: { onEdit: (piece: Piece) => void }) {
  const s = useKorean();
  const [erasing, setErasing] = useState<string | null>(null);
  const mine: Piece[] = [
    ...writings(s).flatMap(({ day, no, text }) => WRITING_PROMPTS.filter((p) => p.no === no).map((prompt): Piece => ({ kind: "line", day, text, prompt }))),
    ...paragraphs34(s.g34.paras).flatMap(({ day, no, parts }) => WRITE_TOPICS_34.filter((t) => t.no === no).map((topic): Piece => ({ kind: "para", day, text: parts.join(" ").trim(), topic, parts }))),
  ].sort((a, b) => b.day - a.day);

  return (
    <section className={`flex flex-col gap-4 ${CARD}`}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-xl font-bold text-[var(--ink)]">내 글 모음</h2>
        <span className="text-sm text-[var(--ink-soft)]">{mine.length}편</span>
      </div>
      {mine.length === 0 && <p className="break-keep text-[var(--ink-soft)]">쓴 글이 여기에 모여요.</p>}
      <ul className="flex flex-col gap-3">
        {mine.map((w) => (
          <li key={keyOf(w)} className="flex flex-col gap-2 rounded-2xl bg-[var(--surface-soft)] p-4">
            <p className="break-keep text-sm text-[var(--ink-soft)]">
              {dateOf(w.day)} · {w.kind === "line" ? w.prompt.ask : w.topic.title}
            </p>
            <p className="break-keep break-words text-xl font-semibold leading-relaxed text-[var(--ink)]">{w.text || "📒 공책에 썼어요"}</p>
            {erasing === keyOf(w) ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[var(--ink)]">정말 지울까요?</span>
                <button
                  type="button"
                  onClick={() => {
                    if (w.kind === "line") eraseLine(w.day, w.prompt.no);
                    else erasePara34(w.day, w.topic.no);
                    setErasing(null);
                  }}
                  className={SUB_BUTTON}
                >
                  지우기
                </button>
                <button type="button" onClick={() => setErasing(null)} className={SUB_BUTTON}>그대로 두기</button>
              </div>
            ) : (
              <div className="flex gap-4 text-sm font-semibold text-[var(--ink-soft)]">
                <button
                  type="button"
                  onClick={() => {
                    onEdit(w);
                    window.scrollTo({ top: 0 });
                  }}
                  className="min-h-11 hover:underline"
                >
                  {w.text ? "고치기" : "여기에도 쓰기"}
                </button>
                <button type="button" onClick={() => setErasing(keyOf(w))} className="min-h-11 hover:underline">지우기</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 모은 글을 고치거나, 공책에 쓴 글을 옮겨 쓴다 */
export function EditWriting({ piece, onDone }: { piece: Piece; onDone: () => void }) {
  if (piece.kind === "line") {
    return (
      <WriteView
        prompt={piece.prompt}
        initial={piece.text}
        onSave={(text) => {
          saveLine(piece.day, piece.prompt.no, text);
          onDone();
        }}
        onSkip={onDone}
        skipLabel="그만두기"
      />
    );
  }
  return (
    <WriteView34
      topic={piece.topic}
      initial={piece.parts}
      onSave={(parts) => {
        savePara34(piece.day, piece.topic.no, parts);
        onDone();
      }}
      onBack={onDone}
      backLabel="그만두기"
    />
  );
}
