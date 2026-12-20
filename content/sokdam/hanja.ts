/** 입문용 쉬운 한자. 한자 퀴즈의 오답 보기로도 쓴다. */
export type SokdamHanja = { char: string; hun: string; eum: string };

export const SOKDAM_HANJA: SokdamHanja[] = [
  { char: "口", hun: "입", eum: "구" },
  { char: "言", hun: "말씀", eum: "언" },
  { char: "心", hun: "마음", eum: "심" },
  { char: "耳", hun: "귀", eum: "이" },
  { char: "目", hun: "눈", eum: "목" },
  { char: "手", hun: "손", eum: "수" },
  { char: "足", hun: "발", eum: "족" },
  { char: "山", hun: "메(산)", eum: "산" },
  { char: "水", hun: "물", eum: "수" },
  { char: "人", hun: "사람", eum: "인" },
  { char: "黑", hun: "검을", eum: "흑" },
  { char: "友", hun: "벗", eum: "우" },
  { char: "學", hun: "배울", eum: "학" },
  { char: "書", hun: "글", eum: "서" },
  { char: "牛", hun: "소", eum: "우" },
  { char: "龍", hun: "용", eum: "룡" },
  { char: "才", hun: "재주", eum: "재" },
  { char: "角", hun: "뿔", eum: "각" },
  { char: "虎", hun: "범", eum: "호" },
  { char: "孝", hun: "효도", eum: "효" },
  { char: "兄", hun: "형", eum: "형" },
  { char: "玉", hun: "구슬", eum: "옥" },
  { char: "雨", hun: "비", eum: "우" },
  { char: "雪", hun: "눈", eum: "설" },
];

export function findHanja(char: string) {
  return SOKDAM_HANJA.find((h) => h.char === char);
}
