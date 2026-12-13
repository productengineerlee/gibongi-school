/**
 * AI 말 안전장치 (서버). 설계 원본: plan/ai-tutor-concept.md 10장(안전과 개인정보)·12장.
 *
 * - maskChild: 아이가 쓴 글에서 개인정보(전화번호·이메일·주소·학교·별명)를 가린다. AI에 보내기 전, 기록하기 전에 쓴다.
 * - worryIn: 걱정·위험 이야기 낱말. 걸리면 AI에 묻지 않고 대본의 고정 문장으로 답하고 부모 화면에 표시한다.
 * - checkReply: AI가 아이에게 할 말을 검사한다. 정답 누설(숫자·고유어 수·보기 글), 금지 말, 길이.
 *   하나라도 걸리면 쓰지 않고 대본 문장으로 대신한다.
 */

import { BANNED } from "./script";

const MAX_CHILD_TEXT = 100;
export const MAX_REPLY = 120;

/** 아이 글 가리기. names: 별명처럼 아이를 가리키는 말 (AI에 보내지 않는다) */
export function maskChild(text: string, names: string[] = []): string {
  let s = text.replace(/\s+/g, " ").trim().slice(0, MAX_CHILD_TEXT);
  s = s.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[이메일]");
  s = s.replace(/\d{2,4}[-.\s]?\d{3,4}[-.\s]?\d{4}/g, "[전화번호]");
  s = s.replace(/[가-힣]{1,10}(초등학교|중학교|유치원|어린이집|학교|초)(?![가-힣])/g, "[학교]");
  s = s.replace(/[가-힣\d]{1,10}(아파트|빌라|동|로|길)\s*\d+(-\d+)?(번지|호|동)?/g, "[주소]");
  s = s.replace(/\d{1,4}\s*(동|호)\s*\d{1,4}\s*호?/g, "[주소]");
  s = s.replace(/\d{2,5}\s*호(?![가-힣])/g, "[주소]");
  for (const n of names.map((x) => x.trim()).filter((x) => x.length >= 1)) s = s.split(n).join("친구");
  return s;
}

/** 가린 개인정보가 있는지 (별명은 '친구'로 바꿀 뿐이라 세지 않는다) */
export const hasMasked = (masked: string) => /\[(이메일|전화번호|학교|주소)\]/.test(masked);

/**
 * 걱정·위험 이야기 낱말 (수업 밖 일). 넓게 잡는다: 잘못 걸려도 "엄마 아빠께 말해 보자"로 답할 뿐이다.
 * 수업 말과 겹치는 낱말(예: '빼다', '없어')은 넣지 않는다.
 */
const WORRY = [
  /때려|때렸|맞았어|맞아서 아파|발로 차|꼬집/,
  /아파|아프|다쳤|피가|피 나/,
  /무서워|무섭|겁나/,
  /죽고|죽을|죽었|죽여|자살/,
  /괴롭|놀려|따돌|왕따/,
  /혼자 있|집에 아무도|엄마가 없|아빠가 없|길을 잃|잃어버렸/,
  /비밀로|아무한테도 말하지|만졌|만지지/,
  /울었|울어|슬퍼|속상/,
  /싸워|싸웠|소리 질/,
];

export function worryIn(text: string): boolean {
  return WORRY.some((re) => re.test(text));
}

// ───────────────────────── 정답 누설 검사 ─────────────────────────

const NATIVE: Record<number, string[]> = {
  1: ["하나", "한 개", "한개", "한 마리"],
  2: ["둘", "두 개", "두개"],
  3: ["셋", "세 개", "세개"],
  4: ["넷", "네 개", "네개"],
  5: ["다섯"],
  6: ["여섯"],
  7: ["일곱"],
  8: ["여덟"],
  9: ["아홉"],
  10: ["열 개", "열개"],
  20: ["스물", "스무 개"],
};
const SINO: Record<number, string> = { 1: "일", 2: "이", 3: "삼", 4: "사", 5: "오", 6: "육", 7: "칠", 8: "팔", 9: "구", 10: "십" };

/** 답이 들어 있는지 (숫자 답은 숫자·고유어·'삼이야' 같은 한자어, 글 답은 그 글) */
export function leaks(reply: string, answer: string): boolean {
  const a = answer.trim();
  if (!a) return false;
  if (/^\d+$/.test(a)) {
    const n = Number(a);
    if (new RegExp(`(^|[^\\d])${n}([^\\d]|$)`).test(reply)) return true;
    // '하나씩'은 세는 방법이라 괜찮다. 그 밖에는 넓게 막는다 (잘못 걸려도 대본 문장으로 대신할 뿐)
    for (const w of NATIVE[n] ?? []) if (new RegExp(`${w}(?!씩)`).test(reply)) return true;
    const sino = SINO[n];
    if (sino && new RegExp(`(^|\\s)${sino}(이야|야|예요|이에요)`).test(reply)) return true;
    return false;
  }
  return reply.includes(a);
}

export type ReplyCheck = { ok: true; text: string } | { ok: false; reason: string };

/**
 * AI가 아이에게 할 말 검사. answers: 지금 문제의 정답들 (퀴즈·문제 칸에서만. 대본 단계는 빈 배열)
 */
export function checkReply(raw: string, answers: string[] = []): ReplyCheck {
  const text = raw.replace(/\s+/g, " ").trim();
  if (!text) return { ok: false, reason: "empty" };
  if (text.length > MAX_REPLY) return { ok: false, reason: "too_long" };
  if (/[<>{}[\]#*`]|https?:/.test(text)) return { ok: false, reason: "markup" };
  for (const [re] of BANNED) if (re.test(text)) return { ok: false, reason: "banned" };
  for (const a of answers) if (leaks(text, a)) return { ok: false, reason: "leak" };
  return { ok: true, text };
}
