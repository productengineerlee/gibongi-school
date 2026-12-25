import { CATALOG_8 } from "./catalog";

/** 한국어문회 한자능력검정 배정한자 (급수마다 새로 나오는 글자만). 6급까지는 모두, 4급은 이 사이트에 나오는 글자만. */
const LEVELS: Record<string, string> = {
  "8급": CATALOG_8.map((h) => h.char).join(""),
  "7급Ⅱ": "工力子上內下不方午手世立右市左正江平安名全自男車足每空孝事物直姓前食後活氣家時記動海答間農場電道漢話",
  "7급": "口入千夕文川少夫天心主冬同出百老有色字地里休住邑來村命林育所洞花重面春秋祖便草紙問夏植登歌然算旗數語",
  "6급Ⅱ": "才公今反分功代半用各共光角利成身作形果放明社注始表和幸界科計急信省勇昨音風班高書神消弱球庭堂部理雪第術窓現淸短等童發新集業飮運意對會圖樂聞線題戰藥體讀",
  "6급": "太古目本石失永由交多米朴死式衣在合行向李別言京近例服使夜油定苦待度美洋英者郡根級病席孫特訓強區速習野章族晝通開番勝陽朝畫黃感路愛溫園號綠遠銀頭樹親禮醫",
  "4급": "犬",
};

const LEVEL_OF = new Map(Object.entries(LEVELS).flatMap(([level, chars]) => [...chars].map((c) => [c, level] as const)));

/** 그 글자의 급수. 표에 없는 글자면 null. */
export const levelOf = (char: string): string | null => LEVEL_OF.get(char) ?? null;

/** 8급이 아닌 글자에만 붙이는 급수 표기. 8급이거나 표에 없으면 null. */
export function extraLevel(char: string): string | null {
  const level = levelOf(char);
  return level === "8급" ? null : level;
}
