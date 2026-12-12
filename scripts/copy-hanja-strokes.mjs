// lib/hanja/data.ts 에 있는 한자의 획순 데이터만 public/hanja/strokes 로 복사한다.
// 데이터 출처: hanzi-writer-data (Make Me a Hanzi, Arphic Public License)
import { copyFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(join(root, "lib/hanja/data.ts"), "utf8");
const chars = [...src.matchAll(/char:\s*"(.)"/gu)].map((m) => m[1]);
const dataDir = join(root, "node_modules/hanzi-writer-data");
const outDir = join(root, "public/hanja/strokes");
mkdirSync(outDir, { recursive: true });

let missing = 0;
for (const c of chars) {
  const from = join(dataDir, `${c}.json`);
  if (!existsSync(from)) {
    console.error(`획순 데이터 없음: ${c}`);
    missing++;
    continue;
  }
  copyFileSync(from, join(outDir, `${c}.json`));
}
copyFileSync(join(dataDir, "ARPHICPL.TXT"), join(outDir, "ARPHICPL.TXT"));
console.log(`복사 완료: ${chars.length - missing}/${chars.length}자`);
process.exit(missing ? 1 : 0);
