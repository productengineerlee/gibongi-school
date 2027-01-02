"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { CATALOG_8 } from "@/lib/hanja/catalog";
import { HANJA, MAX_PER_DAY, PER_DAY, type Hanja, type HanjaBasic } from "@/lib/hanja/data";
import { HANJA_7, HANJA_7B } from "@/lib/hanja/grade7";
import { EXTRA, hanjaOf } from "@/lib/hanja/grade8";
import { PLACES, clearPicksCache, type Pick } from "@/lib/hanja/path";
import { normalizeChars } from "@/lib/hanja/sets";
import { strokeCount } from "@/lib/hanja/strokeData";
import { StrokeBoard } from "./StrokeBoard";

type WordDraft = { word: string; hanja: string; meaning: string };
type Slot = { id: number; char: string; hun: string; eum: string; story: string; words: WordDraft[] };

const WORDS_PER_CHAR = 2;
const blankWords = (): WordDraft[] => Array.from({ length: WORDS_PER_CHAR }, () => ({ word: "", hanja: "", meaning: "" }));
let nextId = 1;
const blankSlot = (): Slot => ({ id: nextId++, char: "", hun: "", eum: "", story: "", words: blankWords() });
const blankSlots = () => Array.from({ length: PER_DAY }, blankSlot);

function fromHanja(h: Hanja): Slot {
  const words = [...h.words.map((w) => ({ ...w })), ...blankWords()].slice(0, WORDS_PER_CHAR);
  return { id: nextId++, char: h.char, hun: h.hun, eum: h.eum, story: h.story, words };
}

/** 글자를 넣으면 아는 글자(8급 50자 등)일 때 훈·음·설명·낱말을 채운다. */
const isKnown = (char: string) => !!hanjaOf(char);

function slotForChar(char: string): Slot {
  const full = hanjaOf(char);
  return full ? fromHanja(full) : { ...blankSlot(), char };
}

/** 훈·음으로 찾을 수 있는 한자 (기본 글자 + 8급 50자 + 7급Ⅱ 50자 + 7급 50자 + 추가 글자) */
const POOL: HanjaBasic[] = [...new Map([...HANJA, ...CATALOG_8, ...HANJA_7B, ...HANJA_7, ...EXTRA].map((x) => [x.char, x])).values()];
const HANGUL = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;

/** 훈·음(또는 칸에 쓴 한글)과 맞는 한자 후보 */
function suggest(s: Slot): HanjaBasic[] {
  const typed = HANGUL.test(s.char) ? s.char : "";
  const eum = (s.eum.trim() || typed).trim();
  const hun = s.hun.trim();
  if (!eum && !hun) return [];
  return POOL.filter((x) => (!eum || x.eum === eum) && (!hun || x.hun.includes(hun))).slice(0, 8);
}

/** 저장한 아빠 추천 묶음 (캐시 없이 새로 읽는다) */
async function fetchSaved(): Promise<Pick[]> {
  const { data } = await createClient().from("hanja_picks").select("id, title, chars, after_unit, updated_at").order("updated_at", { ascending: true });
  return (data ?? []).flatMap((r) => {
    const chars = normalizeChars(r.chars);
    return chars ? [{ id: String(r.id), title: String(r.title), chars, after: String(r.after_unit), updatedAt: String(r.updated_at) }] : [];
  });
}

const placeLabel = (id: string) => PLACES.find((p) => p.id === id)?.label ?? "8급 맨 뒤";

const input =
  "min-w-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] outline-none focus:border-[#E2B53A]";

