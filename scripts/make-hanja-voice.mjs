/**
 * 초등한자에서 자룡이가 하는 말(lib/hanja/cheers.ts, lib/hanja/lines.ts)을 음성 파일로 만든다.
 *   node scripts/make-hanja-voice.mjs         → 없는 것만 public/hanja/voice/*.mp3 로 만들고 lib/hanja/voiceFiles.ts를 새로 쓴다
 *   node scripts/make-hanja-voice.mjs --now   → 새로 만들지 않고, 지금 있는 파일만으로 목록을 쓴다
 *
 * 말이나 한자를 고치면 다시 실행한다. 중간에 멈춰도 다시 실행하면 이어서 만든다.
 * .env.local의 AZURE_SPEECH_KEY, AZURE_SPEECH_ENDPOINT를 쓴다. 아이 이름이 든 말은 여기서 만들지 않는다.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { join } from "node:path";
import { VOICE, checkKey, make, trimTail } from "./hanja-voice-kit.mjs";

// 앱 코드처럼 확장자 없는 경로로 부른다
registerHooks({
  resolve(name, context, next) {
    if (name.startsWith("./") && context.parentURL) {
      const url = new URL(`${name}.ts`, context.parentURL);
      if (existsSync(url)) return next(url.href, context);
    }
    return next(name, context);
  },
});
const { CATALOG_8 } = await import("../lib/hanja/catalog.ts");
const { CHEERS } = await import("../lib/hanja/cheers.ts");
const { HANJA } = await import("../lib/hanja/data.ts");
const { GRADE8_UNITS, LATER_HANJA, LATER_UNITS, RULES, hanjaOf } = await import("../lib/hanja/grade8.ts");
const L = await import("../lib/hanja/lines.ts");

const DIR = "public/hanja/voice";
/** 무료 요금제는 1분에 20번까지만 받아 준다. */
const GAP_MS = 3500;
const MAKE = !process.argv.includes("--now");

if (MAKE) checkKey();

const names = [...new Set([...CATALOG_8, ...HANJA, ...LATER_HANJA.flat(), ...RULES.map((r) => hanjaOf(r.char)).filter(Boolean)].map((h) => `${h.hun} ${h.eum}`))];
const units = [...GRADE8_UNITS, ...LATER_UNITS.flat()].map((u) => u.title);
const REPS = [3, 5, 10];
const texts = [
  ...new Set([
    ...Object.values(CHEERS).flat(),
    ...Object.values(L.QUIZ_LINES),
    ...names.flatMap((n) => [L.strokeLine(n), L.charLine(n)]),
    ...names.flatMap((n) => [L.nameLine(n), L.introLine(n), L.repeatLine(n)]),
    ...Object.values(L.LEARN_LINES),
    ...L.LEARN_OOPS,
    ...RULES.map((r, i) => L.ruleLine(i + 1, r.title, `${hanjaOf(r.char).hun} ${hanjaOf(r.char).eum}`)),
    ...REPS.flatMap((r) => [L.startLine(r), L.repsDoneLine(r), ...Array.from({ length: r - 1 }, (_, i) => L.leftLine(i + 1, r))]),
    ...Object.values(L.HOME_LINES),
    // 하루에 나오는 묶음은 대개 하나이거나 이어진 둘이다
    ...units.flatMap((u, i) => [L.todayLine([u]), ...(units[i + 1] ? [L.todayLine([u, units[i + 1]])] : [])]),
    ...Array.from({ length: 101 }, (_, i) => L.scoreLine(100 - i)),
  ]),
];

