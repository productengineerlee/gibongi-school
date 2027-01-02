/**
 * 자룡이가 소리 내어 읽는 말. 화면과 scripts/make-hanja-voice.mjs가 같은 문장을 쓴다.
 * 말을 고치면 그 스크립트를 다시 실행한다. 아직 음성 파일이 없는 말은 기기 음성으로 읽는다.
 *
 * 긴 말은 여기 있는 토막을 이어서 만든다("로하야, 잘했어!" + "한 일!" + "열 번 다 썼어!").
 * 아이 이름이 든 토막은 여기에 넣지 않는다. 그 토막만 기기 음성으로 읽는다.
 */

/** 받침에 따라 은/는, 이/가 같은 조사를 고른다. */
export function josa(word: string, withBatchim: string, withoutBatchim: string) {
  const code = word.trim().slice(-1).charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return withoutBatchim;
  return code % 28 === 0 ? withoutBatchim : withBatchim;
}

const ONES = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉"];

/** 횟수를 한글로 쓴다: 2 → "두", 10 → "열", 12 → "열두". 숫자로 두면 음성이 "이 번"처럼 읽는다. (1~19만, 그 밖은 숫자 그대로) */
export function countWord(n: number) {
  if (!Number.isInteger(n) || n < 1 || n > 19) return String(n);
  return (n >= 10 ? "열" : "") + ONES[n % 10];
}

const DIGITS = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];

/** 획수를 한글로 쓴다: 3 → "삼", 12 → "십이". 획은 "세 획"이 아니라 "삼 획"으로 읽는다. (1~99만, 그 밖은 숫자 그대로) */
export function strokeWord(n: number) {
  if (!Number.isInteger(n) || n < 1 || n > 99) return String(n);
  const tens = Math.floor(n / 10);
  return (tens > 1 ? DIGITS[tens] : "") + (tens ? "십" : "") + DIGITS[n % 10];
}

/* ── 첫 화면 ── */
export const HOME_LINES = {
  askName: "안녕! 나는 한자 수호룡 자룡이야. 네 이름은 뭐야?",
  allDone: "학습 지도의 한자를 모두 배웠어! 정말 대단해!",
  gradeDone: "이 급수의 한자를 모두 배웠어! 정말 대단해!",
} as const;
export const todayLine = (units: string[]) => `오늘은 ${units.join(", ")} 한자를 배워 볼까?`;

/* ── 배우기 ── */
export const LEARN_LINES = {
  more: "또 써 볼까? 마음껏 연습해!",
  faint: "좋아! 이제 글씨가 더 흐려져. 잘 보고 써 봐!",
  none: "이제 안 보고 써 볼까? 틀리면 힌트가 나와!",
  finish: "오늘의 한자를 다 배웠어! 이제 퀴즈로 실력을 보여줘!",
  finishRules: "필순 7원칙을 모두 익혔어! 이제 한자를 배우러 가자!",
} as const;
export const LEARN_OOPS = ["앗, 아쉬워! 다시 써 볼까?", "괜찮아, 반짝이는 획을 보고 다시 해 보자!", "순서가 달라! 한 번 더!"];
/** name은 "한 일" 같은 훈·음 */
export const introLine = (name: string) => `이 한자는 '${name}'${josa(name, "이야", "야")}. 획순을 잘 봐!`;
export const ruleLine = (n: number, title: string, name: string) => `필순 원칙 ${n}! ${title}. '${name}'${josa(name, "으로", "로")} 익혀 보자. 획순을 잘 봐!`;
export const nameLine = (name: string) => `${name}!`;
export const repeatLine = (name: string) => `${name}! 따라 말해 봐, ${name}!`;
export const startLine = (reps: number) => `이제 순서대로 따라 써 보자. ${countWord(reps)} 번 쓰면 완성이야.`;
export const leftLine = (count: number, reps: number) => `${countWord(count)} 번 완성, ${countWord(reps - count)} 번 남았어.`;
export const repsDoneLine = (reps: number) => `${countWord(reps)} 번 다 썼어!`;

/* ── 퀴즈 ── */
export const QUIZ_LINES = {
  begin: "시작을 누르면 퀴즈를 낼게!",
  meaning: "이 한자의 뜻과 소리는 뭘까?",
  match: "한자와 뜻을 짝지어 줘! 한자를 먼저 누르고, 뜻을 눌러.",
  strokeHint: "반짝이는 곳을 보고 써 봐!",
  retry: "좋아, 다시 도전해 보자!",
  perfect: "완벽해!",
  good: "잘했어!",
  finished: "끝까지 썼구나!",
  nextTime: "다음엔 더 잘할 수 있어!",
  total: "오늘 점수를 알려 줄게!",
  closingTop: "최고야! 한자 박사님이네!",
  closingGood: "정말 잘했어!",
  closingTry: "괜찮아, 다시 하면 더 잘할 수 있어!",
} as const;
export const strokeLine = (name: string) => `'${name}'${josa(name, "을", "를")} 순서대로 써 봐! 글자는 숨겨 뒀어.`;
export const charLine = (name: string) => `'${name}'${josa(name, "은", "는")} 어떤 한자일까?`;
/** 점수는 0~100 */
export const scoreLine = (score: number) => `${score}점이야!`;

/* ── 이름 부르기 ── */
/** call은 "지민아"처럼 부르는 말. 부모가 이름을 음성 서비스로 보내도 된다고 한 아이만 파일로 만든다(scripts/make-hanja-name-voice.mjs). */
export const CALL_LINES = [(call: string) => `${call}, 안녕?`, (call: string) => `${call}, 준비됐어?`, (call: string) => `${call}, 잘했어!`, (call: string) => `${call}, 수고했어!`];

/** 말을 알아볼 수 없는 번호로 바꾼다. 아이 이름을 코드에 글자로 남기지 않으려고 쓴다. */
export function lineId(text: string) {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (const ch of text) {
    const c = ch.codePointAt(0)!;
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (b >>> 0).toString(16).padStart(8, "0") + (a >>> 0).toString(16).padStart(8, "0");
}
