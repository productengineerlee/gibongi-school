"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { CATALOG_8 } from "@/lib/hanja/catalog";
import { HANJA, PER_DAY, type Hanja } from "@/lib/hanja/data";
import { clearDailyCache, normalizeChars, type DailyRow } from "@/lib/hanja/sets";
import { dateKey } from "@/lib/hanja/store";
import { strokeCount } from "@/lib/hanja/strokeData";
import { StrokeBoard } from "./StrokeBoard";

type WordDraft = { word: string; hanja: string; meaning: string };
type Slot = { char: string; hun: string; eum: string; story: string; words: WordDraft[] };

const WORDS_PER_CHAR = 2;
const blankWords = (): WordDraft[] => Array.from({ length: WORDS_PER_CHAR }, () => ({ word: "", hanja: "", meaning: "" }));
const blankSlot = (): Slot => ({ char: "", hun: "", eum: "", story: "", words: blankWords() });
const blankSlots = () => Array.from({ length: PER_DAY }, blankSlot);

function fromHanja(h: Hanja): Slot {
  const words = [...h.words.map((w) => ({ ...w })), ...blankWords()].slice(0, WORDS_PER_CHAR);
  return { char: h.char, hun: h.hun, eum: h.eum, story: h.story, words };
}

/** 글자를 넣으면 아는 글자일 때 훈·음(기본 글자면 설명·낱말까지)을 채운다. */
function slotForChar(char: string): Slot {
  const full = HANJA.find((h) => h.char === char);
  if (full) return fromHanja(full);
  const basic = CATALOG_8.find((h) => h.char === char);
  return { ...blankSlot(), char, hun: basic?.hun ?? "", eum: basic?.eum ?? "" };
}

/** 저장된 날짜 목록 (미래 날짜 포함) */
async function fetchSaved(): Promise<DailyRow[]> {
  const { data } = await createClient().from("hanja_daily").select("date, chars").order("date", { ascending: false }).limit(60);
  return (data ?? []).flatMap((row) => {
    const chars = normalizeChars(row.chars);
    return chars ? [{ date: String(row.date), chars }] : [];
  });
}

const input =
  "min-w-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] outline-none focus:border-[#E2B53A]";

