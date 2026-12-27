"use client";

import { useMemo } from "react";
import { startUnitTest, stopUnitTest, unitTestAnswer } from "@/app/tutor/unit-test-actions";
import { UnitTestPlay, type UnitTestApi } from "./UnitTestPlay";

/** 실제 단원 평가: 서버 액션으로 시작하고 한 문제씩 채점받는다 */
export function LiveUnitTest({ childId, name, voiceMode }: { childId: string; name: string; voiceMode: "voice" | "text" }) {
  const api: UnitTestApi = useMemo(() => ({ start: () => startUnitTest(childId), answer: unitTestAnswer, stop: stopUnitTest }), [childId]);
  return <UnitTestPlay name={name} voiceMode={voiceMode} api={api} homeHref={`/tutor/${childId}`} childId={childId} />;
}
