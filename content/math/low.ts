import { hasBank, makeItem, templateIdFor, BANKS, type ItemLevel, type QuizItem } from "@/lib/tutor/items";
import { seededRand, int } from "@/lib/math/kit";
import type { Gen, Q, TermContent } from "@/lib/math/types";
import { findUnit } from "./curriculum";

/**
 * 1~2학년: AI 튜터의 문제 틀(lib/tutor/items.ts)을 그대로 쓴다. 새 문제는 거기에 만든다.
 * 1학년 1학기 = 튜터 1단계, 1학년 2학기 = 2단계, 2학년 1학기 = 3단계, 2학년 2학기 = 4단계
 */
const STAGE: Record<string, number> = { "1-1": 1, "1-2": 2, "2-1": 3, "2-2": 4 };

const toQ = (it: QuizItem): Q => ({ q: it.say, scene: it.scene, choices: it.choices ?? undefined, answer: it.answer, hint: it.hints[1], solve: it.reveal });

export function lowUnit(unitId: string): TermContent {
  const unit = findUnit(unitId);
  if (!unit) return {};
  const stage = STAGE[`${unit.grade}-${unit.term}`];
  const out: TermContent = {};
  for (const l of unit.lessons) {
    const objective = `${stage}-${unit.no}-${l.id.split("-")[3]}`;
    if (!hasBank(objective)) continue;
    const seed = (r: () => number) => Math.floor(r() * 2 ** 31);
    const gen = (kind: "calc" | "story", level: ItemLevel): Gen => (r) => toQ(makeItem(templateIdFor(objective, kind), level, seed(r)));
    const think: Gen[] = BANKS[objective].think.map((_, i) => (r) => toQ(makeItem(templateIdFor(objective, "think", i), 1, seed(r))));
    // 함께 보기: 쉬운 문제를 풀이와 함께 보여 준다 (늘 같은 문제)
    const example = (kind: "calc" | "story", title: string, k: number) => {
      const ex = makeItem(templateIdFor(objective, kind), 1, int(seededRand(unit.no * 31 + stage + k), 1, 1e6));
      return { title, body: `${ex.say}\n\n💡 ${ex.hints[1]}\n\n**풀이** ${ex.reveal}`, scene: ex.scene };
    };
    out[l.id] = {
      cards: [example("calc", "함께 풀어 봐요", 0), example("story", "이야기로 생각해 봐요", 500)],
      gens: [gen("calc", 1), gen("calc", 2), gen("story", 1), ...think, gen("calc", 3), gen("story", 2)],
    };
  }
  return out;
}
