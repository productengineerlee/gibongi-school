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
const { GRADE8_UNITS, RULES, hanjaOf } = await import("../lib/hanja/grade8.ts");
const L = await import("../lib/hanja/lines.ts");

const VOICE = "ko-KR-SunHi:DragonHDLatestNeural";
const DIR = "public/hanja/voice";
/** 무료 요금제는 1분에 20번까지만 받아 준다. */
const GAP_MS = 3500;
const MAKE = !process.argv.includes("--now");

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const key = process.env.AZURE_SPEECH_KEY?.trim();
const endpoint = process.env.AZURE_SPEECH_ENDPOINT?.trim().replace(/\/+$/, "");
if (MAKE && (!key || !/^https:\/\/[a-z0-9-]+\.cognitiveservices\.azure\.com$/i.test(endpoint ?? ""))) {
  console.error(".env.local에 AZURE_SPEECH_KEY와 AZURE_SPEECH_ENDPOINT를 넣어 주세요.");
  process.exit(1);
}

const names = [...new Set([...CATALOG_8, ...HANJA, ...RULES.map((r) => hanjaOf(r.char)).filter(Boolean)].map((h) => `${h.hun} ${h.eum}`))];
const units = GRADE8_UNITS.map((u) => u.title);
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

/** 붙여 읽으면 음이 다르게 들리는 이름(바깥 뇌, 아비브)은 사이를 살짝 띄워 읽힌다. */
const APART = ["바깥 외", "아비 부"];
/** 글자와 다르게 읽어야 하는 곳 */
function spoken(text) {
  const score = text.match(/^(\d+)점이야!$/);
  if (score) return `${{ 0: "영", 100: "백" }[score[1]] ?? L.strokeWord(Number(score[1]))} 점이야!`;
  let t = APART.reduce((s, n) => s.replaceAll(`'${n}'`, n.replace(" ", ", ")).replaceAll(`${n}!`, `${n.replace(" ", ", ")}!`), text);
  t = t.replace(/필순 원칙 (\d)/, (_, n) => `필순 원칙 ${L.strokeWord(Number(n))}`).replace("7원칙", "칠원칙");
  return t.replace("①", "일").replace("②", "이").replace("·", ", ");
}

const FRAME = 144; // 24kHz 48kbps mp3 한 조각(24ms)
/** 말이 끝난 뒤의 빈 시간을 0.15초만 남기고 잘라 낸다. 조각마다 적힌 소리 크기(global_gain)를 본다. */
function trimTail(audio) {
  const count = Math.floor(audio.length / FRAME);
  let last = -1;
  for (let f = 0; f < count; f++) {
    const at = f * FRAME;
    if (audio[at] !== 0xff) return audio; // 모르는 모양이면 그대로 둔다
    const bits = (from, n) => Array.from({ length: n }, (_, i) => (audio[at + 4 + ((from + i) >> 3)] >> (7 - ((from + i) & 7))) & 1).reduce((v, b) => v * 2 + b, 0);
    if (bits(9, 12) > 0 && bits(30, 8) >= 145) last = f;
  }
  return last < 0 ? audio : audio.subarray(0, Math.min(count, last + 7) * FRAME);
}

async function make(text) {
  const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="ko-KR"><voice name="${VOICE}">${text}</voice></speak>`;
  for (let tries = 1; ; tries++) {
    const res = await fetch(`${endpoint}/tts/cognitiveservices/v1`, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": key,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
        "User-Agent": "voice-maker",
      },
      body: ssml,
    }).catch(() => null);
    if (res?.ok) {
      const audio = Buffer.from(await res.arrayBuffer());
      if (audio.length > 1000) return trimTail(audio);
    } else if (res && res.status !== 429 && res.status < 500) throw new Error(`음성을 만들지 못했어요 (${res.status}): ${text}`);
    if (tries >= 40) throw new Error(`여러 번 해도 음성을 만들지 못했어요: ${text}`);
    await new Promise((r) => setTimeout(r, Math.min(15000, 3000 * tries)));
  }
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
