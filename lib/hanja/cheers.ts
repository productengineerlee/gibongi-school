/** 퀴즈에서 자룡이가 하는 짧은 칭찬·격려. 소리 내어 읽으므로 짧게, 기호 없이 쓴다. */
const CHEERS = {
  /** 한 번에 맞힘 */
  right: ["잘했어!", "좋아!", "오호, 대단한데!", "바로 그거야!", "와, 정답이야!", "멋지다!"],
  /** 세 문제 이상 이어서 한 번에 맞힘 */
  streak: ["오호, 또 맞혔네! 대단한데!", "와, 계속 맞히고 있어!", "이야, 정말 잘하는데!"],
  /** 틀린 뒤에 맞힘 */
  rightAfterWrong: ["그렇지, 찾았구나!", "좋아, 다시 해서 맞혔네!", "끝까지 해냈구나, 멋져!"],
  /** 처음 틀림 */
  wrong: ["괜찮아, 다시 천천히 볼래?", "앗, 아쉽다! 천천히 다시 볼까?", "괜찮아, 한 번 더 골라 보자."],
  /** 같은 문제에서 또 틀림 */
  wrongAgain: ["어려웠지? 남은 것 중에서 찾아보자.", "괜찮아, 이제 거의 다 찾았어!", "서두르지 않아도 돼. 천천히 보자."],
  /** 연결하기: 하나 이음 */
  matched: ["좋아!", "잘했어!", "그렇지!", "맞아!", "오호!"],
  /** 연결하기: 모두 이음 */
  matchedAll: ["모두 짝지었어! 대단해!", "오호, 다 이었네! 잘했어!", "와, 전부 찾았구나!"],
  /** 연결하기: 잘못 이음 */
  mismatched: ["괜찮아, 다시 천천히 볼래?", "앗, 다른 짝이 있어. 다시 찾아볼까?", "괜찮아, 한 번 더 이어 보자."],
  /** 획을 처음 틀림 */
  stroke: ["괜찮아, 다시 천천히 써 볼래?", "앗, 아쉽다! 다시 써 볼까?", "괜찮아, 한 번 더 해 보자."],
} as const;

export type CheerKind = keyof typeof CHEERS;

const last: Partial<Record<CheerKind, string>> = {};

/** 상황에 맞는 말을 하나 고른다. 바로 앞에 한 말은 되풀이하지 않는다. */
export function cheer(kind: CheerKind): string {
  const pool = CHEERS[kind].filter((x) => x !== last[kind]);
  const text = pool[Math.floor(Math.random() * pool.length)];
  last[kind] = text;
  return text;
}
