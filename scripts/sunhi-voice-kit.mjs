/**
 * 선희 목소리 파일을 만드는 공통 도구 (속담, O,X 퀴즈).
 *   --list     → 읽을 말의 수와, 잘못 읽기 쉬운 글자가 든 말을 보여 준다
 *   (없음)      → 없는 것만 만들고, 안 쓰는 파일은 지운다
 *   --first N  → 없는 것 가운데 N개만 만든다
 *   --again 말 → 그 글이 든 말만 다시 만든다 (읽는 법을 고친 뒤)
 *
 * .env.local의 AZURE_SPEECH_KEY, AZURE_SPEECH_ENDPOINT를 쓴다. 무료 요금제라 1분에 20개까지만 만든다.
 */
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

// 앱 코드처럼 "@/…"와 확장자 없는 경로로 부른다
registerHooks({
  resolve(name, context, next) {
    const full = name.startsWith("@/") ? pathToFileURL(join(process.cwd(), name.slice(2))).href : name.startsWith("./") && context.parentURL ? new URL(name, context.parentURL).href : null;
    if (!full?.startsWith("file:")) return next(name, context);
    const path = [`${full}.ts`, `${full}/index.ts`].find((p) => existsSync(new URL(p)));
    return next(path ?? name, context);
  },
});
const { voiceFile } = await import("@/lib/voice/file");

const VOICE = "ko-KR-SunHiNeural";
const GAP_MS = 3100;

/** lines: 읽는 말(겹치지 않게), spoken: 글자와 다르게 읽을 곳을 고치는 함수 */
export async function makeVoices(dir, lines, spoken) {
  const files = new Set(lines.map(voiceFile));
  if (files.size !== lines.length) throw new Error("파일 이름이 겹쳐요. voiceFile을 고쳐 주세요.");

  const args = process.argv.slice(2);
  if (args[0] === "--list") {
    console.log(`모두 ${lines.length}개, ${lines.join("").length}자`);
    for (const l of lines) if (/[^가-힣\s.,!?]/.test(spoken(l))) console.log(spoken(l));
    process.exit(0);
  }

  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const key = process.env.AZURE_SPEECH_KEY?.trim();
  const endpoint = process.env.AZURE_SPEECH_ENDPOINT?.trim().replace(/\/+$/, "");
  if (!key || !/^https:\/\/[a-z0-9-]+\.cognitiveservices\.azure\.com$/i.test(endpoint ?? "")) {
    console.error(".env.local에 AZURE_SPEECH_KEY와 AZURE_SPEECH_ENDPOINT를 넣어 주세요.");
    process.exit(1);
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  async function make(line) {
    // 앞부분(쉼표로 끝남)은 뒷부분과 바로 이어지게 끝의 쉼을 짧게 둔다
    const tail = line.endsWith(",") ? "40ms" : "200ms";
    const body = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="ko-KR"><voice name="${VOICE}"><mstts:silence type="Leading-exact" value="40ms"/><mstts:silence type="Tailing-exact" value="${tail}"/><prosody rate="-5%">${esc(spoken(line))}</prosody></voice></speak>`;
    for (let tries = 1; ; tries++) {
      const res = await fetch(`${endpoint}/tts/cognitiveservices/v1`, {
        method: "POST",
        headers: { "Ocp-Apim-Subscription-Key": key, "Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3", "User-Agent": "voice-maker" },
        body,
        signal: AbortSignal.timeout(30_000),
      }).catch((e) => {
        if (tries >= 8) throw e;
        return null;
      });
      if (res?.ok) {
        const audio = Buffer.from(await res.arrayBuffer());
        if (audio.length > 1000) return audio;
        throw new Error(`빈 음성: ${line}`);
      }
      if (res && res.status !== 429 && res.status < 500) throw new Error(`음성을 만들지 못했어요 (${res.status}): ${line}`);
      // 다른 음성 작업과 한도를 나눠 쓸 수 있어서 429는 오래 기다린다
      if (tries >= (res?.status === 429 ? 200 : 8)) throw new Error(`여러 번 해도 안 돼요 (${res?.status}): ${line}`);
      // 한도에 걸리면 서버가 알려 준 만큼만 쉰다
      await wait(res?.status === 429 ? (Number(res.headers.get("retry-after")) || 10) * 1000 + 500 : 5000 * tries);
    }
  }

  mkdirSync(dir, { recursive: true });
  const again = args[0] === "--again" ? args[1] : null;
  const limit = args[0] === "--first" ? Number(args[1]) : Infinity;
  const todo = lines.filter((l) => (again ? l.includes(again) : !existsSync(join(dir, voiceFile(l))))).slice(0, limit);
  for (const [i, line] of todo.entries()) {
    writeFileSync(join(dir, voiceFile(line)), await make(line));
    if ((i + 1) % 50 === 0) console.log(`${i + 1}/${todo.length}`);
    await wait(GAP_MS);
  }
  if (!again && limit === Infinity) for (const f of readdirSync(dir)) if (f.endsWith(".mp3") && !files.has(f)) rmSync(join(dir, f));
  console.log(`모두 ${lines.length}개, 이번에 만든 것 ${todo.length}개`);
}
