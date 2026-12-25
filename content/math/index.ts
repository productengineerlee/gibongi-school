import type { TermContent } from "@/lib/math/types";

/** 학기별 내용. 화면에서 필요한 학기만 불러온다. */
const LOADERS: Record<string, () => Promise<{ default: TermContent }>> = {
  "3-1": () => import("./g3-1"),
  "3-2": () => import("./g3-2"),
  "4-1": () => import("./g4-1"),
  "4-2": () => import("./g4-2"),
  "5-1": () => import("./g5-1"),
  "5-2": () => import("./g5-2"),
  "6-1": () => import("./g6-1"),
  "6-2": () => import("./g6-2"),
};

export async function loadUnit(unitId: string): Promise<TermContent> {
  const term = unitId.split("-").slice(0, 2).join("-");
  if (LOADERS[term]) return (await LOADERS[term]()).default;
  return (await import("./low")).lowUnit(unitId);
}
