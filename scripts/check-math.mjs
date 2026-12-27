/**
 * 초등수학 문제 검사: node scripts/check-math.mjs [3-1 …]
 * 모든 문제 틀을 여러 번 돌려 정답·보기·글 모양을 보고, 풀이에 쓴 계산식이 맞는지 다시 계산한다.
 */
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, { alias: { "@": process.cwd() } });
const { MATH_UNITS } = await jiti.import("../content/math/curriculum.ts");
const { seededRand } = await jiti.import("../lib/math/kit.ts");
const { isRight, parseNum } = await jiti.import("../lib/math/check.ts");
const { questionSpeech, toSpeech } = await jiti.import("../lib/math/say.ts");
const { allChallengeTemplates, makeChallengeItem } = await jiti.import("../lib/tutor/challenge-items.ts");
const { CARD_WORDS, WORDS } = await jiti.import("../content/math/words.ts");
const { CATALOG_8 } = await jiti.import("../lib/hanja/catalog.ts");
const only = process.argv.slice(2);
const RUNS = 300;
const bad = new Map();
const note = (id, what, q) => {
  const k = `${id} ${what}`;
  if (!bad.has(k)) bad.set(k, { n: 0, q });
  bad.get(k).n++;
};

// ── 수 뒤의 조사 ── ("7야", "3로"처럼 읽는 소리와 안 맞는 것. "2이므로"처럼 줄이지 않은 말은 맞는 표기라 보지 않는다)
const JOSA = [["이라", "라"], ["이야", "야"], ["은", "는"], ["이", "가"], ["을", "를"], ["과", "와"], ["으로", "로"], ["이에요", "예요"]];
const JOSA_SHORT = ["고", "니까"];
const JOSA_RE = /(?<![\d.,/])(\d[\d,]*)(이라|라|이야|야|이에요|예요|으로|로|은|는|이|가|을|를|과|와|고|니까)(?=$|[\s.,!?"')]|서|는|도)/g;
function badJosa(s) {
  for (const [all, num, tail] of s.matchAll(JOSA_RE)) {
    const batchim = /[013678]$/.test(num) && !(/로$/.test(tail) && /[178]$/.test(num));
    if (JOSA_SHORT.includes(tail) ? batchim : JOSA.find((x) => x.includes(tail))[batchim ? 0 : 1] !== tail) return all;
  }
  return null;
}

// ── 식 계산 (분수, 소수, 괄호) ──
const g = (a, b) => (b ? g(b, a % b) : a);
const mk = (n, d) => {
  const k = g(n < 0n ? -n : n, d) || 1n;
  return d < 0n ? [-n / -k, -d / -k] : [n / k, d / k];
};
function tokens(s) {
  const out = [];
  const re = /\s*(\{(?:(\d+) )?(\d+)\/(\d+)\}|\d[\d,]*(?:\.\d+)?|[-+×÷()])/y;
  let m;
  while (re.lastIndex < s.length && (m = re.exec(s))) {
    if (m[4]) out.push([BigInt(m[2] ?? 0) * BigInt(m[4]) + BigInt(m[3]), BigInt(m[4])]);
    else if (/\d/.test(m[1])) {
      const [a, b = ""] = m[1].replace(/,/g, "").split(".");
      out.push([BigInt(a + b), 10n ** BigInt(b.length)]);
    } else out.push(m[1]);
    if (!s.slice(re.lastIndex).trim()) return out;
  }
  return null;
}
function evaluate(s) {
  const t = tokens(s.trim());
  if (!t?.length) return null;
  let i = 0;
  const atom = () => {
    if (t[i] === "(") {
      i++;
      const v = sum();
      if (t[i++] !== ")") throw 0;
      return v;
    }
    if (!Array.isArray(t[i])) throw 0;
    return t[i++];
  };
  const prod = () => {
    let v = atom();
    while (t[i] === "×" || t[i] === "÷") {
      const op = t[i++];
      const w = atom();
      v = op === "×" ? mk(v[0] * w[0], v[1] * w[1]) : mk(v[0] * w[1], v[1] * w[0]);
    }
    return v;
  };
  const sum = () => {
    let v = prod();
    while (t[i] === "+" || t[i] === "-") {
      const op = t[i++];
      const w = prod();
      v = mk(v[0] * w[1] + (op === "+" ? 1n : -1n) * w[0] * v[1], v[1] * w[1]);
    }
    return v;
  };
  try {
    const v = sum();
    return i === t.length ? v : null;
  } catch {
    return null;
  }
}
/** 글 속의 "식 = 식 = …"을 찾아 양쪽이 같은지 본다. 비교식(<, >)도 본다 */
const PIECE = "[\\d(){}/.,+×÷ -]+";
let equations = 0;
function checkMath(raw) {
  const text = raw.replace(/−/g, "-"); // 1~2학년 문제는 − 기호를 쓴다
  const errors = [];
  for (const m of text.matchAll(new RegExp(`${PIECE}(?:[=<>]${PIECE})+`, "g"))) {
    if (text[m.index + m[0].length] === "…") continue; // 17 ÷ 5 = 3 … 2
    if (/:\s*$/.test(text.slice(0, m.index)) || /^\s*:/.test(text.slice(m.index + m[0].length))) continue; // 비례식 2 : 3 = 4 : 6
    const parts = m[0].split(/([=<>])/);
    for (let i = 0; i + 2 < parts.length; i += 2) {
      // 문장 부호와 앞 문장의 숫자는 떼어 낸다
      const L = parts[i].split(/, |\. /).at(-1);
      const R = parts[i + 2].split(/, |\. |[.,]\s*$/)[0];
      const [a, b] = [evaluate(L), evaluate(R)];
      if (!a || !b) continue;
      equations++;
      const d = a[0] * b[1] - b[0] * a[1];
      const ok = parts[i + 1] === "=" ? d === 0n : parts[i + 1] === "<" ? d < 0n : d > 0n;
      if (!ok) errors.push(`${L.trim()} ${parts[i + 1]} ${R.trim()}`);
    }
  }
  return errors;
}
/** Rich가 분수로 그리지 못하는 { } */
const badFrac = (t) => /[{}]/.test(t.replace(/\{(?:[^\s{}/]+ (?![×÷+-]))?[^/{}]+\/[^/{}]+\}/g, ""));
const TEXT_BAD = /undefined|NaN|null|Infinity|\[object|\d\.\d{6,}|(^|[^\d})] ?)-\d/;

let gens = 0;
let made = 0;
const missing = [];
for (const u of MATH_UNITS) {
  const term = u.id.slice(0, 3);
  if (only.length && !only.includes(term)) continue;
  const low = u.grade < 3;
  const content = low ? (await jiti.import("../content/math/low.ts")).lowUnit(u.id) : (await jiti.import(`../content/math/g${term}.ts`)).default;
  for (const l of u.lessons) {
    const c = content[l.id];
    if (!c) {
      missing.push(l.id);
      continue;
    }
    // 낱말 풀이: 제목이 맞는 카드가 있고, 낱말이 그 카드에 나오는지
    for (const [title, words] of Object.entries(CARD_WORDS[l.id] ?? {})) {
      const x = c.cards.find((y) => y.title === title);
      if (!x) note(l.id, "낱말 풀이의 카드 제목이 없음", title);
      if (words.length > 2) note(l.id, "낱말 풀이가 두 개를 넘음", words);
      for (const w of words) if (!WORDS[w] || !x || !`${x.title} ${x.body}`.includes(w)) note(l.id, "낱말 풀이가 카드와 안 맞음", w);
    }
    c.cards.forEach((x, i) => {
      for (const e of checkMath(x.body)) note(`${l.id} card${i}`, `식이 틀림`, e);
      if (badJosa(x.body)) note(`${l.id} card${i}`, "수 뒤의 조사가 틀림", `[${badJosa(x.body)}] ${x.body}`);
      if (badFrac(x.body)) note(`${l.id} card${i}`, "분수 글이 이상함", x.body);
      if (TEXT_BAD.test(x.body)) note(`${l.id} card${i}`, "글이 이상함", x.body);
    });
    if (c.tool) {
      const s = c.tool.sliders;
      const r = seededRand(7);
      for (let k = 0; k < 400; k++) {
        const v = s.map((x) => x.min + Math.floor(r() * ((x.max - x.min) / (x.step ?? 1) + 1)) * (x.step ?? 1));
        const o = c.tool.view(v);
        for (const e of checkMath(o.text)) note(`${l.id} tool`, "식이 틀림", `${v}: ${e}`);
        if (TEXT_BAD.test(o.text) || /null/.test(JSON.stringify(o.fig))) note(`${l.id} tool`, "글이나 그림이 이상함", `${v}: ${o.text}`);
      }
    }
    c.gens.forEach((gen, gi) => {
      gens++;
      const id = `${l.id} #${gi + 1}`;
      const kinds = new Set();
      for (let seed = 1; seed <= RUNS; seed++) {
        let q;
        try {
          q = gen(seededRand(seed * 7919));
        } catch (e) {
          note(id, `오류 ${e.message}`, seed);
          continue;
        }
        made++;
        kinds.add(q.q + JSON.stringify(q.fig ?? "") + [...(q.choices ?? [])].sort());
        const all = [q.q, q.hint, q.solve, ...(q.choices ?? []), q.answer].join("\n");
        if (TEXT_BAD.test(low ? q.answer : all)) note(id, "글이 이상함", all);
        if (/"[^"]*(undefined|NaN)|null/.test(JSON.stringify(q.fig ?? ""))) note(id, "그림이 이상함", JSON.stringify(q.fig).slice(0, 200));
        if (badFrac(all)) note(id, "분수 글이 이상함", all);
        if (badJosa(all)) note(id, "수 뒤의 조사가 틀림", `[${badJosa(all)}] ${all}`);
        // 1~2학년은 자룡이가 읽어 준다: 숫자나 기호가 남으면 기기 음성이 엉뚱하게 읽는다
        if (low) for (const x of [questionSpeech(q), toSpeech(q.hint), toSpeech(q.solve)]) if (/[^가-힣 .,!?]/.test(x)) note(id, "소리로 읽을 수 없는 글자가 있음", x);
        if (q.choices) {
          if (!q.choices.includes(q.answer)) note(id, "보기에 정답이 없음", all);
          if (new Set(q.choices).size !== q.choices.length || q.choices.length < 2) note(id, "보기가 겹치거나 모자람", all);
          // 값이 같은 보기 (정답이 둘)
          const vals = q.choices.map((x) => evaluate(x)?.join("/")).filter(Boolean);
          if (!low && vals.length === q.choices.length && new Set(vals).size !== vals.length) note(id, "값이 같은 보기", all);
        } else if (!low) {
          const a = q.answer.split("|");
          if (a.some((x) => !parseNum(x))) note(id, "답을 써넣을 수 없음", all);
          if (a.length > 1 && q.fields?.length !== a.length) note(id, "답 칸 이름이 없음", all);
          if (!isRight(q, q.answer)) note(id, "정답을 넣어도 틀림", all);
          if (a.length === 1) {
            const shown = q.answer.includes("/") ? `{${q.answer}}` : q.answer;
            if (!q.solve.replace(/,(?=\d{3})/g, "").includes(shown)) note(id, "풀이에 답이 없음", all);
          }
        }
        if (!low) for (const e of checkMath(`${q.solve}`)) note(id, "식이 틀림", `${e}\n${all}`);
      }
      if (kinds.size < 3 && !low) note(id, `문제 가짓수가 ${kinds.size}개뿐`, "");
    });
  }
}
// AI 튜터 도전 문제는 조사만 본다
for (const t of allChallengeTemplates())
  for (let seed = 1; seed <= RUNS; seed++) {
    const q = makeChallengeItem(t, seed * 7919);
    const all = [q.say, q.reveal, ...q.hints, ...(q.choices ?? [])].join("\n");
    if (badJosa(all)) note(t, "수 뒤의 조사가 틀림", `[${badJosa(all)}] ${all}`);
  }
