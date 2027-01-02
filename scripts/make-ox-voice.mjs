/**
 * O,X 퀴즈에서 읽는 말(문제, 해설, 이유 보기, lib/ox/voiceLines.ts)을 선희 목소리 파일(public/ox-quiz/voice)로 만든다.
 * 쓰는 법은 scripts/sunhi-voice-kit.mjs에 있다.
 */
import { makeVoices } from "./sunhi-voice-kit.mjs";

const { oxQuestions } = await import("@/content/ox-quiz/questions");
const { subjectQuestions } = await import("@/content/ox-quiz/subjects");
const { oxReasons, OX_REASON_UNSURE } = await import("@/content/ox-quiz/reasons");
const { OX_SIZES, roundScore } = await import("@/lib/ox/game");
const V = await import("@/lib/ox/voiceLines");

/** 글자와 다르게 읽어야 하는 곳: [글, 읽을 말] */
const SAY = [
  ["'", ""],
  ['"', ""],
  ["ㄱ", "기역"],
  ["ㄴ", "니은"],
  ["e, y, e", "이, 와이, 이"],
  ["(음력 7월 15일)에", " 음력 칠월 십오일에"],
  ["O형", "오형"],
  ["A형", "에이형"],
  ["B형", "비형"],
  ["1,000개", "천 개"],
  ["1982년", "천구백팔십이 년"],
  ["40여 개", "사십여 개"],
  ["814만 분의 1이", "팔백십사만 분의 일이"],
  ["100여 년", "백여 년"],
  ["21그램", "이십일 그램"],
  ["10%", "십 퍼센트"],
  ["3세", "삼 세"],
  ["600년", "육백 년"],
  ["60년", "육십 년"],
  ["1센티미터", "일 센티미터"],
  ["1등", "일등"],
  ["1위", "일 위"],
  ["2배", "두 배"],
  ["8배", "여덟 배"],
  ["4배", "네 배"],
];

const upTo = (n) => Array.from({ length: n + 1 }, (_, i) => i);
const most = Math.max(...OX_SIZES);
const ones = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉"];
const count = (n) => (n === 0 ? "영" : n === 20 ? "스무" : ["", "열", "스물", "서른"][Math.floor(n / 10)] + ones[n % 10]);

const lines = [
  ...new Set([
    V.RIGHT,
    ...Object.values(V.ANSWER_IS),
    V.ASK_WHY,
    V.ROUND_END,
    V.RETRY_END,
    ...oxQuestions.map((q) => q.statement),
    ...oxQuestions.map((q) => q.explain),
    ...subjectQuestions.flatMap((q) => [q.statement, q.explain, ...q.reasons]),
    OX_REASON_UNSURE,
    ...Object.values(oxReasons).flat(),
    ...OX_SIZES.flatMap((size) => upTo(size).map((n) => V.scoreLine(roundScore(n, size)))),
    ...upTo(most).slice(1).map(V.totalLine),
    ...upTo(most).map(V.correctLine),
  ]),
];

await makeVoices("public/ox-quiz/voice", lines, (line) => {
  const counted = line.replace(/^(\d+)(문제 중에,|개 맞혔어\.)$/, (_, n, rest) => `${count(Number(n))} ${rest}`);
  // 괄호 안의 한자는 앞에 훈과 음이 있으므로 읽지 않는다. [가치]처럼 소리를 적은 괄호는 벗긴다
  const plain = counted.replace(/\([一-龥]\)/g, "").replace(/[[\]]/g, "");
  return SAY.reduce((s, [from, to]) => s.replaceAll(from, to), plain);
});
