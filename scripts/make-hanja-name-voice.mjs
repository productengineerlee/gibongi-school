/**
 * 자룡이가 아이 이름을 부르는 말을 선희 음성 파일로 만든다.
 *   node scripts/make-hanja-name-voice.mjs 이름
 *
 * 이름이 음성 서비스(Azure)로 가므로, 부모가 그래도 된다고 한 아이만 만든다.
 * 파일 이름과 목록에는 이름 대신 번호(lineId)만 남는다. 이름을 이 파일이나 커밋 메시지에 적지 않는다.
 */
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CALL_LINES, josa, lineId } from "../lib/hanja/lines.ts";
import { checkKey, make } from "./hanja-voice-kit.mjs";

const DIR = "public/hanja/voice-name";
const name = process.argv[2]?.trim();
if (!name) {
  console.error("이름을 적어 주세요: node scripts/make-hanja-name-voice.mjs 이름");
  process.exit(1);
}
checkKey();
mkdirSync(DIR, { recursive: true });
for (const line of CALL_LINES) {
  const text = line(name + josa(name, "아", "야"));
  const path = join(DIR, `${lineId(text)}.mp3`);
  if (existsSync(path)) continue;
  writeFileSync(path, await make(text));
  await new Promise((r) => setTimeout(r, 3500));
}
const ids = readdirSync(DIR).filter((f) => f.endsWith(".mp3")).map((f) => f.slice(0, -4)).sort();
writeFileSync(
  "lib/hanja/nameVoices.ts",
  `/** scripts/make-hanja-name-voice.mjs가 만든 파일. 직접 고치지 않는다. public/hanja/voice-name에 음성이 있는 말의 번호 */
export const NAME_VOICES = new Set<string>(${JSON.stringify(ids)});
`,
);
console.log(`이름 음성 ${ids.length}개`);
