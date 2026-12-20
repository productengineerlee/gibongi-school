import { blankWord, idiomLabel, plainText, type Sokdam } from "@/content/sokdam";
import { SOKDAM_HANJA, findHanja } from "@/content/sokdam/hanja";

/** 기본: 빈칸·뜻·상황 / 심화: 사자성어·영어·한자 */
export type QuizKind = "blank" | "meaning" | "situation" | "idiom" | "english" | "hanja";
export type QuizMode = "basic" | "deep" | "match";

export type QuizQuestion = {
  kind: QuizKind;
  item: Sokdam;
  /** 묻는 말 */
  ask: string;
  /** 문제 본문 (속담·상황·영어 문장 등). blank 는 화면에서 빈칸으로 그린다. */
  body: string;
  /** 크게 보여 줄 글자 (한자·사자성어) */
  big?: string;
  choices: string[];
  answer: string;
};

const BASIC: QuizKind[] = ["blank", "meaning", "situation"];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 정답 하나 + 다른 것 중 3개 */
function withOthers(answer: string, others: string[]): string[] {
  const pick = shuffle([...new Set(others.filter((o) => o !== answer))]).slice(0, 3);
  return shuffle([answer, ...pick]);
}

function hanjaLabel(char: string) {
  const h = findHanja(char);
  return h ? `${h.hun} ${h.eum}` : char;
}

function deepKinds(item: Sokdam): QuizKind[] {
  const k: QuizKind[] = [];
  if (item.idiom) k.push("idiom");
  if (item.english) k.push("english");
  if (item.hanja && findHanja(item.hanja)) k.push("hanja");
  return k;
}

function build(kind: QuizKind, item: Sokdam, pool: Sokdam[]): QuizQuestion {
  // 뜻이 비슷한 속담은 오답 보기에서 뺀다 (정답이 둘처럼 보이지 않게)
  const others = pool.filter((p) => p.id !== item.id && !(item.similar && p.similar === item.similar));
  const proverb = plainText(item);
  const otherProverbs = others.map(plainText);
  switch (kind) {
    case "blank": {
      const answer = blankWord(item);
      return { kind, item, ask: "빈칸에 들어갈 말은 무엇일까요?", body: item.text, choices: shuffle([answer, ...item.wrong]), answer };
    }
    case "meaning":
      return { kind, item, ask: "이 속담의 뜻은 무엇일까요?", body: proverb, choices: withOthers(item.meaning, others.map((o) => o.meaning)), answer: item.meaning };
    case "situation":
      return { kind, item, ask: "이럴 때 어울리는 속담은 무엇일까요?", body: item.example, choices: withOthers(proverb, otherProverbs), answer: proverb };
    case "idiom":
      return {
        kind,
        item,
        ask: `이 ${idiomLabel(item.idiom!.hanja)}와 뜻이 비슷한 속담은 무엇일까요?`,
        big: item.idiom!.hanja,
        body: `${item.idiom!.reading} — ${item.idiom!.meaning}`,
        choices: withOthers(proverb, otherProverbs),
        answer: proverb,
      };
    case "english":
      return { kind, item, ask: "이 영어 속담과 뜻이 비슷한 우리 속담은 무엇일까요?", body: item.english!.text, choices: withOthers(proverb, otherProverbs), answer: proverb };
    case "hanja": {
      const answer = hanjaLabel(item.hanja!);
      return {
        kind,
        item,
        ask: "이 한자의 뜻과 소리는 무엇일까요?",
        big: item.hanja,
        body: `속담: ${proverb}`,
        choices: withOthers(answer, SOKDAM_HANJA.map((h) => `${h.hun} ${h.eum}`)),
        answer,
      };
    }
  }
}

/**
 * 문제 만들기. 기본은 속담마다 빈칸·뜻·상황을 골고루 섞고,
 * 심화는 사자성어·영어·한자 문제를 내고 모자라면 기본 문제로 채운다.
 */
export function makeQuiz(pool: Sokdam[], count: number, mode: QuizMode): QuizQuestion[] {
  const items = shuffle(pool);
  if (mode === "basic") {
    const kinds = shuffle(BASIC);
    return items.slice(0, count).map((item, i) => build(kinds[i % kinds.length], item, pool));
  }
  const deep = shuffle(items.flatMap((item) => deepKinds(item).map((kind) => ({ item, kind }))));
  const picked: { item: Sokdam; kind: QuizKind }[] = [];
  const used = new Set<string>();
  // 같은 속담이 두 번 나오지 않게 먼저 한 번씩
  for (const d of deep) {
    if (picked.length >= count) break;
    if (used.has(d.item.id)) continue;
    used.add(d.item.id);
    picked.push(d);
  }
  for (const item of items) {
    if (picked.length >= count) break;
    if (used.has(item.id)) continue;
    used.add(item.id);
    picked.push({ item, kind: "blank" });
  }
  return shuffle(picked).map((p) => build(p.kind, p.item, pool));
}

/** 짝 잇기 한 판에 넣는 최대 쌍 수 (휴대폰 화면에 들어가게) */
export const MATCH_ROUND = 5;

/** 짝 잇기: count 쌍을 5쌍씩 나눈다. 한 판 안에 뒷부분이 같은 속담은 넣지 않는다. */
export function makeMatchRounds(pool: Sokdam[], count: number): Sokdam[][] {
  const picked: Sokdam[] = [];
  const seen = new Set<string>();
  for (const item of shuffle(pool)) {
    if (picked.length >= count) break;
    if (seen.has(item.halves[1]) || seen.has(item.halves[0])) continue;
    seen.add(item.halves[0]);
    seen.add(item.halves[1]);
    picked.push(item);
  }
  const rounds: Sokdam[][] = [];
  for (let i = 0; i < picked.length; i += MATCH_ROUND) rounds.push(picked.slice(i, i + MATCH_ROUND));
  return rounds;
}
