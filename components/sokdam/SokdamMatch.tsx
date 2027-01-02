"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { Sokdam } from "@/content/sokdam";
import { prepareLines, sayLines } from "@/lib/sokdam/speech";
import { MATCH_ALL, MATCH_SOME, leftLine, rightLine } from "@/lib/sokdam/voiceLines";

type Side = "L" | "R";
type Pt = { x: number; y: number };
export type MatchResult = { item: Sokdam; ok: boolean };

const OK = "#2E9E5B";
const BAD = "#E0483F";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 짝 잇기: 왼쪽 속담 앞부분과 오른쪽 뒷부분을 선으로 잇는다.
 * 점에서 끌어 반대쪽 칸에 놓으면 선이 점에 붙어 확정된다. 탭 → 탭으로도 잇는다.
 * 이은 칸을 다시 누르면 선이 풀린다. 다 이으면 "확인하기".
 */
export function SokdamMatch({ items, onDone, last }: { items: Sokdam[]; onDone: (r: MatchResult[]) => void; last: boolean }) {
  const [rightOrder] = useState(() => shuffle(items.map((_, i) => i)));
  const rights = rightOrder.map((i) => items[i].halves[1]);
  /** 왼쪽 i → 오른쪽 칸 번호 */
  const [links, setLinks] = useState<Record<number, number>>({});
  const [picked, setPicked] = useState<{ side: Side; idx: number } | null>(null);
  const [drag, setDrag] = useState<{ side: Side; idx: number; at: Pt; moved: boolean } | null>(null);
  const [checked, setChecked] = useState(false);
  const [pts, setPts] = useState<{ L: Pt[]; R: Pt[] }>({ L: [], R: [] });
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    prepareLines(items.flatMap((s) => [leftLine(s.halves[0]), rightLine(s.halves[1])]));
  }, [items]);

  // 점 위치를 재 둔다 (처음, 화면 크기가 바뀔 때)
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => {
      const b = box.getBoundingClientRect();
      const read = (side: Side) =>
        [...box.querySelectorAll<HTMLElement>(`[data-dot="${side}"]`)]
          .sort((a, c) => Number(a.dataset.idx) - Number(c.dataset.idx))
          .map((el) => {
            const r = el.getBoundingClientRect();
            return { x: r.left + r.width / 2 - b.left, y: r.top + r.height / 2 - b.top };
          });
      setPts({ L: read("L"), R: read("R") });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  const local = (e: { clientX: number; clientY: number }): Pt => {
    const b = boxRef.current!.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  };

  const connect = (l: number, r: number) => {
    setLinks((cur) => {
      const next: Record<number, number> = {};
      for (const [k, v] of Object.entries(cur)) if (Number(k) !== l && v !== r) next[Number(k)] = v;
      next[l] = r;
      return next;
    });
    setPicked(null);
    sayLines(leftLine(items[l].halves[0]), rightLine(rights[r]));
  };

  const unlink = (side: Side, idx: number) => {
    setLinks((cur) => {
      const next = { ...cur };
      if (side === "L") delete next[idx];
      else for (const [k, v] of Object.entries(cur)) if (v === idx) delete next[Number(k)];
      return next;
    });
  };

  const isLinked = (side: Side, idx: number) => (side === "L" ? idx in links : Object.values(links).includes(idx));

  const tap = (side: Side, idx: number) => {
    if (checked) return;
    if (picked && picked.side !== side) {
      if (side === "R") connect(picked.idx, idx);
      else connect(idx, picked.idx);
      return;
    }
    if (isLinked(side, idx)) unlink(side, idx);
    setPicked(picked && picked.side === side && picked.idx === idx ? null : { side, idx });
  };

  const onDown = (side: Side, idx: number) => (e: ReactPointerEvent) => {
    if (checked) return;
    boxRef.current?.setPointerCapture(e.pointerId);
    setDrag({ side, idx, at: local(e), moved: false });
  };

  const onMove = (e: ReactPointerEvent) => {
    if (!drag) return;
    const at = local(e);
    const from = pts[drag.side][drag.idx];
    const moved = drag.moved || (!!from && Math.hypot(at.x - from.x, at.y - from.y) > 30);
    setDrag({ ...drag, at, moved });
  };

  const onUp = (e: ReactPointerEvent) => {
    if (!drag) return;
    const d = drag;
    setDrag(null);
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-cell]");
    const side = el?.dataset.cell as Side | undefined;
    const idx = Number(el?.dataset.idx);
    if (side && side !== d.side) {
      if (side === "R") connect(d.idx, idx);
      else connect(idx, d.idx);
    } else if (!d.moved) {
      tap(d.side, d.idx);
    }
  };

  const done = Object.keys(links).length === items.length;
  const okOf = (l: number) => rights[links[l]] === items[l].halves[1];
  const results = (): MatchResult[] => items.map((item, l) => ({ item, ok: okOf(l) }));

  const line = (a: Pt | undefined, b: Pt | undefined, color: string, key: string, dashed = false) =>
    a && b ? <line key={key} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth="4" strokeLinecap="round" strokeDasharray={dashed ? "6 7" : undefined} /> : null;

  const cellTone = (side: Side, idx: number) => {
    if (checked && side === "L") return okOf(idx) ? "border-[#2E9E5B] bg-[rgba(46,158,91,0.10)]" : "border-[#E0483F] bg-[rgba(224,72,63,0.08)]";
    if (picked?.side === side && picked.idx === idx) return "border-[var(--prime)] bg-[var(--prime-tint)] ring-2 ring-[var(--prime)]";
    const bg = side === "R" ? "bg-[rgba(47,127,216,0.12)]" : "bg-[rgba(232,170,40,0.14)]";
    if (isLinked(side, idx)) return `border-[var(--prime)] ${bg}`;
    return `border-[var(--border)] ${bg}`;
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-[var(--ink-soft)]">
        왼쪽 동그라미에서 오른쪽으로 <b>선을 끌어</b> 이어요. 칸을 하나씩 눌러도 이어져요. 이은 칸을 다시 누르면 선이 풀려요.
      </p>

      <div ref={boxRef} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)} className="relative grid select-none grid-cols-[1fr_44px_1fr] gap-y-3 sm:grid-cols-[1fr_96px_1fr]">
        <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
          {Object.entries(links).map(([l, r]) => line(pts.L[Number(l)], pts.R[r], checked ? (okOf(Number(l)) ? OK : BAD) : "var(--prime)", `k${l}`))}
          {checked &&
            items.map((item, l) => (okOf(l) ? null : line(pts.L[l], pts.R[rights.indexOf(item.halves[1])], OK, `c${l}`, true)))}
          {drag && line(pts[drag.side][drag.idx], drag.at, "var(--composite)", "drag", true)}
        </svg>

        {items.map((item, l) => (
          <div key={`L${l}`} className="col-start-1 flex items-center" style={{ gridRow: l + 1 }}>
            <button
              type="button"
              data-cell="L"
              data-idx={l}
              onPointerDown={onDown("L", l)}
              className={`flex min-h-[60px] w-full touch-none items-center justify-between gap-2 rounded-2xl border-2 py-2 pl-3 pr-2 text-left font-display text-[16px] font-bold leading-snug text-[var(--ink)] sm:text-[18px] ${cellTone("L", l)}`}
            >
              <span>{item.halves[0]}</span>
              <span data-dot="L" data-idx={l} className={`h-4 w-4 shrink-0 rounded-full border-2 border-[var(--ink)] ${isLinked("L", l) ? "bg-[var(--prime)]" : "bg-[var(--surface)]"}`} />
            </button>
          </div>
        ))}
        {rights.map((text, r) => (
          <div key={`R${r}`} className="col-start-3 flex items-center" style={{ gridRow: r + 1 }}>
            <button
              type="button"
              data-cell="R"
              data-idx={r}
              onPointerDown={onDown("R", r)}
              className={`flex min-h-[60px] w-full touch-none items-center gap-2 rounded-2xl border-2 py-2 pl-2 pr-3 text-left font-display text-[16px] font-bold leading-snug text-[var(--ink)] sm:text-[18px] ${cellTone("R", r)}`}
            >
              <span data-dot="R" data-idx={r} className={`h-4 w-4 shrink-0 rounded-full border-2 border-[var(--ink)] ${isLinked("R", r) ? "bg-[var(--prime)]" : "bg-[var(--surface)]"}`} />
              <span>{text}</span>
            </button>
          </div>
        ))}
      </div>

      {!checked ? (
        <button
          type="button"
          disabled={!done}
          onClick={() => {
            setChecked(true);
            const n = results().filter((x) => x.ok).length;
            sayLines(n === items.length ? MATCH_ALL : MATCH_SOME[n]);
          }}
          className="rounded-xl bg-[var(--prime)] py-3.5 font-semibold text-[var(--surface)] disabled:opacity-40"
        >
          {done ? "확인하기" : `모두 이어 주세요 (${Object.keys(links).length} / ${items.length})`}
        </button>
      ) : (
        <div className="flex flex-col gap-3 rounded-2xl bg-[var(--prime-tint)] p-4">
          <p className="font-display text-xl font-bold text-[var(--ink)]">
            {results().every((x) => x.ok) ? "모두 맞았어요! 🎉" : `${results().filter((x) => x.ok).length}개 맞았어요. 초록 점선이 정답이에요.`}
          </p>
          <button type="button" onClick={() => onDone(results())} className="rounded-xl bg-[var(--prime)] py-3.5 font-semibold text-[var(--surface)]">
            {last ? "결과 보기" : "다음 →"}
          </button>
        </div>
      )}
    </div>
  );
}