export function HanjaAdmin() {
  const [date, setDate] = useState(() => dateKey());
  const [slots, setSlots] = useState<Slot[]>(blankSlots);
  const [active, setActive] = useState(0);
  const [strokes, setStrokes] = useState<Record<string, number | null>>({});
  const [saved, setSaved] = useState<DailyRow[]>([]);
  const [exists, setExists] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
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

  // 날짜를 바꾸면 그 날짜에 저장된 묶음을 불러온다.
  useEffect(() => {
    let alive = true;
    createClient()
      .from("hanja_daily")
      .select("chars")
      .eq("date", date)
      .maybeSingle()
      .then(({ data }) => {
        if (!alive) return;
        const chars = data ? normalizeChars(data.chars) : null;
        setExists(!!chars);
        setSlots(chars ? [...chars.map(fromHanja), ...blankSlots()].slice(0, PER_DAY) : blankSlots());
        setActive(0);
        setNotice(null);
      });
    return () => {
      alive = false;
    };
  }, [date]);

  // 새 글자의 획 수를 확인한다 (획순 데이터가 있는지도 함께).
  const chars = slots.map((s) => s.char).join("");
  useEffect(() => {
    for (const c of new Set(chars)) {
      if (c in strokes) continue;
      strokeCount(c).then((n) => setStrokes((prev) => ({ ...prev, [c]: n })));
    }
  }, [chars, strokes]);

  function update(i: number, patch: Partial<Slot>) {
    setSlots((prev) => prev.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  }

  function setChar(i: number, value: string) {
    const c = Array.from(value.trim()).slice(-1)[0] ?? "";
    setSlots((prev) => prev.map((s, j) => (j === i ? (c ? slotForChar(c) : blankSlot()) : s)));
  }

  function pick(char: string) {
    setChar(active, char);
    const next = slots.findIndex((s, j) => j !== active && !s.char);
    if (next >= 0) setActive(next);
  }

  function validate(): string | null {
    const seen = new Set<string>();
    for (const [i, s] of slots.entries()) {
      const n = i + 1;
      if (!s.char) return `${n}번 한자를 넣어 주세요.`;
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
    const payload: Hanja[] = slots.map((s) => ({
      char: s.char,
      hun: s.hun.trim(),
      eum: s.eum.trim(),
      strokes: strokes[s.char] ?? 0,
      story: s.story.trim(),
      words: s.words
        .map((w) => ({ word: w.word.trim(), hanja: w.hanja.trim(), meaning: w.meaning.trim() }))
        .filter((w) => w.word),
    }));
    const { error } = await createClient()
      .from("hanja_daily")
      .upsert({ date, chars: payload, updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) {
      setNotice({ ok: false, text: `저장하지 못했어요: ${error.message}` });
      return;
    }
    clearDailyCache();
    setExists(true);
    setNotice({ ok: true, text: `${date} 한자를 저장했어요.` });
    loadSaved();
  }

  async function remove() {
    if (!window.confirm(`${date}에 저장한 한자를 지울까요? 그날은 기본 한자가 나와요.`)) return;
    setBusy(true);
    const { error } = await createClient().from("hanja_daily").delete().eq("date", date);
    setBusy(false);
    if (error) {
      setNotice({ ok: false, text: `지우지 못했어요: ${error.message}` });
      return;
    }
    clearDailyCache();
    setExists(false);
    setSlots(blankSlots());
    setNotice({ ok: true, text: `${date} 한자를 지웠어요.` });
    loadSaved();
  }

  const childHref = date === dateKey() ? "/hanja" : `/hanja?date=${date}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">오늘의 한자 관리</h1>
        <p className="text-sm text-[var(--ink-faint)]">날짜를 고르고 한자 {PER_DAY}자를 넣어 저장하세요. 저장하지 않은 날은 기본 한자가 나와요.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="hanja-date" className="text-sm font-bold text-[var(--ink-soft)]">
          날짜
        </label>
        <input id="hanja-date" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className={input} />
        <span className={`rounded-full px-2.5 py-1 text-xs ${exists ? "bg-[#E3F4EA] text-[#1F6B48]" : "bg-[var(--border)] text-[var(--ink-soft)]"}`}>
          {exists ? "저장됨" : "아직 없음"}
        </span>
        {exists && (
          <Link href={childHref} className="text-xs text-[var(--ink-soft)] underline">
            아이 화면에서 보기
          </Link>
        )}
      </div>

      <div className="flex flex-col gap-4">
        {slots.map((s, i) => {
          const n = s.char ? strokes[s.char] : undefined;
          return (
            <section
              key={i}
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
                    {s.char ? (n === null ? "획순 데이터 없음" : "확인 중…") : `${i + 1}번 한자`}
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
                <input aria-label="한 줄 이야기" value={s.story} onChange={(e) => update(i, { story: e.target.value })} placeholder="한 줄 이야기 (예: 땅에 뿌리를 내린 나무 모양이에요.)" className={input} />
                {s.words.map((w, k) => (
                  <div key={k} className="grid grid-cols-[1fr_1fr_1.6fr] gap-2">
                    <input aria-label={`낱말 ${k + 1}`} value={w.word} onChange={(e) => update(i, { words: s.words.map((x, j) => (j === k ? { ...x, word: e.target.value } : x)) })} placeholder={`낱말 ${k + 1}`} className={input} />
                    <input aria-label={`낱말 ${k + 1} 한자`} value={w.hanja} onChange={(e) => update(i, { words: s.words.map((x, j) => (j === k ? { ...x, hanja: e.target.value } : x)) })} placeholder="한자 표기" className={input} />
                    <input aria-label={`낱말 ${k + 1} 뜻`} value={w.meaning} onChange={(e) => update(i, { words: s.words.map((x, j) => (j === k ? { ...x, meaning: e.target.value } : x)) })} placeholder="뜻" className={input} />
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-bold text-[var(--ink-soft)]">8급 한자에서 고르기 · {active + 1}번 칸에 들어가요</h2>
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
        <p className="text-xs text-[var(--ink-faint)]">목록에 없는 한자는 칸에 직접 입력하세요. 획순 데이터가 있는 글자만 저장돼요.</p>
      </section>

      <div className="flex flex-col gap-2">
        {notice && <p className={`text-sm ${notice.ok ? "text-[#1F6B48]" : "text-[var(--redpen)]"}`}>{notice.text}</p>}
        <div className="flex gap-3">
          <button type="button" onClick={save} disabled={busy} className="flex-1 rounded-2xl bg-[#2F8F64] py-3.5 text-lg font-bold text-white disabled:opacity-50">
            저장하기
          </button>
          {exists && (
            <button type="button" onClick={remove} disabled={busy} className="rounded-2xl border-2 border-[var(--border)] px-5 py-3.5 font-bold text-[var(--ink-soft)] disabled:opacity-50">
              지우기
            </button>
          )}
        </div>
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-bold text-[var(--ink-soft)]">저장한 날</h2>
        {saved.length === 0 ? (
          <p className="text-sm text-[var(--ink-faint)]">아직 저장한 날이 없어요.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {saved.map((r) => (
              <li key={r.date}>
                <button
                  type="button"
                  onClick={() => setDate(r.date)}
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-2 text-left text-sm ${r.date === date ? "border-[#E2B53A] bg-[#E2B53A]/15" : "border-[var(--border)] bg-[var(--surface)]"}`}
                >
                  <span className="font-mono-num text-[var(--ink-soft)]">
                    {r.date}
                    {r.date === dateKey() && <span className="ml-2 text-xs text-[#1F6B48]">오늘</span>}
                  </span>
                  <span className="font-display text-lg text-[var(--ink)]">{r.chars.map((h) => h.char).join(" ")}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
