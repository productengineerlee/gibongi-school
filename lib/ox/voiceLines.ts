import type { OxChoice } from "./game";

/**
 * O,X 퀴즈에서 문제·해설·이유 말고 소리 내어 읽는 말. 화면과 scripts/make-ox-voice.mjs가 같이 쓴다.
 * 고치면 스크립트를 다시 실행한다.
 */
export const RIGHT = "정답이야!";
export const ANSWER_IS: Record<OxChoice, string> = { O: "정답은 오야.", X: "정답은 엑스야.", T: "정답은 세모야." };
export const ASK_WHY = "왜 그렇게 생각했어? 버튼을 누르고 말해 줘.";
export const ROUND_END = "도전 끝!";
export const RETRY_END = "다시 풀기 끝!";
export const scoreLine = (score: number) => `${score}점이야.`;
export const totalLine = (total: number) => `${total}문제 중에,`;
export const correctLine = (correct: number) => `${correct}개 맞혔어.`;