/** 붙여 읽으면 음이 다르게 들리는 이름(바깥 뇌, 아비브, 움직일 똥, 그럴 련)은 사이를 살짝 띄워 읽힌다. */
const APART = ["바깥 외", "아비 부", "오른 우", "낮 오", "저자 시", "움직일 동", "아닐 불", "편안 안", "들 입", "있을 유", "그럴 연", "기를 육", "낯 면", "꽃 화", "살 주", "심을 식", "무거울 중", "오를 등", "적을 소", "여름 하", "저녁 석", "글월 문", "공평할 공", "돌이킬 반", "나눌 분", "대신할 대", "쓸 용", "이룰 성", "지을 작", "놓을 방", "모일 사", "부을 주", "셀 계", "급할 급", "살필 성", "믿을 신", "날랠 용", "높을 고", "나눌 반", "사라질 소", "약할 약", "짧을 단", "필 발", "모을 집", "옮길 운", "마실 음", "대할 대", "읽을 독", "각각 각", "과목 과", "집 당", "뜻 의", "약 약", "업 업", "반 반", "떼 부", "뜰 정", "이할 리", "맑을 청", "지경 계", "눈 설", "잃을 실", "길 영", "말미암을 유", "사귈 교", "많을 다", "죽을 사", "옷 의", "있을 재", "합할 합", "다를 별", "말씀 언", "가까울 근", "옷 복", "밤 야", "기름 유", "정할 정", "쓸 고", "기다릴 대", "큰 바다 양", "사람 자", "등급 급", "병 병", "강할 강", "구분할 구", "빠를 속", "익힐 습", "들 야", "글 장", "낮 주", "열 개", "이길 승", "볕 양", "누를 황", "느낄 감", "길 로", "따뜻할 온", "멀 원", "은 은", "의원 의", "푸를 록", "성 박", "법 식", "꽃부리 영", "향할 향", "눈 목", "하여금 사", "사랑 애", "차례 번", "통할 통", "예도 례", "쌀 미", "겨레 족", "뿌리 근", "동산 원", "오얏 리"];
/** 글자와 다르게 읽어야 하는 곳 */
const apart = (n) => n.replace(/ (?=\S+$)/, ", ");
function spoken(text) {
  // 그대로 읽히면 말이 빠지거나 사이가 너무 벌어지는 것들
  if (text === "문 문!") return "문! 문!";
  if (text === "다섯 오! 따라 말해 봐, 다섯 오!") return "다섯 오. 따라 말해 봐, 다섯 오.";
  if (text === "성 성! 따라 말해 봐, 성 성!") return "성 성. 따라 말해 봐, 성 성.";
  if (text === "기 기! 따라 말해 봐, 기 기!") return "기 기. 따라 말해 봐, 기 기.";
  if (text.startsWith("필순 원칙 7!")) return text.replace("필순 원칙 7!", "필순 원칙 칠.");
  const score = text.match(/^(\d+)점이야!$/);
  if (score) return `${{ 0: "영", 100: "백" }[score[1]] ?? L.strokeWord(Number(score[1]))} 점이야!`;
  let t = APART.reduce((s, n) => s.replaceAll(`'${n}'`, apart(n)).replaceAll(`${n}!`, `${apart(n)}!`), text);
  t = t.replace(/필순 원칙 (\d)/, (_, n) => `필순 원칙 ${L.strokeWord(Number(n))}`).replace("7원칙", "칠원칙");
  return t.replace("①", "일").replace("②", "이").replace("·", ", ");
}

mkdirSync(DIR, { recursive: true });
const made = {};
let fresh = 0;
for (const text of texts) {
  const file = `${createHash("sha1").update(`${VOICE}|+0%|${spoken(text)}`).digest("hex").slice(0, 10)}.mp3`;
  const path = join(DIR, file);
  if (existsSync(path)) {
    const audio = readFileSync(path);
    const short = trimTail(audio);
    if (short.length < audio.length) writeFileSync(path, short);
  } else if (MAKE) {
    writeFileSync(path, await make(spoken(text)));
    fresh++;
    await new Promise((r) => setTimeout(r, GAP_MS));
  } else continue;
  made[text] = file;
}
// 다 만든 뒤에 목록을 바꾸고, 이제 안 쓰는 파일을 지운다.
writeFileSync(
  "lib/hanja/voiceFiles.ts",
  `/** scripts/make-hanja-voice.mjs가 만든 파일. 직접 고치지 않는다. 말 → public/hanja/voice의 음성 파일 */
export const VOICE_FILES: Record<string, string> = ${JSON.stringify(made, null, 2)};
`,
);
const used = new Set(Object.values(made));
for (const f of readdirSync(DIR)) if (f.endsWith(".mp3") && !used.has(f)) rmSync(join(DIR, f));
console.log(`말 ${texts.length}개 중 음성 ${Object.keys(made).length}개, 새로 만든 것 ${fresh}개`);
