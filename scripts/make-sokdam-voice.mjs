/**
 * 속담에서 읽는 말(lib/sokdam/voiceLines.ts)을 선희 목소리 파일(public/sokdam/voice)로 만든다.
 * 쓰는 법은 scripts/sunhi-voice-kit.mjs에 있다.
 */
import { makeVoices } from "./sunhi-voice-kit.mjs";

const { SOKDAM_TOPICS } = await import("@/content/sokdam");
const { SOKDAM_HANJA } = await import("@/content/sokdam/hanja");
const V = await import("@/lib/sokdam/voiceLines");

/** 글자와 다르게 읽어야 하는 곳: [글, 읽을 말] */
const SAY = [
  ["'ㄱ'", "기역"],
  ["100번", "백 번"],
  ["10번", "열 번"],
  ["100점", "백 점"],
  ["1등", "일등"],
  ["24색", "이십사 색"],
  ["3월", "삼월"],
  ["8월", "팔월"],
  ["2단", "이 단"],
  ["메(산) 산", "메 산"],
  ["'丁'", "정"],
];

const items = SOKDAM_TOPICS.flatMap((t) => t.items);
const lines = [
  ...new Set([
    V.RIGHT,
    V.WRONG,
    V.MATCH_ALL,
    ...V.MATCH_SOME,
    ...Object.values(V.ASK),
    ...items.flatMap((s) => [V.proverbLine(s), V.meaningLine(s)]),
    ...items.map(V.blankLine),
    ...items.map(V.exampleLine),
    ...items.flatMap((s) => [V.leftLine(s.halves[0]), V.rightLine(s.halves[1])]),
    ...items.filter((s) => s.idiom).flatMap((s) => [V.idiomLine(s), V.idiomAsk(s)]),
    ...SOKDAM_HANJA.map((h) => V.hanjaLine(`${h.hun} ${h.eum}`)),
  ]),
];

await makeVoices("public/sokdam/voice", lines, (line) => SAY.reduce((s, [from, to]) => s.replaceAll(from, to), line));
