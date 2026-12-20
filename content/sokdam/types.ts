/**
 * 속담 메뉴 데이터 모양.
 * text 안의 [대괄호]가 빈칸이다. 같은 낱말이 두 번 빈칸이면 [ ]를 두 번 쓴다.
 */
export type SokdamIdiom = { hanja: string; reading: string; meaning: string };
export type SokdamEnglish = { text: string; meaning: string };

export type Sokdam = {
  id: string;
  /** 속담. 빈칸 낱말을 [ ]로 감싼다. 예: "발 없는 말이 [천 리] 간다" */
  text: string;
  /** 빈칸 퀴즈의 오답 보기 3개 */
  wrong: [string, string, string];
  /** 1~2학년 눈높이 뜻 (한두 문장) */
  meaning: string;
  /** 낱말 풀이가 필요할 때 (예: 군말, 세 치) */
  word?: string;
  /** 이럴 때 써요: 생활 속 상황 */
  example: string;
  /** components/sokdam/SokdamArt.tsx 의 그림 이름 */
  art: string;
  /** 더 알아보기 (심화). 있는 것만 보여 준다. */
  idiom?: SokdamIdiom;
  /** content/sokdam/hanja.ts 의 한자 한 글자 */
  hanja?: string;
  english?: SokdamEnglish;
  /** 뜻이 비슷한 속담끼리 같은 이름. 퀴즈에서 서로 오답 보기로 나오지 않는다. */
  similar?: string;
};

export type SokdamSet = { id: string; title: string; ids: string[] };

export type SokdamTopic = {
  id: string;
  title: string;
  emoji: string;
  lede: string;
  /** 주제 대표 그림 이름 */
  art: string;
  level: "intro";
  items: Sokdam[];
  /** 한 번에 보기 좋은 묶음 (1학년은 10장씩) */
  sets: SokdamSet[];
};
