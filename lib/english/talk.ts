import { ENGLISH_WORDS } from "@/content/english/words";
import { READ_WORDS } from "@/content/english/phonics";
import { hasMasked, maskChild, worryIn } from "@/lib/tutor/guard";

/**
 * AI 영어 친구 규칙: 하루 시간과 호출 한도, 아이 말 가리기, AI 말 검사. 화면과 서버가 함께 쓰는 순수 함수.
 * 하루 시간은 supabase/tutor/16_english_talks.sql과 같아야 한다.
 */
export const TALK_SECONDS = 300;
/** 아이 하나가 하루에 영어 친구로 쓰는 AI 호출 수. AI 튜터와 함께 쓰는 하루 40번을 다 쓰지 않게 따로 둔다. */
export const TALK_AI_CALLS = 20;

/** no_child: 이 계정의 아이가 아님, not_ready: 표가 아직 없음 */
export type TalkBlocked = { state: "signed_out" | "not_ready" | "no_child" };
export type TalkStatusReply = TalkBlocked | { state: "ready"; left: number };
/** talk이 null이면 오늘 시간을 다 썼다 */
export type TalkStartReply = TalkBlocked | { state: "ready"; talk: string | null; left: number };
/** react: 영어 친구의 맞장구. over: 시간이 다 되어 인사할 차례. worry: 걱정되는 이야기라 대화를 멈춘다 */
export type TalkTurnReply = TalkBlocked | { state: "ready"; react: string; left: number; over: boolean; worry: boolean };

const KNOWN = new Set([...ENGLISH_WORDS, ...READ_WORDS].flatMap((w) => [w.id, `${w.id}s`]));
/** 문장 앞이나 가운데에서 대문자로 적혀도 이름이 아닌 말 */
const NOT_NAMES = new Set(
  ("i im ill ive id a an the it its he she they we you this that these those my your his her our yes no not is are am do does did can and or but so " +
    "hi hello hey bye ok okay please thank thanks what who where when why how there here in on at to for with very good great nice big small " +
    "mom mommy dad daddy grandma grandpa english korean korea monday tuesday wednesday thursday friday saturday sunday christmas").split(" "),
);

/**
 * 아이가 한 말에서 이름·사는 곳·학교·번호를 가린다. 음성 인식은 이름을 대문자로 적으므로 모르는 대문자 말은 이름으로 본다.
 * 소문자로 적힌 이름까지 모두 찾지는 못한다. 그래서 묻는 말도 미리 정해 두고 이름을 묻지 않는다.
 */
export function maskTalk(text: string, names: string[]): string {
  let s = maskChild(text, names);
  s = s.replace(/\b(my name is|my name's|name is|call me|(?:i am|i'm) called)\s+[\w'-]+(\s+[\w'-]+)?/gi, "$1 [이름]");
  s = s.replace(/\b(live|lives|living)\s+(in|at|on|near)\s+.*$/i, "$1 $2 [주소]");
  s = s.replace(/\b[\w'-]+(\s+[\w'-]+)?\s+(elementary|primary|middle)(\s+school)?\b/gi, "[학교]");
  s = s.replace(/\d{3,}/g, "[번호]");
  return s.replace(/[A-Z][A-Za-z'’]*/g, (w) => {
    const low = w.toLowerCase();
    return NOT_NAMES.has(low.replace(/['’]/g, "")) || NOT_NAMES.has(low.split(/['’]/)[0]) || KNOWN.has(low) ? w : "[이름]";
  });
}

/** 가린 것이 있으면 AI에 보내지 않는다 */
export const hasPrivate = (masked: string) => hasMasked(masked) || /\[(이름|번호)\]/.test(masked);

const WORRY_EN = [
  /\b(help me|hurts? me|hurting me|(hit|hits|hitting|kick|kicks|kicked) me|touch(es|ed)? me)\b/i,
  /\b(i am|i'm|im|i feel) (so |very )?(hurt|scared|afraid|alone|lonely|sad)\b/i,
  /\b(bully|bullied|bullies|bleeding|kill|suicide|want to die|secret)\b/i,
];
export const worryInTalk = (text: string) => worryIn(text) || WORRY_EN.some((re) => re.test(text));

const MAX_CHARS = 110;
const MAX_WORDS = 18;
/** 아이에게 하지 않을 말. 넓게 막는다: 잘못 걸려도 미리 써 둔 말로 대신할 뿐이다. */
const BANNED_EN =
  /\b(wrong|incorrect|mistakes?|errors?|oops|grammar|should say|name|names|address|phone|secrets?|password|how old|live|lives|meet|human|real person|robot|ai|kill|killed|die|dead|death|blood|gun|hate|stupid|dumb|ugly|fat|sexy?|kiss|drugs?|beer|wine|god)\b/i;

/** AI가 아이에게 할 말 검사: 쉬운 영어 한두 문장이고, 묻지 않고, 금지 말이 없어야 한다 */
export function checkTalk(raw: string): { ok: true; text: string } | { ok: false; reason: string } {
  const text = raw.replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();
  if (!text) return { ok: false, reason: "empty" };
  if (text.length > MAX_CHARS || text.split(" ").length > MAX_WORDS) return { ok: false, reason: "too_long" };
  // 다음 질문은 코드가 이어 붙인다. 질문이 둘이 되면 아이가 헷갈린다.
  if (text.includes("?")) return { ok: false, reason: "question" };
  if (!/^[A-Za-z][A-Za-z0-9 ,.!'-]*$/.test(text)) return { ok: false, reason: "chars" };
  if (BANNED_EN.test(text)) return { ok: false, reason: "banned" };
  return { ok: true, text };
}
