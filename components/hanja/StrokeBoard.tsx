"use client";

import { useEffect, useRef, useState } from "react";
import type HanziWriterType from "hanzi-writer";
import { loadChar } from "@/lib/hanja/strokeData";

export type BoardMode = "watch" | "trace" | "test";
/** 따라 쓰기 보조선: 진하게 · 흐리게 · 없음(기억해서 쓰기) */
export type Guide = "full" | "faint" | "none";

export type BoardEvents = {
  onCorrect?: (strokeNum: number, mistakesOnStroke: number, strokesRemaining: number) => void;
  onMistake?: (strokeNum: number, mistakesOnStroke: number) => void;
  onComplete?: (totalMistakes: number) => void;
};

/**
 * 한자 획순 판.
 * - watch: 획순 애니메이션을 보여준다. 판이 화면에 보일 때 시작한다.
 * - trace: 흐린 글자 위에 따라 쓴다 (판정을 너그럽게).
 * - test: 글자를 숨기고 기억해서 쓴다 (두 번 틀리면 힌트).
 * runId가 바뀌면 처음부터 다시 시작한다.
 */
export function StrokeBoard({
  char,
  mode,
  runId = 0,
  maxSize = 400,
  guide = "full",
  ...events
}: { char: string; mode: BoardMode; runId?: number; maxSize?: number; guide?: Guide } & BoardEvents) {
  const boxRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<HTMLDivElement>(null);
  const eventsRef = useRef(events);
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    eventsRef.current = events;
  });

  useEffect(() => {
    const box = boxRef.current;
    const target = targetRef.current;
    if (!box || !target) return;
    let cancelled = false;
    let writer: HanziWriterType | null = null;
    let observer: IntersectionObserver | null = null;

    (async () => {
      const { default: HanziWriter } = await import("hanzi-writer");
      if (cancelled) return;
      const size = Math.min(maxSize, box.clientWidth || maxSize);
      target.innerHTML = "";
      writer = HanziWriter.create(target, char, {
        width: size,
        height: size,
        padding: Math.round(size * 0.08),
        charDataLoader: (c, onLoad, onError) => {
          loadChar(c).then(onLoad, (e) => {
            if (!cancelled) setFailed(c);
            onError(e);
          });
        },
        showCharacter: false,
        showOutline: mode === "watch" || (mode === "trace" && guide !== "none"),
        outlineColor: mode === "trace" && guide === "faint" ? "#EEF1F6" : "#D5DAE6",
        strokeColor: "#1C2A3A",
        drawingColor: "#2F5DA8",
        drawingWidth: Math.max(14, Math.round(size / 16)),
        highlightColor: "#E2B53A",
        strokeAnimationSpeed: 1,
        delayBetweenStrokes: 400,
      });
      if (mode === "watch") {
        // 판이 화면에 충분히 보일 때 획순을 시작한다. 스크롤해서 내려오기 전에 끝나 버리지 않도록.
        const w = writer;
        observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              observer?.disconnect();
              w.animateCharacter();
            }
          },
          { threshold: 0.6 },
        );
        observer.observe(box);
        return;
      }
      writer.quiz({
        leniency: mode === "trace" && guide !== "none" ? 1.5 : 1.25,
        showHintAfterMisses: mode === "trace" && guide !== "none" ? 1 : 2,
        markStrokeCorrectAfterMisses: 3,
        highlightOnComplete: true,
        onCorrectStroke: (d) => eventsRef.current.onCorrect?.(d.strokeNum, d.mistakesOnStroke, d.strokesRemaining),
        onMistake: (d) => eventsRef.current.onMistake?.(d.strokeNum, d.mistakesOnStroke),
        onComplete: (s) => eventsRef.current.onComplete?.(s.totalMistakes),
      });
    })();

    return () => {
      cancelled = true;
      observer?.disconnect();
      writer?.cancelQuiz();
      target.innerHTML = "";
    };
  }, [char, mode, runId, maxSize, guide]);

  return (
    // 쓰는 중(trace/test)에는 판 위에서 화면이 움직이지 않으므로, 휴대폰에서는 판을 조금 줄여
    // 양옆을 밀어 스크롤할 수 있게 남긴다. 보기(watch) 때는 판 위에서도 스크롤된다.
    <div ref={boxRef} className="mx-auto w-full" style={{ maxWidth: mode === "watch" ? maxSize : `min(${maxSize}px, 84vw)` }}>
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl border-2 border-[#E9C46A] bg-[#FFFDF6]">
        {/* 田자 칸 */}
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <line x1="50" y1="0" x2="50" y2="100" stroke="#F1B8A8" strokeWidth="0.5" strokeDasharray="2 2" />
          <line x1="0" y1="50" x2="100" y2="50" stroke="#F1B8A8" strokeWidth="0.5" strokeDasharray="2 2" />
          <line x1="0" y1="0" x2="100" y2="100" stroke="#F6D5CB" strokeWidth="0.4" strokeDasharray="2 2" />
          <line x1="100" y1="0" x2="0" y2="100" stroke="#F6D5CB" strokeWidth="0.4" strokeDasharray="2 2" />
        </svg>
        <div ref={targetRef} className="relative flex h-full w-full items-center justify-center" style={{ touchAction: mode === "watch" ? "pan-y" : "none" }} />
        {failed === char && (
          <p className="absolute inset-x-4 top-1/2 -translate-y-1/2 text-center text-sm text-[var(--ink-soft)]">
            획순을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 열어 주세요.
          </p>
        )}
      </div>
    </div>
  );
}
