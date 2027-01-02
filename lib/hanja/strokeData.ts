import { HANJA } from "./data";

/** 사이트에 넣어 둔 기본 글자 밖의 획순은 jsDelivr(npm 공개 CDN)에서 받는다. */
const CDN = "https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1";
/** 공개 데이터에 없어 다른 글자의 조각을 이어 만든 것. 사이트에 둔다. 敎 爻·子·攵, 淸 氵·靑, 飮 飲·食, 窓 穴·厶·心 */
const MADE = ["敎", "淸", "飮", "窓"];
const LOCAL = new Set([...HANJA.map((h) => h.char), ...MADE]);

type CharData = { strokes: string[]; medians: number[][][] };

const cache = new Map<string, Promise<CharData>>();

export function strokeDataUrl(char: string) {
  const c = encodeURIComponent(char);
  return LOCAL.has(char) ? `/hanja/strokes/${c}.json` : `${CDN}/${c}.json`;
}

/** 한 글자의 획순 데이터를 받는다. 실패하면 다음에 다시 시도할 수 있게 캐시에서 뺀다. */
export function loadChar(char: string): Promise<CharData> {
  const hit = cache.get(char);
  if (hit) return hit;
  const p = fetch(strokeDataUrl(char)).then((res) => {
    if (!res.ok) throw new Error(`획순 데이터를 불러오지 못했어요: ${char}`);
    return res.json() as Promise<CharData>;
  });
  p.catch(() => cache.delete(char));
  cache.set(char, p);
  return p;
}

/** 획 수. 데이터가 없는 글자면 null. */
export async function strokeCount(char: string): Promise<number | null> {
  try {
    return (await loadChar(char)).strokes.length;
  } catch {
    return null;
  }
}
