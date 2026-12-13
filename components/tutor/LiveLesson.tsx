"use client";

import { useMemo } from "react";
import { askJaryong, lessonRest, lessonStep, startLesson } from "@/app/tutor/lesson-actions";
import { LessonPlay, type LessonApi } from "./LessonPlay";

/** 실제 수업: 서버 액션으로 수업을 시작하고 한 단계씩 판정받는다 */
export function LiveLesson({ childId, name, voiceMode, previewObjective }: { childId: string; name: string; voiceMode: "voice" | "text"; previewObjective?: string }) {
  const api: LessonApi = useMemo(() => ({ start: () => startLesson(childId, previewObjective), step: lessonStep, rest: lessonRest, ask: askJaryong }), [childId, previewObjective]);
  return <LessonPlay name={name} voiceMode={voiceMode} api={api} homeHref={`/tutor/${childId}`} />;
}
