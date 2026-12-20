import { malJosim } from "./mal-josim";
import type { Sokdam, SokdamTopic } from "./types";

export type { Sokdam, SokdamTopic, SokdamSet } from "./types";

export const SOKDAM_LEVELS = [{ id: "intro", title: "입문", lede: "1~2학년이 처음 배우는 속담" }] as const;

/** 새 주제는 파일을 하나 만들고 여기에 더한다. */
export const SOKDAM_TOPICS: SokdamTopic[] = [malJosim];

export function findTopic(id: string) {
  return SOKDAM_TOPICS.find((t) => t.id === id);
}

export function findSet(topic: SokdamTopic, setId: string) {
  return topic.sets.find((s) => s.id === setId);
}

export function setItems(topic: SokdamTopic, setId: string): Sokdam[] {
  const set = findSet(topic, setId);
  if (!set) return [];
  return set.ids.map((id) => topic.items.find((i) => i.id === id)).filter((i): i is Sokdam => !!i);
}

/** 빈칸 낱말: 처음 나오는 [ ] 안 */
export function blankWord(s: Sokdam) {
  return s.text.match(/\[([^\]]+)\]/)?.[1] ?? "";
}

/** 괄호를 뺀 속담 (읽어 주기·보기용) */
export function plainText(s: Sokdam) {
  return s.text.replace(/[[\]]/g, "");
}

const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";

/** "천 리" → ["ㅊ", " ", "ㄹ"] (띄어쓰기는 그대로) */
export function chosung(word: string) {
  return [...word].map((ch) => {
    const code = ch.charCodeAt(0) - 0xac00;
    if (code < 0 || code > 11171) return ch;
    return CHO[Math.floor(code / 588)];
  });
}

/** 네 글자면 사자성어, 아니면 한자 성어 */
export function idiomLabel(hanja: string) {
  return hanja.replace(/\s/g, "").length === 4 ? "사자성어" : "한자 성어";
}
