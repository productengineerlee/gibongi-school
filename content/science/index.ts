import type { ScienceLesson } from "./types";
import { WATER_LESSONS } from "./water";

/** 주제(단원)마다 차시. 아직 만들지 않은 단원은 넣지 않는다 (plan/science-app-plan.md) */
export const SCIENCE_UNITS: { id: string; title: string; emoji: string; lessons: ScienceLesson[] }[] = [
  { id: "4-10", title: "물의 상태 변화", emoji: "💧", lessons: WATER_LESSONS },
];
export const SCIENCE_LESSONS = SCIENCE_UNITS.flatMap((u) => u.lessons);
export const findScience = (id: string) => SCIENCE_LESSONS.find((l) => l.id === id);
/** 같은 단원의 다음 차시 */
export function nextScience(id: string) {
  const list = SCIENCE_UNITS.find((u) => u.lessons.some((l) => l.id === id))?.lessons ?? [];
  return list[list.findIndex((l) => l.id === id) + 1];
}