export function HanjaAdmin() {
  /** 고치는 중인 묶음 id. null이면 새 묶음 */
  const [editing, setEditing] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [after, setAfter] = useState("dir");
  const [slots, setSlots] = useState<Slot[]>(blankSlots);
  const [active, setActive] = useState(0);
  const [strokes, setStrokes] = useState<Record<string, number | null>>({});
  const [saved, setSaved] = useState<Pick[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string; view?: boolean } | null>(null);
  const [preview, setPreview] = useState(0);

  const loadSaved = useCallback(() => {
    void fetchSaved().then(setSaved);
  }, []);

  useEffect(() => {
    let alive = true;
    fetchSaved().then((rows) => alive && setSaved(rows));
    return () => {
      alive = false;
    };
  }, []);

  /** 저장한 묶음을 고치러 불러오거나(p), 새 묶음을 시작한다(null). */
  function open(p: Pick | null) {
    setEditing(p?.id ?? null);
    setTitle(p?.title ?? "");
    setAfter(p?.after ?? "dir");
    setSlots(p ? p.chars.slice(0, MAX_PER_DAY).map(fromHanja) : blankSlots());
    setActive(0);
    setNotice(null);
  }

  // 새 글자의 획 수를 확인한다 (획순 데이터가 있는지도 함께).
  const chars = slots.map((s) => s.char).join("");
  useEffect(() => {
    for (const c of new Set(chars)) {
      if (c in strokes || HANGUL.test(c)) continue;
      strokeCount(c).then((n) => setStrokes((prev) => ({ ...prev, [c]: n })));
    }
  }, [chars, strokes]);

  function update(i: number, patch: Partial<Slot>) {
    setSlots((prev) => prev.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  }

  /**
   * 한자 칸에 쓴 값. 한글을 치는 중이면(한자 키로 바꾸기 전) 그대로 두고 훈·음은 건드리지 않는다.
   * 한자가 들어오면 아는 글자의 훈·음을 채운다.
   */
  function setChar(i: number, value: string) {
    const c = Array.from(value.trim()).slice(-1)[0] ?? "";
    setSlots((prev) =>
      prev.map((s, j) => {
        if (j !== i) return s;
        if (!c) return { ...s, char: "" };
        if (HANGUL.test(c)) return { ...s, char: c };
        return isKnown(c) ? { ...slotForChar(c), id: s.id } : { ...s, char: c };
      }),
    );
  }

  function addSlot() {
    if (slots.length >= MAX_PER_DAY) return;
    setSlots((prev) => [...prev, blankSlot()]);
    setActive(slots.length);
  }

  function removeSlot(i: number) {
    if (slots.length <= 1) return;
    setSlots((prev) => prev.filter((_, j) => j !== i));
    setActive((a) => Math.max(0, a >= i ? a - 1 : a));
  }

  /** 8급 칩을 누르면 지금 칸에 넣고, 다음 빈 칸으로 옮긴다 (빈 칸이 없으면 칸을 하나 늘린다). */
  function pick(char: string) {
    setChar(active, char);
    const next = slots.findIndex((s, j) => j !== active && !s.char);
    if (next >= 0) setActive(next);
    else if (slots.length < MAX_PER_DAY) {
      setSlots((prev) => [...prev, blankSlot()]);
      setActive(slots.length);
    }
  }

  /** 빈 칸은 빼고 저장한다. */
  const filled = slots.filter((s) => s.char || s.hun.trim() || s.eum.trim());

  function validate(): string | null {
    if (!title.trim()) return "묶음 이름을 적어 주세요. (예: 위치, 우리 몸)";
    if (filled.length === 0) return "한자를 하나 이상 넣어 주세요.";
    const seen = new Set<string>();
    for (const s of filled) {
      const n = slots.indexOf(s) + 1;
      if (!s.char) return `${n}번 칸에 한자를 넣어 주세요. 훈·음 아래 후보를 누르면 돼요.`;
      if (HANGUL.test(s.char)) return `${n}번 칸의 '${s.char}'는 한글이에요. 한자로 바꿔 주세요.`;
      if (seen.has(s.char)) return `'${s.char}'가 두 번 들어 있어요.`;
      seen.add(s.char);
      if (!s.hun.trim() || !s.eum.trim()) return `${n}번 '${s.char}'의 훈과 음을 적어 주세요.`;
      if (!(s.char in strokes)) return "획순 데이터를 확인하는 중이에요. 잠시 뒤 다시 눌러 주세요.";
      if (!strokes[s.char]) return `'${s.char}'는 획순 데이터가 없어서 쓸 수 없어요.`;
    }
    return null;
  }

  async function save() {
    const problem = validate();
    if (problem) {
      setNotice({ ok: false, text: problem });
      return;
    }
    setBusy(true);
    const payload: Hanja[] = filled.map((s) => ({
      char: s.char,
      hun: s.hun.trim(),
      eum: s.eum.trim(),
      strokes: strokes[s.char] ?? 0,
      story: s.story.trim(),
      words: s.words
        .map((w) => ({ word: w.word.trim(), hanja: w.hanja.trim(), meaning: w.meaning.trim() }))
        .filter((w) => w.word),
    }));
    const row = { title: title.trim(), chars: payload, after_unit: after, updated_at: new Date().toISOString() };
    const table = createClient().from("hanja_picks");
    const { data, error } = editing
      ? await table.update(row).eq("id", editing).select("id").maybeSingle()
      : await table.insert(row).select("id").maybeSingle();
    setBusy(false);
    if (error || !data) {
      setNotice({ ok: false, text: `저장하지 못했어요: ${error?.message ?? "권한을 확인해 주세요."}` });
      return;
    }
    clearPicksCache();
    setEditing(String(data.id));
    setNotice({ ok: true, text: `'${title.trim()}' 묶음을 저장했어요. ${placeLabel(after)}에 나와요.`, view: true });
    loadSaved();
  }

  async function remove() {
    if (!editing || !window.confirm(`'${title}' 묶음을 지울까요? 학습 지도에서 빠져요.`)) return;
    setBusy(true);
    const { error } = await createClient().from("hanja_picks").delete().eq("id", editing);
    setBusy(false);
    if (error) {
      setNotice({ ok: false, text: `지우지 못했어요: ${error.message}` });
      return;
    }
    clearPicksCache();
    open(null);
    setNotice({ ok: true, text: "묶음을 지웠어요." });
    loadSaved();
  }

  const childHref = "/hanja/map";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">⭐ 아빠 추천 한자</h1>
        <p className="text-sm text-[var(--ink-faint)]">
          급수와 상관없이 먼저 가르치고 싶은 한자를 묶음으로 만들어요. 고른 자리에 끼워져 8급 한자와 함께 학습 지도에 나와요. 한 묶음에 1~{MAX_PER_DAY}자.
        </p>
      </div>

      <div className="flex flex-col gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-[var(--ink-soft)]">{editing ? "저장한 묶음 고치기" : "새 묶음"}</span>
          {editing && (
            <button type="button" onClick={() => open(null)} className="text-xs text-[var(--ink-soft)] underline">
              + 새 묶음 만들기
            </button>
          )}
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs text-[var(--ink-soft)]">
            묶음 이름
            <input value={title} maxLength={30} onChange={(e) => setTitle(e.target.value)} placeholder="예: 위치, 우리 몸" className={input} />
          </label>
          <label className="flex flex-col gap-1 text-xs text-[var(--ink-soft)]">
            학습 지도에서 나올 자리
            <select value={after} onChange={(e) => setAfter(e.target.value)} className={input}>
              {PLACES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {slots.map((s, i) => {
          const isHangul = HANGUL.test(s.char);
          const n = s.char && !isHangul ? strokes[s.char] : undefined;
          // 한자를 넣은 뒤에 훈·음을 다른 글자 것으로 고쳐도 그 글자를 후보로 보여 준다.
          const hints = suggest(s).filter((h) => h.char !== s.char);
          return (
            <section
              key={s.id}
              onFocusCapture={() => setActive(i)}
              className={`flex flex-col gap-3 rounded-2xl border-2 p-4 sm:flex-row ${active === i ? "border-[#E2B53A] bg-[#E2B53A]/10" : "border-[var(--border)] bg-[var(--surface)]"}`}
            >
              <div className="flex w-full shrink-0 flex-col items-center gap-1 sm:w-36">
                {s.char && n ? (
                  <button type="button" onClick={() => setPreview((p) => p + 1)} className="w-full" title="획순 다시 보기">
                    <StrokeBoard char={s.char} mode="watch" runId={preview} maxSize={144} />
                  </button>
                ) : (
                  <div className="flex aspect-square w-full max-w-36 items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border)] text-xs text-[var(--ink-faint)]">
                    {isHangul ? "한자로 바꿔 주세요" : s.char ? (n === null ? "획순 데이터 없음" : "확인 중…") : `${i + 1}번 한자`}
                  </div>
                )}
                {s.char && n ? <span className="text-xs text-[var(--ink-faint)]">총 {n}획 · 눌러서 다시 보기</span> : null}
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="grid grid-cols-[4.5rem_1fr_1fr] gap-2">
                  <input aria-label={`${i + 1}번 한자`} value={s.char} onChange={(e) => setChar(i, e.target.value)} placeholder="한자" className={`${input} font-display text-center text-xl`} />
                  <input aria-label="훈(뜻)" value={s.hun} onChange={(e) => update(i, { hun: e.target.value })} placeholder="훈 (예: 나무)" className={input} />
                  <input aria-label="음(소리)" value={s.eum} onChange={(e) => update(i, { eum: e.target.value })} placeholder="음 (예: 목)" className={input} />
                </div>
                {(hints.length > 0 || isHangul || (!s.char && (s.hun.trim() || s.eum.trim()))) && (
                  <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-[var(--surface)] px-2 py-1.5">
                    <span className="text-xs text-[var(--ink-faint)]">{hints.length ? "이 한자인가요?" : "목록에서 찾지 못했어요. 한자 칸에 직접 넣어 주세요."}</span>
                    {hints.map((h) => (
                      <button
                        key={h.char}
                        type="button"
                        onClick={() => setChar(i, h.char)}
                        className="flex items-center gap-1 rounded-lg border border-[#E2B53A] bg-[#E2B53A]/10 px-2 py-1 text-sm text-[var(--ink)]"
                      >
                        <span className="font-display text-lg leading-none">{h.char}</span>
                        <span className="text-xs">
                          {h.hun} {h.eum}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                <input aria-label="한 줄 이야기" value={s.story} onChange={(e) => update(i, { story: e.target.value })} placeholder="한 줄 이야기 (예: 땅에 뿌리를 내린 나무 모양이에요.)" className={input} />
                {s.words.map((w, k) => (
                  <div key={k} className="grid grid-cols-[1fr_1fr_1.6fr] gap-2">
                    <input aria-label={`낱말 ${k + 1}`} value={w.word} onChange={(e) => update(i, { words: s.words.map((x, j) => (j === k ? { ...x, word: e.target.value } : x)) })} placeholder={`낱말 ${k + 1}`} className={input} />
                    <input aria-label={`낱말 ${k + 1} 한자`} value={w.hanja} onChange={(e) => update(i, { words: s.words.map((x, j) => (j === k ? { ...x, hanja: e.target.value } : x)) })} placeholder="한자 표기" className={input} />
                    <input aria-label={`낱말 ${k + 1} 뜻`} value={w.meaning} onChange={(e) => update(i, { words: s.words.map((x, j) => (j === k ? { ...x, meaning: e.target.value } : x)) })} placeholder="뜻" className={input} />
                  </div>
                ))}
                {slots.length > 1 && (
                  <button type="button" onClick={() => removeSlot(i)} className="self-end text-xs text-[var(--ink-faint)] underline">
                    {i + 1}번 칸 빼기
                  </button>
                )}
              </div>
            </section>
          );
        })}
        {slots.length < MAX_PER_DAY && (
          <button type="button" onClick={addSlot} className="rounded-2xl border-2 border-dashed border-[var(--border)] py-3 text-sm font-bold text-[var(--ink-soft)]">
            + 한자 칸 추가 ({slots.length} / {MAX_PER_DAY})
          </button>
        )}
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-bold text-[var(--ink-soft)]">8급 한자에서 고르기 · {active + 1}번 칸에 들어가요</h2>
        <p className="text-xs text-[var(--ink-faint)]">8급 한자를 넣으면 그 한자는 이 묶음 자리에서 먼저 배워요.</p>
        <div className="flex flex-wrap gap-1.5">
          {CATALOG_8.map((h) => {
            const used = slots.some((s) => s.char === h.char);
            return (
              <button
                key={h.char}
                type="button"
                onClick={() => pick(h.char)}
                title={`${h.hun} ${h.eum}`}
                className={`font-display flex h-10 w-10 items-center justify-center rounded-lg border text-xl ${used ? "border-[#E2B53A] bg-[#FFF5D6] text-[#5B4A1A]" : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]"}`}
              >
                {h.char}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-[var(--ink-faint)]">목록에 없는 한자는 한자 칸에 직접 넣으세요. 한글로 음을 친 뒤 키보드의 [한자] 키(맥은 Option+Enter)로 바꾸거나, 사전에서 복사해 붙여 넣으면 돼요. 획순 데이터가 있는 글자만 저장돼요.</p>
      </section>

      <div className="flex flex-col gap-2">
        {notice && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={`text-sm ${notice.ok ? "text-[#1F6B48]" : "text-[var(--redpen)]"}`}>{notice.text}</p>
            {notice.view && (
              <a
                href={childHref}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border-2 border-[#2F8F64] px-4 py-2 text-sm font-bold text-[#2F8F64]"
              >
                아이 화면에서 보기 →
              </a>
            )}
          </div>
        )}
        <div className="flex gap-3">
          <button type="button" onClick={save} disabled={busy} className="flex-1 rounded-2xl bg-[#2F8F64] py-3.5 text-lg font-bold text-white disabled:opacity-50">
            저장하기
          </button>
          {editing && (
            <button type="button" onClick={remove} disabled={busy} className="rounded-2xl border-2 border-[var(--border)] px-5 py-3.5 font-bold text-[var(--ink-soft)] disabled:opacity-50">
              지우기
            </button>
          )}
        </div>
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-bold text-[var(--ink-soft)]">저장한 아빠 추천</h2>
        {saved.length === 0 ? (
          <p className="text-sm text-[var(--ink-faint)]">아직 만든 묶음이 없어요.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {saved.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => open(p)}
                  className={`flex w-full flex-wrap items-center justify-between gap-x-3 rounded-xl border px-4 py-2 text-left text-sm ${p.id === editing ? "border-[#E2B53A] bg-[#E2B53A]/15" : "border-[var(--border)] bg-[var(--surface)]"}`}
                >
                  <span className="flex flex-col">
                    <b className="text-[var(--ink)]">⭐ {p.title}</b>
                    <span className="text-xs text-[var(--ink-faint)]">{placeLabel(p.after)}</span>
                  </span>
                  <span className="font-display text-lg text-[var(--ink)]">{p.chars.map((h) => h.char).join(" ")}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
