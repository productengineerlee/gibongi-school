"use client";

import { useMemo, useRef } from "react";
import { answerDiagnosis, startPostDiagnosis } from "@/app/tutor/diagnosis-actions";
import { DiagnosisPlay, type DiagnosisApi } from "./DiagnosisPlay";

/** 사후 진단(다시 재 보기): 처음 진단과 같은 화면·같은 채점, 시작만 다르다 */
export function LivePostDiagnosis({ childId, name, voiceMode }: { childId: string; name: string; voiceMode: "voice" | "text" }) {
  const assessmentId = useRef<string | null>(null);
  const api: DiagnosisApi = useMemo(
    () => ({
      start: async () => {
        const step = await startPostDiagnosis(childId);
        if (step.ok && step.assessmentId) assessmentId.current = step.assessmentId;
        return step;
      },
      answer: async (idx, input) => {
        if (!assessmentId.current) return { ok: false as const, error: "놀이를 찾지 못했어요." };
        return answerDiagnosis(assessmentId.current, idx, input);
      },
    }),
    [childId],
  );
  return (
    <DiagnosisPlay
      name={name}
      voiceMode={voiceMode}
      api={api}
      homeHref={`/tutor/${childId}`}
      childId={childId}
      intro={`${name}, 그동안 정말 많이 배웠지? 처음 만났을 때 했던 숫자 놀이를 다시 해 볼까? 틀려도 괜찮아!`}
      doneNote="부모님은 ‘부모님 화면’에서 처음과 지금을 나란히 볼 수 있어요."
    />
  );
}
