/** 초등한자 음성 파일을 만드는 공통 도구 (선희 목소리) */
import { existsSync } from "node:fs";

export const VOICE = "ko-KR-SunHi:DragonHDLatestNeural";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const key = process.env.AZURE_SPEECH_KEY?.trim();
const endpoint = process.env.AZURE_SPEECH_ENDPOINT?.trim().replace(/\/+$/, "");

export function checkKey() {
  if (key && /^https:\/\/[a-z0-9-]+\.cognitiveservices\.azure\.com$/i.test(endpoint ?? "")) return;
  console.error(".env.local에 AZURE_SPEECH_KEY와 AZURE_SPEECH_ENDPOINT를 넣어 주세요.");
  process.exit(1);
}

const FRAME = 144; // 24kHz 48kbps mp3 한 조각(24ms)
/** 말이 끝난 뒤의 빈 시간을 0.15초만 남기고 잘라 낸다. 조각마다 적힌 소리 크기(global_gain)를 본다. */
export function trimTail(audio) {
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

export async function make(text) {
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
      const audio = Buffer.from(await res.arrayBuffer().catch(() => new ArrayBuffer(0))); // 받다가 끊기면 다시 한다
      if (audio.length > 1000) return trimTail(audio);
    } else if (res && res.status !== 429 && res.status < 500) throw new Error(`음성을 만들지 못했어요 (${res.status}): ${text}`);
    if (tries >= 40) throw new Error(`여러 번 해도 음성을 만들지 못했어요: ${text}`);
    await new Promise((r) => setTimeout(r, Math.min(15000, 3000 * tries)));
  }
}
