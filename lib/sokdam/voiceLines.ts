import { idiomLabel, type Sokdam } from "@/content/sokdam";

/**
 * 속담에서 소리 내어 읽는 말. 화면(lib/sokdam/speech.ts)과 음성 파일을 만드는
 * scripts/make-sokdam-voice.mjs가 같이 쓴다. 고치면 스크립트를 다시 실행한다.
 */
const ended = (text: string) => (/[.!?…]$/.test(text) ? text : `${text}.`);

export const proverbLine = (s: Sokdam) => ended(s.text.replace(/[[\]]/g, ""));
export const meaningLine = (s: Sokdam) => ended(s.meaning);
/** 상황 문제의 본문 */
export const exampleLine = (s: Sokdam) => ended(s.example);
/** 빈칸 문제의 본문: 빈칸은 "무엇"으로 읽는다 */
export const blankLine = (s: Sokdam) => ended(s.text.replace(/\[[^\]]+\]/g, "무엇"));
/** 짝 잇기: 앞부분은 뒤가 이어지게 쉼표로 읽는다 */
export const leftLine = (left: string) => (/[,.!?…]$/.test(left) ? left : `${left},`);
export const rightLine = (right: string) => ended(right);
export const hanjaLine = (label: string) => ended(label);

/** 사자성어 문제의 본문과 묻는 말 */
export const idiomLine = (s: Sokdam) => `${s.idiom!.reading}. ${ended(s.idiom!.meaning)}`;
export const idiomAsk = (s: Sokdam) => `이 ${idiomLabel(s.idiom!.hanja)}와 뜻이 비슷한 속담은 무엇일까요?`;

export const ASK = {
  blank: "빈칸에 들어갈 말은 무엇일까요?",
  meaning: "이 속담의 뜻은 무엇일까요?",
  situation: "이럴 때 어울리는 속담은 무엇일까요?",
} as const;

export const RIGHT = "정답이야!";
export const WRONG = "아쉬워. 정답을 들려줄게.";
export const MATCH_ALL = "모두 맞았어! 정말 잘했어.";
/** 짝 잇기에서 몇 개 맞았는지 (한 판에 5쌍이라 다 맞지 않으면 0~4개) */
export const MATCH_SOME = [
  "괜찮아. 초록 점선이 정답이야.",
  "한 개 맞았어. 초록 점선이 정답이야.",
  "두 개 맞았어. 초록 점선이 정답이야.",
  "세 개 맞았어. 초록 점선이 정답이야.",
  "네 개 맞았어. 초록 점선이 정답이야.",
];
