import { baeum } from "./baeum";
import { chingu } from "./chingu";
import { malJosim } from "./mal-josim";
import { noryeok } from "./noryeok";
import { sinjung } from "./sinjung";
import { yonggi } from "./yonggi";
import { jeolje } from "./jeolje";
import { gajok } from "./gajok";
import { iut } from "./iut";
import { nalssi } from "./nalssi";
import { il } from "./il";
import { maeum } from "./maeum";
import type { Sokdam, SokdamTopic } from "./types";

export type { Sokdam, SokdamTopic } from "./types";

export const SOKDAM_LEVELS = [{ id: "intro", title: "입문", lede: "1~2학년이 처음 배우는 속담" }] as const;

/** 새 주제는 파일을 하나 만들고 여기에 더한다. */
export const SOKDAM_TOPICS: SokdamTopic[] = [malJosim, chingu, baeum, noryeok, sinjung, yonggi, jeolje, gajok, iut, nalssi, il, maeum];

export function findTopic(id: string) {
  return SOKDAM_TOPICS.find((t) => t.id === id);
}

/** id 순서대로 속담을 찾는다 (없는 id는 뺀다) */
export function itemsByIds(topic: SokdamTopic, ids: string[]): Sokdam[] {
  return ids.map((id) => topic.items.find((i) => i.id === id)).filter((i): i is Sokdam => !!i);
}

/** 빈칸 낱말. 빈칸이 서로 다른 두 낱말이면 "산, 바다"처럼 잇는다 (같은 낱말은 한 번만). */
export function blankWord(s: Sokdam) {
  const words = [...s.text.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]);
  return [...new Set(words)].join(", ");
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
