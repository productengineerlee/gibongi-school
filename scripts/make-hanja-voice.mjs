/**
 * 자룡이의 칭찬·격려(lib/hanja/cheers.ts)와 퀴즈 문제(lib/hanja/lines.ts)를 음성 파일로 만든다.
 *   node scripts/make-hanja-voice.mjs            → public/hanja/voice/*.mp3 와 lib/hanja/voiceFiles.ts
 *   node scripts/make-hanja-voice.mjs --sample 폴더 목소리이름  → 견본만 그 폴더에 만든다
 *
 * 말이나 한자를 고치면 다시 실행한다. 이미 있는 파일은 두고 새 말만 만든다. 다시 만들지 않은 말은 기기 음성으로 읽는다.
 * .env.local의 AZURE_SPEECH_KEY, AZURE_SPEECH_ENDPOINT를 쓴다. 아이 이름이 든 말은 절대 보내지 않는다.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CATALOG_8 } from "../lib/hanja/catalog.ts";
import { CHEERS } from "../lib/hanja/cheers.ts";
import { HANJA } from "../lib/hanja/data.ts";
import { QUIZ_LINES, charLine, strokeLine } from "../lib/hanja/lines.ts";

/** 두 목소리를 비교하는 중. 하나로 정하면 나머지를 지우고 다시 실행한다. */
const VOICES = {
  sunhi: "ko-KR-SunHi:DragonHDLatestNeural",
  seohyeon: "ko-KR-SeoHyeonNeural",
};
const RATE = "+0%";
const DIR = "public/hanja/voice";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const key = process.env.AZURE_SPEECH_KEY?.trim();
const endpoint = process.env.AZURE_SPEECH_ENDPOINT?.trim().replace(/\/+$/, "");
if (!key || !/^https:\/\/[a-z0-9-]+\.cognitiveservices\.azure\.com$/i.test(endpoint ?? "")) {
  console.error(".env.local에 AZURE_SPEECH_KEY와 AZURE_SPEECH_ENDPOINT를 넣어 주세요.");
  process.exit(1);
}

async function make(text, voice) {
  const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="ko-KR"><voice name="${voice}"><mstts:silence type="Leading-exact" value="30ms"/><mstts:silence type="Tailing-exact" value="150ms"/><prosody rate="${RATE}">${text}</prosody></voice></speak>`;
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
    });
    if (res.ok) {
      const audio = Buffer.from(await res.arrayBuffer());
      if (audio.length > 1000) return audio;
      throw new Error(`빈 음성: ${text}`);
    }
    if (res.status !== 429 || tries >= 10) throw new Error(`음성을 만들지 못했어요 (${res.status}): ${text}`);
    await new Promise((r) => setTimeout(r, 3000 * tries));
  }
}

const names = [...new Set([...CATALOG_8, ...HANJA].map((h) => `${h.hun} ${h.eum}`))];
const texts = [...new Set([...Object.values(CHEERS).flat(), ...Object.values(QUIZ_LINES), ...names.flatMap((n) => [strokeLine(n), charLine(n)])])];

if (process.argv[2] === "--sample") {
  const [, , , dir, voice] = process.argv;
  mkdirSync(dir, { recursive: true });
  for (const [i, text] of ["잘했어!", "오호, 대단한데!", "괜찮아, 다시 천천히 볼래?"].entries()) writeFileSync(join(dir, `${i}.mp3`), await make(text, voice));
  process.exit(0);
}

/** 무료 요금제는 1분에 20번까지만 받아 준다. */
const GAP_MS = 3500;
mkdirSync(DIR, { recursive: true });
/** 붙여 읽으면 음이 다르게 들리는 이름(바깥 뇌, 아비브)은 사이를 살짝 띄워 읽힌다. */
const APART = {
  sunhi: ["바깥 외", "아비 부"],
  seohyeon: ["바깥 외", "아비 부", "학교 교", "쇠 금", "큰 대", "흰 백", "서녘 서", "물 수", "메 산", "달 월"],
};
const spoken = (text, id) => APART[id].reduce((t, n) => t.replace(`'${n}'`, n.replace(" ", ", ")), text);
const made = {};
let fresh = 0;
for (const [id, voice] of Object.entries(VOICES)) {
  made[id] = {};
  for (const text of texts) {
    const file = `${createHash("sha1").update(`${voice}|${RATE}|${spoken(text, id)}`).digest("hex").slice(0, 10)}.mp3`;
    made[id][text] = file;
    if (existsSync(join(DIR, file))) continue;
    writeFileSync(join(DIR, file), await make(spoken(text, id), voice));
    fresh++;
    await new Promise((r) => setTimeout(r, GAP_MS));
  }
}
// 다 만든 뒤에 목록을 바꾸고, 이제 안 쓰는 파일을 지운다.
writeFileSync(
  "lib/hanja/voiceFiles.ts",
  `/** scripts/make-hanja-voice.mjs가 만든 파일. 직접 고치지 않는다. 목소리 → 말 → public/hanja/voice의 음성 파일 */
export type VoiceId = ${Object.keys(VOICES).map((v) => JSON.stringify(v)).join(" | ")};
export const VOICE_FILES: Record<VoiceId, Record<string, string>> = ${JSON.stringify(made, null, 2)};
`,
);
const used = new Set(Object.values(made).flatMap((m) => Object.values(m)));
for (const f of readdirSync(DIR)) if (f.endsWith(".mp3") && !used.has(f)) rmSync(join(DIR, f));
console.log(`모두 ${used.size}개, 새로 만든 것 ${fresh}개`);
