export type HanjaWord = {
  word: string;
  hanja: string;
  meaning: string;
};

/** 글자와 훈·음만 있는 최소 정보 */
export type HanjaBasic = {
  char: string;
  /** 훈 (뜻) */
  hun: string;
  /** 음 (소리) */
  eum: string;
};

export type Hanja = HanjaBasic & {
  strokes: number;
  /** 어린이용 한 줄 설명 */
  story: string;
  words: HanjaWord[];
};

/** 8급 기초 한자. 3자씩 하루 분량으로 묶는다. */
export const HANJA: Hanja[] = [
  {
    char: "一", hun: "한", eum: "일", strokes: 1,
    story: "막대기 하나를 옆으로 눕힌 모양이에요.",
    words: [{ word: "일등", hanja: "一等", meaning: "첫째 자리" }, { word: "일월", hanja: "一月", meaning: "한 해의 첫 달" }],
  },
  {
    char: "二", hun: "두", eum: "이", strokes: 2,
    story: "막대기 두 개를 위아래로 놓은 모양이에요.",
    words: [{ word: "이월", hanja: "二月", meaning: "한 해의 둘째 달" }, { word: "이층", hanja: "二層", meaning: "두 번째 층" }],
  },
  {
    char: "三", hun: "석", eum: "삼", strokes: 3,
    story: "막대기 세 개! 가운데가 제일 짧아요.",
    words: [{ word: "삼촌", hanja: "三寸", meaning: "아빠나 엄마의 남자 형제" }, { word: "삼월", hanja: "三月", meaning: "한 해의 셋째 달" }],
  },
  {
    char: "日", hun: "날", eum: "일", strokes: 4,
    story: "동그란 해를 네모나게 그린 모양이에요.",
    words: [{ word: "생일", hanja: "生日", meaning: "태어난 날" }, { word: "일기", hanja: "日記", meaning: "날마다 쓰는 기록" }],
  },
  {
    char: "月", hun: "달", eum: "월", strokes: 4,
    story: "밤하늘의 초승달을 본뜬 모양이에요.",
    words: [{ word: "월요일", hanja: "月曜日", meaning: "한 주의 첫 날" }, { word: "매월", hanja: "每月", meaning: "달마다" }],
  },
  {
    char: "火", hun: "불", eum: "화", strokes: 4,
    story: "활활 타오르는 불꽃 모양이에요.",
    words: [{ word: "화산", hanja: "火山", meaning: "불을 뿜는 산" }, { word: "화요일", hanja: "火曜日", meaning: "한 주의 둘째 날" }],
  },
  {
    char: "水", hun: "물", eum: "수", strokes: 4,
    story: "졸졸 흐르는 시냇물 모양이에요.",
    words: [{ word: "수영", hanja: "水泳", meaning: "물에서 헤엄치기" }, { word: "생수", hanja: "生水", meaning: "마시는 깨끗한 물" }],
  },
  {
    char: "木", hun: "나무", eum: "목", strokes: 4,
    story: "땅에 뿌리를 내린 나무 모양이에요.",
    words: [{ word: "목요일", hanja: "木曜日", meaning: "한 주의 넷째 날" }, { word: "목수", hanja: "木手", meaning: "나무로 집이나 물건을 만드는 사람" }],
  },
  {
    char: "金", hun: "쇠", eum: "금", strokes: 8,
    story: "땅속에 묻힌 반짝이는 금덩이 모양이에요. 성씨로 쓸 때는 '김'이라고 읽어요.",
    words: [{ word: "금메달", hanja: "金메달", meaning: "1등에게 주는 메달" }, { word: "금요일", hanja: "金曜日", meaning: "한 주의 다섯째 날" }],
  },
  {
    char: "土", hun: "흙", eum: "토", strokes: 3,
    story: "땅 위에 흙이 쌓인 모양이에요.",
    words: [{ word: "토요일", hanja: "土曜日", meaning: "한 주의 여섯째 날" }, { word: "황토", hanja: "黃土", meaning: "누런 흙" }],
  },
  {
    char: "山", hun: "메", eum: "산", strokes: 3,
    story: "봉우리 세 개가 솟은 산 모양이에요.",
    words: [{ word: "등산", hanja: "登山", meaning: "산에 오르기" }, { word: "화산", hanja: "火山", meaning: "불을 뿜는 산" }],
  },
  {
    char: "人", hun: "사람", eum: "인", strokes: 2,
    story: "사람이 옆으로 서서 걸어가는 모양이에요.",
    words: [{ word: "인형", hanja: "人形", meaning: "사람 모양 장난감" }, { word: "거인", hanja: "巨人", meaning: "아주 큰 사람" }],
  },
];

export const PER_DAY = 3;
/** 관리자가 하루에 넣을 수 있는 최대 글자 수 */
export const MAX_PER_DAY = 10;
export const DAY_COUNT = Math.ceil(HANJA.length / PER_DAY);

export function hanjaForDay(day: number): Hanja[] {
  const d = ((day % DAY_COUNT) + DAY_COUNT) % DAY_COUNT;
  return HANJA.slice(d * PER_DAY, d * PER_DAY + PER_DAY);
}

/** 날짜(로컬)로 오늘의 묶음 번호를 정한다. */
export function todayIndex(date = new Date()): number {
  const days = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return ((days % DAY_COUNT) + DAY_COUNT) % DAY_COUNT;
}

export function findHanja(char: string) {
  return HANJA.find((h) => h.char === char);
}

export const label = (h: HanjaBasic) => `${h.hun} ${h.eum}`;
