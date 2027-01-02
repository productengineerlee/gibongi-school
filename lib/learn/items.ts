/**
 * 학습 기록 연동: 항목 이름과 값의 모양, 합치는 규칙. 화면과 서버가 함께 쓴다.
 * 합치는 규칙은 supabase/tutor/14_learn_sync.sql의 learn_sync와 같아야 한다.
 *
 *   math/3-1-1-1, math/3-1-1/test      별 1~3
 *   sokdam/mj01                        1 배움, 0 지움
 *   hanja/learned/一, hanja/rule/2     1
 *   hanja/known/一                     1 한 번에 맞힘, 0 틀림
 *   hanja/daily, hanja/reps            3·5·10
 *   hanja/grade                        공부할 급수: all(차례로), grade8, grade7b, grade7 … (lib/hanja/grade8.ts)
 *   hanja/name                         자룡이가 부를 이름
 *   hanja/record/<id>                  퀴즈 기록
 *   eng/word/cat                       [복습 상자 1~5, 다시 볼 날, 틀린 횟수] (lib/english/plan.ts)
 *   eng/read/cat                       2단계 읽는 단어. 값은 eng/word와 같다
 *   eng/today                          [날, 배운 단어, 만난 단어, 마쳤으면 1]
 *   eng/mic                            1 말하기 켬, 0 끔
 *   eng/talk                           1 부모가 AI 영어 친구를 켬, 0 끔
 *   kor/word/3-2                       초등국어 낱말. 값은 eng/word와 같다 (lib/korean/plan.ts)
 *   kor/read/3                         초등국어 짧은 글. [마지막으로 읽은 날, 한 번에 맞힌 문제 0~3]
 *   kor/base/3                         한글 기초 차시. [마지막으로 한 날, 한 번에 맞힌 문제 0~20, 해 본 횟수]
 *   kor/start                          시작 단계 찾기. [찾은 날, 한글 기초 시작 차시 0~10(0은 필요 없음), 낱말 시작 단계 1~10]
 *   kor/write/20449                    한 줄 쓰기. [글감, 0 지움·1 화면에 씀·2 공책에 씀, 쓴 글(60자까지)]
 *   kor/today                          [날, 배운 낱말, 마쳤으면 1]
 *   kor/band                           고른 학년 묶음. 1 1·2학년, 3 3·4학년
 *   kor/word34/1-1                     초등국어 3·4학년 낱말. 값은 eng/word와 같다 (lib/korean/plan34.ts)
 *   kor/read34/1                       3·4학년 글. [마지막으로 읽은 날, 한 번에 맞힌 문제 0~4]
 *   kor/sent34/1                       3·4학년 문장 공부 차시. [마지막으로 한 날, 한 번에 맞힌 문제 0~7]
 *   kor/para34/20449                   3·4학년 문단 쓰기. [글감, 0 지움·쉼·1 화면에 씀·2 공책에 씀, 중심 문장, 뒷받침 문장, 뒷받침 문장]
 *   kor/today34                        3·4학년의 오늘. 값은 kor/today와 같다
 *   sci/lesson/4-10-4                  초등과학 차시(학년군-단원-차시). [마지막으로 한 날, 한 번에 맞힌 문제 0~3]
 *   sci/think/4-10-4/20820             생각 말하기. [처음 방법, 처음 생각, 나중 방법, 나중 생각]. 방법은 0 지움·1 말하거나 씀·2 고름 (lib/science/think.ts)
 *   sci/mic                            1 부모가 마이크를 켬, 0 끔
 *   attend/20449                       그날 출석: 1 도장을 찍을 수 있음, 2 찍음 (lib/attend/rules.ts)
 */

import { validLine, validPara } from "@/lib/korean/line";
import { validThink } from "@/lib/science/think";

/** 기기가 보내는 변경 하나 */
export type Change = { item: string; v: unknown; t: number };
/** 서버가 돌려주는 기록: 항목 → [값, 바뀐 시각(ms)] */
export type ServerItems = Record<string, [unknown, number]>;
export type LearnChild = { id: string; nickname: string };

export type SyncReply =
  | { state: "signed_out" }
  /** 표가 아직 없거나 Supabase를 쓰지 않는 곳 */
  | { state: "not_ready" }
  /** items: 고른 아이의 기록. 아이를 보내지 않았거나 이 계정의 아이가 아니면 null */
  | { state: "ready"; children: LearnChild[]; items: ServerItems | null };

/** 한 번에 보내는 변경 수 */
export const MAX_CHANGES = 500;

/** 큰 값이 남는 항목 (한 번 얻으면 줄지 않는다). 나머지는 나중에 바뀐 값이 남는다. */
export const keepsMax = (item: string) => /^(math|hanja\/learned|hanja\/rule)\//.test(item);

