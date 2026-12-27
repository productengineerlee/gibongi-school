"use client";

import { useMemo, useRef } from "react";
import { answerDiagnosis, startDiagnosis } from "@/app/tutor/diagnosis-actions";
import { DiagnosisPlay, type DiagnosisApi } from "./DiagnosisPlay";

/** 실제 진단: 서버 액션으로 문항을 받고 답을 보낸다 */
export function LiveDiagnosis({ childId, name, voiceMode }: { childId: string; name: string; voiceMode: "voice" | "text" }) {
  const assessmentId = useRef<string | null>(null);
  const api: DiagnosisApi = useMemo(() => {
    return {
      start: async () => {
        const step = await startDiagnosis(childId);
        if (step.ok && step.assessmentId) assessmentId.current = step.assessmentId;
        return step;
      },
      answer: async (idx, input) => {
        if (!assessmentId.current) return { ok: false as const, error: "놀이를 찾지 못했어요." };
        return answerDiagnosis(assessmentId.current, idx, input);
      },
    };
  }, [childId]);
  return <DiagnosisPlay name={name} voiceMode={voiceMode} api={api} homeHref={`/tutor/${childId}`} childId={childId} />;
}
