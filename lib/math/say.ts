import type { Q } from "./types";

/**
 * 1~2학년 글을 소리로 읽을 말로 바꾼다. 기기 음성은 "5 − 1"이나 "3개"를 엉뚱하게 읽기 쉬워서,
 * 식은 "오 빼기 일", 개수는 "세 개"처럼 미리 한글로 풀어 준다.
 */
const DIGIT = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
const ONES = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉"];
const TENS = ["", "열", "스물", "서른", "마흔", "쉰", "예순", "일흔", "여든", "아흔"];

/** 수로 읽기: 305 → 삼백오, 59100 → 오만 구천백 (0~99999999) */
export function sino(n: number): string {
  if (n === 0) return "영";
  if (n > 9999) return `${n < 20000 ? "" : sino(Math.floor(n / 10000))}만${n % 10000 ? ` ${sino(n % 10000)}` : ""}`;
  return String(n)
    .padStart(4, "0")
    .split("")
    .map((c, i) => (c === "0" ? "" : `${c === "1" && i < 3 ? "" : DIGIT[Number(c)]}${["천", "백", "십", ""][i]}`))
    .join("");
}

/** 물건을 셀 때처럼 읽기: 3 → 세, 20 → 스무, 35 → 서른다섯. 0과 100부터는 수로 읽는다. */
export function native(n: number): string {
  if (n < 1 || n > 99) return sino(n);
  if (n === 20) return "스무";
  return TENS[Math.floor(n / 10)] + ONES[n % 10];
}

/** 하나, 둘 하고 세는 단위. 나머지(원, 분, 일, 층, 점, 단, 쪽 …)는 수로 읽는다. */
const COUNTED = /^(개(?!월)|명|마리|번|장|자루|권|송이|봉지|상자|묶음|칸|줄|시|대|뼘|켤레|짝(?!꿍)|판|팀|걸음|배|살|가지)/;

const batchim = (c: string) => {
  const code = c.charCodeAt(0) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 !== 0;
};

export function toSpeech(text: string): string {
  // 번호표의 "34번"은 세는 말이 아니다
  const ticket = text.includes("번호표");
  return text
    .replace(/\*\*|💡/g, "")
    .replace(/(\d+)\((천|백|십)\)/g, "$2")
    .replace(/(\d+) > (\d+)(이?라서)/g, (_, a, b) => `${a}${batchim(sino(Number(a)).slice(-1)) ? "이" : "가"} ${b}보다 커서`)
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1")
    .replace(/(?<!\d)1번째/g, "첫 번째")
    .replace(/(\d+)(?=번 문제)/g, (d) => (d.length > 8 ? d : sino(Number(d))))
    // 소수, 분수, 아홉 자리가 넘는 수는 기기 음성이 읽는 대로 둔다
    .replace(/(?<![\d./:])(\d{1,8})(?!\d|[./:]\d)([가-힣]*)/g, (_, d: string, unit: string) => {
      const n = Number(d);
      if (unit.startsWith("월") && (n === 6 || n === 10)) return (n === 6 ? "유" : "시") + unit;
      if (COUNTED.test(unit) && !(ticket && unit.startsWith("번"))) return `${native(n)} ${unit}`;
      return sino(n) + (/^(개월|층|쪽)/.test(unit) ? " " : "") + unit;
    })
    .replace(/ ?cm(?![a-z])/g, " 센티미터")
    .replace(/ ?\bm(?![a-z])/g, " 미터")
    .replace(/□/g, "네모")
    .replace(/△/g, "세모")
    .replace(/○/g, "동그라미")
    .replace(/ ?\+ ?/g, " 더하기 ")
    .replace(/ ?− ?/g, " 빼기 ")
    .replace(/ ?× ?/g, " 곱하기 ")
    .replace(/(\S) ?= ?/g, (_, c: string) => `${c}${batchim(c) ? "은" : "는"} `)
    .replace(/["'↘]/g, "")
    .replace(/[()]/g, " ")
    .replace(/·|…/g, ", ")
    .replace(/\s+([.,!?])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * AI 튜터의 말. 글 없이 소리만 듣는 아이도 있어서 "화면을 봐"로 바꾸지 않는다.
 * 수를 읽는 법을 묻는 문제만은 풀어 읽으면 바로 답이 되므로 그대로 둔다.
 */
export const tutorSpeech = (text: string) => (/\d(개|층)는 어떻게 읽을까/.test(text) ? text : toSpeech(text));

/** 문제 읽기. 읽어 주면 답이 새는 문제는 화면을 보게 하고, 글로 된 보기는 함께 읽는다. */
export function questionSpeech(q: Pick<Q, "q" | "choices">): string {
  const ask = q.q
    // "사과 4개는 어떻게 읽을까?" → 수를 소리 내면 바로 답이 된다
    .replace(/^.*\d+(개|층)는 어떻게 읽을까/, "화면에 있는 수는 어떻게 읽을까")
    // '열다섯'을 숫자로 썼어. "105." → "백오"라고 읽으면 틀린 것이 드러난다
    .replace(/(숫자로 썼어\.) "\d+[^"]*"/, "$1 화면에 보이는 수야.");
  const words = (q.choices ?? []).filter((c) => /[가-힣]/.test(c) && c !== "맞아" && c !== "틀려");
  if (words.length < 2) return toSpeech(ask);
  const list = `${words.slice(0, -1).join(", ")}, 아니면 ${words.at(-1)}?`;
  return `${toSpeech(ask)} ${toSpeech(list)}`;
}

/**
 * 한 번에 읽을 만큼 나눈다. 나눈 자리마다 소리가 뚝 끊기므로 되도록 한 번에 읽고,
 * 아주 긴 말만 문장 끝에서 나눈다 (어떤 음성은 15초가 넘으면 중간에 멈춘다).
 */
const LONG = 90;
export function chunks(text: string): string[] {
  const out: string[] = [];
  for (const s of text.match(/[^.!?]+[.!?]*/g) ?? []) {
    const last = out.at(-1);
    if (last !== undefined && last.length + s.length <= LONG) out[out.length - 1] = last + s;
    else out.push(s.trim());
  }
  return out.filter(Boolean);
}