// 낱말 뜻 모음: 카드 하나에만 쓰이고, 한자 음을 이으면 낱말이 되고, 8급 한자는 한자 메뉴와 훈·음이 같은지
const placed = Object.values(CARD_WORDS).flatMap((c) => Object.values(c).flat());
for (const id of Object.keys(CARD_WORDS)) if (!MATH_UNITS.some((u) => u.lessons.some((l) => l.id === id))) note(id, "낱말 풀이의 차시가 없음", id);
/** 한자 뒤에 우리말이 붙은 낱말. 한자 부분(앞)만 소리를 맞춰 본다. */
const MIXED = ["반지름", "반올림", "각기둥", "각뿔"];
for (const [name, w] of Object.entries(WORDS)) {
  const n = placed.filter((x) => x === name).length;
  if (n !== 1) note(`낱말 ${name}`, `${n}번 쓰임 (한 번이어야 함)`, name);
  if (w.kind !== "한자") continue;
  const sound = w.parts.map(([, g]) => g.split(" ").at(-1)).join("");
  const ok = MIXED.includes(name) ? name.startsWith(sound) : [sound, sound.replace("륙", "육").replace("률", "율")].includes(name);
  if (!ok) note(`낱말 ${name}`, "한자 음과 낱말이 다름", sound);
  for (const [char, gloss] of w.parts) {
    const h = CATALOG_8.find((x) => x.char === char);
    if (h && `${h.hun} ${h.eum}` !== gloss) note(`낱말 ${name}`, "한자 메뉴와 훈·음이 다름", `${gloss} / ${h.hun} ${h.eum}`);
  }
}
for (const [k, v] of [...bad].slice(0, 60)) console.log(`✗ ${k} (${v.n}번)\n   ${String(v.q).replace(/\n/g, "\n   ")}`);
console.log(`문제 틀 ${gens}개, 문제 ${made}개, 다시 계산한 식 ${equations}개, 이상 ${bad.size}건${missing.length ? `, 내용 없는 차시 ${missing.length}개` : ""}`);
process.exitCode = bad.size ? 1 : 0;
