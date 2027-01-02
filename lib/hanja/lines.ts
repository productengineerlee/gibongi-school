/**
 * 퀴즈에서 자룡이가 읽는 문제와 안내.
 * scripts/make-hanja-voice.mjs도 이 문장으로 음성 파일을 만들므로, 고치면 그 스크립트를 다시 실행한다.
 * (스크립트가 바로 읽을 수 있게 다른 파일을 불러오지 않는다)
 */

/** 받침에 따라 은/는, 이/가 같은 조사를 고른다. */
export function josa(word: string, withBatchim: string, withoutBatchim: string) {
  const code = word.trim().slice(-1).charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return withoutBatchim;
  return code % 28 === 0 ? withoutBatchim : withBatchim;
}

/** 늘 같은 말 */
export const QUIZ_LINES = {
  meaning: "이 한자의 뜻과 소리는 뭘까?",
  match: "한자와 뜻을 짝지어 줘! 한자를 먼저 누르고, 뜻을 눌러.",
  strokeHint: "반짝이는 곳을 보고 써 봐!",
  retry: "좋아, 다시 도전해 보자!",
} as const;

/** 한자마다 다른 말. name은 "한 일" 같은 훈·음 */
export const strokeLine = (name: string) => `'${name}'${josa(name, "을", "를")} 순서대로 써 봐! 글자는 숨겨 뒀어.`;
export const charLine = (name: string) => `'${name}'${josa(name, "은", "는")} 어떤 한자일까?`;
