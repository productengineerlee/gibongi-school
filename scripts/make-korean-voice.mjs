/**
 * 초등국어 낱말·받아쓰기 문장(content/korean/words.ts), 짧은 글·문제(readings.ts), 한글 기초(base.ts), 한 줄 쓰기 글감(writing.ts), 말놀이(play.ts), 3·4학년 낱말과 예문(words34.ts)을 음성 파일로 만든다.
 *   node scripts/make-korean-voice.mjs   → public/korean/voice/*.mp3 와 lib/korean/voiceFiles.ts
 *
 * 글을 고치면 다시 실행한다. 이미 있는 파일은 다시 만들지 않고, 안 쓰는 파일은 지운다.
 * .env.local의 AZURE_SPEECH_KEY, AZURE_SPEECH_ENDPOINT를 쓴다.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BASE_LESSONS, clueText } from "../content/korean/base.ts";
import { jamoName, PLAY_ITEMS } from "../content/korean/play.ts";
import { READINGS } from "../content/korean/readings.ts";
import { WRITING_PROMPTS } from "../content/korean/writing.ts";
import { KOREAN_WORDS, plainSentence } from "../content/korean/words.ts";
import { plain34, WORDS_34 } from "../content/korean/words34.ts";

/** 선희. 서현보다 또렷해서 골랐다 (음성 인식으로 견줌, 2027-01-02) */
const VOICE = "ko-KR-SunHiNeural";
const DIR = "public/korean/voice";
const LIST = "lib/korean/voiceFiles.ts";
/** 무료 요금제는 1분에 20번까지만 받아 준다. */
const GAP_MS = 3200;

/** 글자와 다르게 읽는 말만 여기에 읽을 말을 적는다: 글 → 읽을 말 */
const SAY = {};

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const key = process.env.AZURE_SPEECH_KEY?.trim();
const endpoint = process.env.AZURE_SPEECH_ENDPOINT?.trim().replace(/\/+$/, "");
if (!key || !/^https:\/\/[a-z0-9-]+\.cognitiveservices\.azure\.com$/i.test(endpoint ?? "")) {
  console.error(".env.local에 AZURE_SPEECH_KEY와 AZURE_SPEECH_ENDPOINT를 넣어 주세요.");
  process.exit(1);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** 낱말도 마침표를 붙여야 끝을 내려 읽는다 */
const spoken = (text) => SAY[text] ?? (/[.?!]$/.test(text) ? text : `${text}.`);
const ssml = (text) =>
  `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="ko-KR"><voice name="${VOICE}"><mstts:silence type="Leading-exact" value="50ms"/><mstts:silence type="Tailing-exact" value="200ms"/>${spoken(text)}</voice></speak>`;

async function make(body, text) {
  for (let tries = 1; ; tries++) {
    const res = await fetch(`${endpoint}/tts/cognitiveservices/v1`, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": key,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
        "User-Agent": "voice-maker",
      },
      body,
    }).catch((e) => {
      // 인터넷이 잠깐 끊기면 기다렸다가 다시 한다
      if (tries >= 6) throw e;
      return null;
    });
    if (!res) {
      await wait(5000 * tries);
      continue;
    }
    if (res.ok) {
      const audio = Buffer.from(await res.arrayBuffer());
      if (audio.length > 1000) return audio;
      throw new Error(`빈 음성: ${text}`);
    }
    if (res.status !== 429 || tries >= 60) throw new Error(`음성을 만들지 못했어요 (${res.status}): ${text}`);
    await wait(4000);
  }
}

mkdirSync(DIR, { recursive: true });
mkdirSync("lib/korean", { recursive: true });
const made = [];
let fresh = 0;
const words = KOREAN_WORDS.flatMap((w) => [w.word, plainSentence(w)]);
const base = BASE_LESSONS.flatMap((l) => [...l.items.map(clueText), ...l.reads.map((r) => r.word)]);
const writing = WRITING_PROMPTS.flatMap((p) => [p.ask, p.example]);
const vowels = [..."ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"].map(jamoName);
const play = [...PLAY_ITEMS.map((p) => p.voice), ...vowels];
const readings = READINGS.flatMap((r) => [...r.sentences, ...r.questions.map((q) => q.ask)]);
const words34 = WORDS_34.flatMap((w) => [w.word, plain34(w.guess), plain34(w.use)]);
for (const text of new Set([...words, ...readings, ...base, ...writing, ...play, ...words34])) {
  const body = ssml(text);
  const file = `${createHash("sha1").update(body).digest("hex").slice(0, 10)}.mp3`;
  made.push([text, file]);
  if (existsSync(join(DIR, file))) continue;
  writeFileSync(join(DIR, file), await make(body, text));
  fresh++;
  await wait(GAP_MS);
}
writeFileSync(
  LIST,
  `/** scripts/make-korean-voice.mjs가 만든 파일. 직접 고치지 않는다. 글 → public/korean/voice의 음성 파일 */\nexport const KOREAN_VOICE: Record<string, string> = {\n${made.map(([t, f]) => `  ${JSON.stringify(t)}: ${JSON.stringify(f)},`).join("\n")}\n};\n`,
);
const used = new Set(made.map(([, f]) => f));
for (const f of readdirSync(DIR)) if (f.endsWith(".mp3") && !used.has(f)) rmSync(join(DIR, f));
console.log(`모두 ${made.length}개, 새로 만든 것 ${fresh}개`);