const int = (v: unknown, lo: number, hi: number) => typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi;

/** 정수 묶음이 정해진 범위 안에 있는지 */
const ints = (v: unknown, ...max: number[]) => Array.isArray(v) && v.length === max.length && max.every((m, i) => int(v[i], 0, m));

function validRecord(v: unknown): boolean {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const r = v as Record<string, unknown>;
  const score = (x: unknown) => typeof x === "number" && x >= 0 && x <= 100;
  return (
    Object.keys(r).every((k) => ["date", "day", "chars", "strokeScore", "quizScore", "total"].includes(k)) &&
    typeof r.date === "string" && r.date.length <= 10 &&
    int(r.day, -1, 1000) &&
    (r.chars === undefined || (typeof r.chars === "string" && r.chars.length <= 100)) &&
    score(r.strokeScore) && score(r.quizScore) && score(r.total)
  );
}

export function validItem(item: string, v: unknown): boolean {
  if (/^math\/[1-6]-[12]-\d{1,2}(-\d{1,2}|\/test)$/.test(item)) return int(v, 1, 3);
  if (/^sokdam\/[a-z]{1,8}\d{1,3}$/.test(item)) return int(v, 0, 1);
  if (/^hanja\/(learned|known)\/\p{Script=Han}$/u.test(item)) return int(v, 0, 1);
  if (/^hanja\/rule\/\d{1,2}$/.test(item)) return int(v, 0, 1);
  if (item === "hanja/daily" || item === "hanja/reps") return int(v, 1, 20);
  if (item === "hanja/grade") return typeof v === "string" && /^(all|grade\db?)$/.test(v);
  if (item === "hanja/name") return typeof v === "string" && v.length >= 1 && v.length <= 10;
  if (/^hanja\/record\/[a-z0-9]{1,30}$/.test(item)) return validRecord(v);
  if (/^eng\/(word|read)\/[a-z]{2,15}$/.test(item)) return ints(v, 5, 99999, 9999) && (v as number[])[0] >= 1;
  if (item === "eng/today") return ints(v, 99999, 100, 100, 1);
  if (item === "eng/mic" || item === "eng/talk") return int(v, 0, 1);
  if (/^kor\/word(34)?\/\d{1,2}-\d{1,2}$/.test(item)) return ints(v, 5, 99999, 9999) && (v as number[])[0] >= 1;
  if (/^kor\/read\/\d{1,2}$/.test(item)) return ints(v, 99999, 3);
  if (/^kor\/read34\/\d{1,2}$/.test(item)) return ints(v, 99999, 4);
  if (/^kor\/sent34\/\d{1,2}$/.test(item)) return ints(v, 99999, 7);
  if (/^kor\/base\/\d{1,2}$/.test(item)) return ints(v, 99999, 20, 99);
  if (item === "kor/start") return ints(v, 99999, 10, 10) && (v as number[])[2] >= 1;
  if (/^kor\/write\/\d{5}$/.test(item)) return Array.isArray(v) && v.length === 3 && int(v[0], 1, 99) && int(v[1], 0, 2) && validLine(v[2]) && (v[1] === 1) === (v[2] !== "");
  if (/^kor\/para34\/\d{5}$/.test(item)) return Array.isArray(v) && v.length === 5 && int(v[0], 1, 99) && int(v[1], 0, 2) && validPara(v.slice(2), v[1] === 1);
  if (item === "kor/band") return v === 1 || v === 3;
  if (item === "kor/today" || item === "kor/today34") return ints(v, 99999, 100, 1);
  if (/^sci\/lesson\/[46]-\d{1,2}-\d{1,2}$/.test(item)) return ints(v, 99999, 3);
  if (/^sci\/think\/[46]-\d{1,2}-\d{1,2}\/\d{5}$/.test(item)) return validThink(v);
  if (item === "sci/mic") return int(v, 0, 1);
  if (/^attend\/\d{5}$/.test(item)) return int(v, 1, 2);
  return false;
}

/** 요청에서 쓸 수 있는 변경만 고른다. 같은 항목은 마지막 것만. */
export function parseChanges(raw: unknown): Change[] {
  if (!Array.isArray(raw)) return [];
  const out = new Map<string, Change>();
  for (const c of raw.slice(0, MAX_CHANGES)) {
    if (!c || typeof c.item !== "string" || typeof c.t !== "number" || !(c.t >= 0 && c.t < 1e14)) continue;
    if (validItem(c.item, c.v)) out.set(c.item, { item: c.item, v: c.v, t: Math.floor(c.t) });
  }
  return [...out.values()];
}
