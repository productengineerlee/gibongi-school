/**
 * 속담 그림(scripts/sokdam-scenes.txt)을 그림책풍 그림으로 만든다.
 *   node scripts/make-sokdam-art.mjs              → 없는 그림만 만든다
 *   node scripts/make-sokdam-art.mjs 이름 이름 …   → 그 그림만 다시 만든다
 *
 * 원본은 plan/sokdam-art/*.png(커밋하지 않음), 사이트용은 public/sokdam/art/*.webp.
 * .env.local의 OPENAI_API_KEY를 쓴다. 한 장에 약 0.05달러. 견본 그림을 함께 보내 그림체를 맞춘다.
 * 장면 설명만 보낸다. 아이 이름은 절대 넣지 않는다.
 * 그림 파일을 바꾸면 components/sokdam/SokdamArt.tsx의 VERSION도 올린다.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const MODEL = "gpt-image-2.6-sunburst";
const RAW = "plan/sokdam-art";
const OUT = "public/sokdam/art";
const REF = "scripts/sokdam-style.webp";
const AT_ONCE = 4;

const STYLE = `초등학교 1~2학년이 보는 한국 그림책의 삽화 한 장.
그림체: 따뜻한 수채화와 색연필 느낌, 부드러운 윤곽선, 밝고 포근한 색, 단순한 배경.
함께 보낸 그림은 그림체와 인물 견본이다. 그림체와 색감만 똑같이 맞추고 견본의 장면은 따라 그리지 않는다.
작은 휴대폰 화면에서도 한눈에 알아보도록 중심 장면을 크게 그리고, 얼굴과 중요한 물건이 가장자리에서 잘리지 않게 한다.
사람은 손가락이 다섯 개씩이다. 집 안, 마루, 이불 위에서는 신발을 벗고 있다. 옛날 장면은 한국의 옛 마을과 한복으로 그린다.
글자, 숫자, 말풍선, 화살표, 테두리는 넣지 않는다.`;
const HERO = "주인공 아이: 견본 왼쪽 아이. 여덟 살쯤 된 한국 아이, 짧은 갈색 머리, 노란 티셔츠와 파란 바지(추운 날이나 비 오는 날에는 그 위에 알맞은 겉옷).";
const PAL = "친구: 견본 오른쪽 아이. 검은 단발머리, 흰 블라우스에 초록 원피스.";

const scenes = new Map(
  readFileSync("scripts/sokdam-scenes.txt", "utf8").split(/\r?\n/).filter((l) => l && !l.startsWith("#")).map((l) => l.split(" | ")),
);
const prompt = (scene) =>
  [STYLE, scene.includes("[아이]") && HERO, scene.includes("[친구]") && PAL, `장면: ${scene.replaceAll("[아이]", "주인공 아이").replaceAll("[친구]", "친구")}`].filter(Boolean).join("\n");

const names = process.argv.slice(2);
const unknown = names.filter((n) => !scenes.has(n));
if (unknown.length) {
  console.error(`장면 설명이 없는 이름: ${unknown.join(", ")}`);
  process.exit(1);
}
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const key = process.env.OPENAI_API_KEY?.trim();
if (!key) {
  console.error(".env.local에 OPENAI_API_KEY를 넣어 주세요.");
  process.exit(1);
}
mkdirSync(RAW, { recursive: true });
mkdirSync(OUT, { recursive: true });
const ref = await sharp(REF).png().toBuffer();

let stop = false;
let cost = 0;
async function draw(name) {
  for (let tries = 1; ; tries++) {
    const form = new FormData();
    form.set("model", MODEL);
    form.set("prompt", prompt(scenes.get(name)));
    form.set("size", "1536x1024");
    form.set("quality", "medium");
    form.set("image", new Blob([ref], { type: "image/png" }), "style.png");
    let res;
    let body;
    try {
      res = await fetch("https://api.openai.com/v1/images/edits", { method: "POST", headers: { Authorization: `Bearer ${key}` }, body: form, signal: AbortSignal.timeout(280_000) });
      body = await res.json();
    } catch (e) {
      // 인터넷이 잠깐 끊겨도 몇 분은 기다린다.
      if (tries < 8) {
        await new Promise((r) => setTimeout(r, tries * 10_000));
        continue;
      }
      throw e;
    }
    if (res.ok) {
      const u = body.usage;
      cost += ((u?.input_tokens_details?.image_tokens ?? 0) * 8 + (u?.input_tokens_details?.text_tokens ?? 0) * 5 + (u?.output_tokens ?? 0) * 30) / 1e6;
      return Buffer.from(body.data[0].b64_json, "base64");
    }
    const code = body.error?.code;
    if (/credit|quota|billing/.test(code ?? "") || res.status === 401) stop = true;
    if (!stop && tries < 5 && (res.status === 429 || res.status >= 500)) {
      await new Promise((r) => setTimeout(r, tries * 15_000));
      continue;
    }
    throw new Error(`${res.status} ${code} ${body.error?.message?.slice(0, 200)}`);
  }
}

const todo = names.length ? names : [...scenes.keys()].filter((n) => !existsSync(join(OUT, `${n}.webp`)));
const failed = [];
let done = 0;
const queue = [...todo];
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    while (queue.length && !stop) {
      const name = queue.shift();
      try {
        const png = await draw(name);
        writeFileSync(join(RAW, `${name}.png`), png);
        await sharp(png).resize(960).webp({ quality: 78 }).toFile(join(OUT, `${name}.webp`));
        console.log(`${++done}/${todo.length} ${name}`);
      } catch (e) {
        failed.push(name);
        console.log(`실패 ${name}: ${e.message}`);
      }
    }
  }),
);
console.log(`만든 그림 ${done}장, 약 $${cost.toFixed(2)}${failed.length ? `, 실패: ${failed.join(" ")}` : ""}${stop ? " (크레딧이나 키 문제로 멈춤)" : ""}`);
process.exitCode = failed.length ? 1 : 0;
