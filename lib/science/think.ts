/** 생각 말하기의 글 규칙과 기록 모양. 화면과 서버, 검사 스크립트가 함께 쓴다. */
import { cleanLine, lineLength } from "@/lib/korean/line";

/** 생각 하나의 글자 수. 둘을 합쳐 그림 글자(4바이트)로 채워도 800바이트라 연동 표의 1,000바이트 안에 든다 */
export const THINK_MAX = 100;
export const UNSURE = "잘 모르겠어요";

/** 0 지움, 1 말하거나 씀, 2 고름 */
export type How = 0 | 1 | 2;
export type Thought = { how: 1 | 2; text: string };
/** sci/think/<차시>/<날>: [처음 방법, 처음 생각, 나중 방법, 나중 생각]. 지우면 [0, "", 0, ""] */
export type ThinkState = [How, string, How, string];
export const ERASED: ThinkState = [0, "", 0, ""];

/** 저장할 수 있게 다듬는다: 줄바꿈을 없애고 길면 자른다 */
export const tidy = (s: string) => cleanLine([...cleanLine(s)].slice(0, THINK_MAX).join(""));
/** 고른 보기에 자기 말을 보탠다 */
export const joinPick = (pick: string, own: string) => tidy(own.trim() ? `${pick}. ${own}` : pick);

const validText = (s: unknown): s is string => typeof s === "string" && lineLength(s) <= THINK_MAX && cleanLine(s) === s;
export function validThink(v: unknown): v is ThinkState {
  if (!Array.isArray(v) || v.length !== 4) return false;
  const [a, x, b, y] = v;
  if (![a, b].every((n) => n === 0 || n === 1 || n === 2) || !validText(x) || !validText(y)) return false;
  // 둘 다 있거나(마친 차시) 둘 다 지웠다
  return a === 0 ? b === 0 && x === "" && y === "" : b !== 0 && x !== "" && y !== "";
}

export type ThinkNote = { lesson: string; day: number; before: Thought; after: Thought };
/** 생각 공책: 지운 것을 빼고 새로 한 것부터. 열쇠는 "<차시>/<날>" */
export function thinkNotes(thinks: Record<string, ThinkState>): ThinkNote[] {
  return Object.entries(thinks)
    .flatMap(([k, [a, x, b, y]]): ThinkNote[] => {
      const [lesson, day] = k.split("/");
      return a && b ? [{ lesson, day: Number(day), before: { how: a, text: x }, after: { how: b, text: y } }] : [];
    })
    .sort((p, q) => q.day - p.day || (p.lesson < q.lesson ? -1 : 1));
}
