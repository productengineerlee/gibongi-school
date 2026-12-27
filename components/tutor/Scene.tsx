"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { OutlineKind, Scene as SceneData, ShapeKind, SolidKind, Thing, TokenColor } from "@/lib/tutor/diagnosis";

/**
 * 진단·수업 문항의 그림. 화면은 정답을 모른다 (장면만 그린다).
 * 세기판(objects)은 눌러서 셀 수 있고, 누른 수를 onTaps로 알려 준다 ('하나씩 셈' 기록용).
 */

const EMOJI: Record<Thing, string> = { 사과: "🍎", 별: "⭐", 쿠키: "🍪", 구슬: "🔵", 귤: "🍊" };

/** 흰 바탕 그림 위 선 색: 어두운 화면에서도 같은 색을 쓴다 */
const INK = "#263040";

/** 흩어 놓기: 씨앗 없이도 매번 같은 자리 (문항 번호별로 고정할 필요는 없음) */
function scatterPos(i: number, n: number) {
  const cols = Math.ceil(Math.sqrt(n * 1.6));
  const row = Math.floor(i / cols);
  const col = i % cols;
  const jx = ((i * 37) % 11) - 5;
  const jy = ((i * 53) % 9) - 4;
  return { left: `${((col + 0.5) / cols) * 100 + jx * 0.8}%`, top: `${row * 64 + 10 + jy * 2}px` };
}

function CountBoard({ thing, count, layout, onTaps }: { thing: Thing; count: number; layout: "row" | "scattered"; onTaps?: (n: number) => void }) {
  const [tapped, setTapped] = useState<Set<number>>(new Set());
  const toggle = (i: number) => {
    const next = new Set(tapped);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setTapped(next);
    onTaps?.(next.size);
  };
  const cell = (i: number, style?: React.CSSProperties) => (
    <button
      key={i}
      type="button"
      onClick={() => toggle(i)}
      aria-label={`${thing} ${i + 1}`}
      aria-pressed={tapped.has(i)}
      style={style}
      className={`flex h-14 w-14 items-center justify-center rounded-full text-[38px] leading-none transition ${
        tapped.has(i) ? "bg-[#FFF3C4] ring-4 ring-[#E2B53A]" : "hover:bg-[var(--surface-soft)]"
      } ${layout === "scattered" ? "absolute -translate-x-1/2" : ""}`}
    >
      <span className={tapped.has(i) ? "scale-90" : ""}>{EMOJI[thing]}</span>
    </button>
  );
  // 많은 수(묶어 세기 문항)는 흩어 놓으면 겹치므로 작게 촘촘히 늘어놓는다
  if (count > 12)
    return (
      <div className="flex max-w-[460px] flex-wrap justify-center gap-1">
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className="text-[22px] leading-none" style={{ transform: `translateY(${((i * 7) % 5) - 2}px)` }}>
            {EMOJI[thing]}
          </span>
        ))}
      </div>
    );
  if (layout === "row") return <div className="flex max-w-[520px] flex-wrap justify-center gap-2">{Array.from({ length: count }, (_, i) => cell(i))}</div>;
  const rows = Math.ceil(count / Math.ceil(Math.sqrt(count * 1.6)));
  return <div className="relative w-full max-w-[460px]" style={{ height: rows * 64 + 30 }}>{Array.from({ length: count }, (_, i) => cell(i, scatterPos(i, count)))}</div>;
}

function Items({ thing, n, faded = 0, spread = false }: { thing: Thing; n: number; faded?: number; spread?: boolean }) {
  return (
    <div className={`flex flex-wrap justify-center ${spread ? "gap-6" : "gap-0.5"}`}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className={`relative text-[34px] leading-none ${i >= n - faded ? "opacity-25" : ""}`}>
          {EMOJI[thing]}
          {i >= n - faded && <span className="absolute inset-0 flex items-center justify-center text-[30px] text-[var(--redpen)] opacity-100">✕</span>}
        </span>
      ))}
    </div>
  );
}

export function ShapeIcon({ shape, rotation = 0, size = 64 }: { shape: ShapeKind; rotation?: number; size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <g transform={`rotate(${rotation} 50 50)`} fill="#FFE7A3" stroke={INK} strokeWidth="4" strokeLinejoin="round">
        {shape === "circle" && <circle cx="50" cy="50" r="38" />}
        {shape === "square" && <rect x="14" y="14" width="72" height="72" />}
        {shape === "triangle" && <polygon points="50,10 90,86 10,86" />}
      </g>
    </svg>
  );
}

export function SolidIcon({ solid, size = 64 }: { solid: SolidKind; size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <g stroke={INK} strokeWidth="3.5" strokeLinejoin="round" fill="#CFE8FF">
        {solid === "box" && (
          <>
            <polygon points="20,35 60,35 60,85 20,85" />
            <polygon points="20,35 38,18 78,18 60,35" fill="#E6F3FF" />
            <polygon points="60,35 78,18 78,68 60,85" fill="#A9D3F5" />
          </>
        )}
        {solid === "cylinder" && (
          <>
            <path d="M25 25 v50 a25 9 0 0 0 50 0 v-50" />
            <ellipse cx="50" cy="25" rx="25" ry="9" fill="#E6F3FF" />
          </>
        )}
        {solid === "ball" && (
          <>
            <circle cx="50" cy="52" r="34" />
            <ellipse cx="40" cy="40" rx="9" ry="6" fill="#fff" stroke="none" opacity="0.8" />
          </>
        )}
      </g>
    </svg>
  );
}

function TenFrame({ filled }: { filled: number }) {
  return (
    <div className="grid grid-cols-5 gap-1.5 rounded-xl border-4 border-[var(--ink)] bg-white p-2">
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className="flex h-12 w-12 items-center justify-center rounded-md border-2 border-dashed border-[var(--border)]">
          {i < filled && <span className="h-9 w-9 rounded-full bg-[#3B82F6]" />}
        </div>
      ))}
    </div>
  );
}

function Bundles({ tens, ones }: { tens: number; ones: number }) {
  return (
    <div className="flex flex-wrap items-end justify-center gap-3">
      {Array.from({ length: tens }, (_, b) => (
        <div key={b} className="flex flex-col items-center gap-0.5 rounded-lg border-2 border-[#C9971F] bg-[#FFF3C4] px-1.5 py-1" aria-label="10개 묶음">
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className="h-3 w-3 rounded-full bg-[#3B82F6]" />
          ))}
        </div>
      ))}
      <div className="ml-3 flex flex-wrap items-end gap-1.5" style={{ maxWidth: 120 }}>
        {Array.from({ length: ones }, (_, i) => (
          <span key={i} className="h-3 w-3 rounded-full bg-[#3B82F6]" aria-label="낱개" />
        ))}
      </div>
    </div>
  );
}

function Pencils({ lengths, offsets }: { lengths: [number, number]; offsets: [number, number] }) {
  const unit = 30;
  return (
    <div className="flex flex-col gap-5">
      {lengths.map((len, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="w-10 text-sm font-semibold text-[var(--ink-faint)]">{i === 0 ? "위" : "아래"}</span>
          <svg width={(len + offsets[i]) * unit + 24} height="28" aria-hidden>
            <g transform={`translate(${offsets[i] * unit} 0)`}>
              <rect x="0" y="4" width={len * unit - 22} height="20" fill="#F7C948" stroke={INK} strokeWidth="2" />
              <rect x="0" y="4" width="14" height="20" fill="#F4A5B0" stroke={INK} strokeWidth="2" />
              <polygon points={`${len * unit - 22},4 ${len * unit},14 ${len * unit - 22},24`} fill="#F3DDB3" stroke={INK} strokeWidth="2" />
            </g>
          </svg>
        </div>
      ))}
    </div>
  );
}

function Clock({ hour, minute }: { hour: number; minute: number }) {
  const ha = ((hour % 12) + minute / 60) * 30;
  const ma = minute * 6;
  return (
    <svg viewBox="0 0 200 200" width="190" height="190" aria-label="시계">
      <circle cx="100" cy="100" r="92" fill="#fff" stroke={INK} strokeWidth="6" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = ((i + 1) * 30 * Math.PI) / 180;
        return (
          <text key={i} x={(100 + Math.sin(a) * 70).toFixed(2)} y={(100 - Math.cos(a) * 70 + 8).toFixed(2)} textAnchor="middle" fontSize="22" fontWeight="700" fill={INK}>
            {i + 1}
          </text>
        );
      })}
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i * 6 * Math.PI) / 180;
        const r1 = i % 5 === 0 ? 80 : 84;
        return (
          <line key={`t${i}`} x1={(100 + Math.sin(a) * r1).toFixed(2)} y1={(100 - Math.cos(a) * r1).toFixed(2)} x2={(100 + Math.sin(a) * 88).toFixed(2)} y2={(100 - Math.cos(a) * 88).toFixed(2)} stroke={INK} strokeWidth={i % 5 === 0 ? 3 : 1.5} />
        );
      })}
      <line x1="100" y1="100" x2={(100 + Math.sin((ha * Math.PI) / 180) * 42).toFixed(2)} y2={(100 - Math.cos((ha * Math.PI) / 180) * 42).toFixed(2)} stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <line x1="100" y1="100" x2={(100 + Math.sin((ma * Math.PI) / 180) * 66).toFixed(2)} y2={(100 - Math.cos((ma * Math.PI) / 180) * 66).toFixed(2)} stroke="#E25B45" strokeWidth="5" strokeLinecap="round" />
      <circle cx="100" cy="100" r="7" fill={INK} />
    </svg>
  );
}

function Cup({ children, label }: { children: React.ReactNode; label?: string }) {
  return (
    <div className="flex min-h-[96px] min-w-[120px] flex-col items-center justify-center gap-1 rounded-b-[40px] rounded-t-lg border-4 border-[var(--ink)] bg-white px-3 py-2">
      {children}
      {label && <span className="text-xs text-[var(--ink-faint)]">{label}</span>}
    </div>
  );
}

/** 그림이 칸보다 넓으면(휴대폰) 넘치지 않게 통째로 줄인다. 길이·넓이 비교 그림도 같은 비율로 줄어 비교가 그대로다. */
function Fit({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = outer.current;
    const pic = inner.current;
    if (!box || !pic) return;
    const fit = () => {
      pic.style.setProperty("zoom", "1");
      const need = pic.scrollWidth;
      const have = box.clientWidth;
      if (have > 0 && need > have) pic.style.setProperty("zoom", String(Math.floor((have / need) * 1000) / 1000));
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    return () => watch.disconnect();
  }, [children]);
  return (
    <div ref={outer} className="w-full min-w-0">
      <div ref={inner} className="flex" style={{ justifyContent: "safe center" }}>
        {children}
      </div>
    </div>
  );
}

export function Scene(props: { scene: SceneData; onTaps?: (n: number) => void }) {
  return (
    <Fit>
      <Picture {...props} />
    </Fit>
  );
}

function Picture({ scene, onTaps }: { scene: SceneData; onTaps?: (n: number) => void }) {
  switch (scene.kind) {
    case "objects":
      return <CountBoard thing={scene.thing} count={scene.count} layout={scene.layout} onTaps={onTaps} />;
    case "groups":
      return (
        <div className="flex items-center gap-6">
          {(["left", "right"] as const).map((side) => (
            <div key={side} className="flex min-h-[110px] min-w-[150px] items-center justify-center rounded-2xl border-2 border-[var(--border)] bg-white p-3">
              <Items thing={scene.thing} n={side === "left" ? scene.left : scene.right} spread={scene.spread === side} />
            </div>
          ))}
        </div>
      );
    case "split":
      return (
        <div className="flex flex-col items-center gap-3">
          <div className="rounded-full bg-[var(--surface-soft)] px-4 py-1 font-display text-3xl font-bold text-[var(--ink)]">{scene.total}</div>
          <div className="flex gap-6">
            <Cup>
              <Items thing={scene.thing} n={scene.known} />
            </Cup>
            <Cup>
              <span className="font-display text-5xl font-bold text-[var(--composite)]">?</span>
            </Cup>
          </div>
        </div>
      );
    case "take_away":
      return <Items thing={scene.thing} n={scene.total} faded={scene.removed} />;
    case "ten_frame":
      return <TenFrame filled={scene.filled} />;
    case "bundles":
      return <Bundles tens={scene.tens} ones={scene.ones} />;
    case "shapes":
      return null; // 도형은 선택지 버튼 자체가 그림이다
    case "solids":
      return null;
    case "pencils":
      return <Pencils lengths={scene.lengths} offsets={scene.offsets} />;
    case "clock":
      return <Clock hour={scene.hour} minute={scene.minute} />;
    case "pattern":
      return (
        <div className="flex flex-wrap items-center justify-center gap-1">
          {scene.seq.map((s, i) => (
            <ShapeIcon key={i} shape={s} size={52} />
          ))}
          <span className="ml-1 flex h-[52px] w-[52px] items-center justify-center rounded-lg border-4 border-dashed border-[var(--composite)] font-display text-3xl font-bold text-[var(--composite)]">
            ?
          </span>
        </div>
      );
    case "line":
      return (
        <div className="flex items-end gap-1">
          <span className="mb-3 mr-1 rounded-full bg-[var(--surface-soft)] px-2 py-0.5 text-sm font-bold text-[var(--ink-faint)]">앞 ◀</span>
          {scene.things.map((t, i) => (
            <span
              key={i}
              aria-label={i === scene.mark ? `${t} (표시)` : t}
              className={`flex h-14 w-14 items-center justify-center rounded-full text-[36px] leading-none ${i === scene.mark ? "ring-4 ring-[var(--composite)]" : ""}`}
            >
              {EMOJI[t]}
            </span>
          ))}
        </div>
      );
    case "figure":
      return <ShapeIcon shape={scene.shape} rotation={scene.rotation} size={120} />;
    case "number_sentence":
      return <div className="font-display text-[clamp(40px,9vw,64px)] font-bold tracking-wide text-[var(--ink)]">{scene.text}</div>;
    case "seesaw":
      return (
        <div className="rounded-2xl bg-white p-3">
          <Seesaw left={scene.left} right={scene.right} down={scene.down} />
        </div>
      );
    case "areas":
      return (
        <div className="flex items-end gap-8 rounded-2xl bg-white p-4">
          <Board label="가" size={scene.a} grid={scene.grid} />
          <Board label="나" size={scene.b} grid={scene.grid} />
        </div>
      );
    case "cups":
      return (
        <div className="flex items-end gap-8 rounded-2xl bg-white p-4">
          <Jar label="가" {...scene.a} />
          <Jar label="나" {...scene.b} />
        </div>
      );
    case "blocks":
      return <Blocks hundreds={scene.hundreds} tens={scene.tens} ones={scene.ones} />;
    case "ruler":
      return <Ruler from={scene.from} to={scene.to} max={scene.max} />;
    case "cubes":
      return <Cubes front={scene.front} back={scene.back} mark={scene.mark} />;
    case "outline":
      return (
        <div className="flex items-center gap-4 rounded-2xl bg-white p-3">
          {scene.items.map((o, i) => (
            <OutlineIcon key={i} shape={o.shape} rotation={o.rotation} size={scene.items.length > 1 ? 90 : 120} />
          ))}
        </div>
      );
    case "tokens":
      return <Tokens items={scene.items} />;
    case "equal_groups":
      return <EqualGroups thing={scene.thing} groups={scene.groups} each={scene.each} />;
    case "table":
      return <DataTable rows={scene.rows} rowHead={scene.rowHead} />;
    case "graph":
      return <CircleGraph labels={scene.labels} counts={scene.counts} max={scene.max} />;
    case "calendar":
      return <Calendar month={scene.month} start={scene.start} days={scene.days} mark={scene.mark} />;
  }
}

function Seesaw({ left, right, down }: { left: string; right: string; down: "left" | "right" }) {
  const tilt = down === "left" ? -12 : 12;
  return (
    <svg viewBox="0 0 300 150" width="300" height="150" aria-label={`시소: ${down === "left" ? "왼쪽" : "오른쪽"}이 내려감`}>
      <polygon points="150,140 125,150 175,150" fill="#9AA5B1" />
      <polygon points="150,95 128,140 172,140" fill="#9AA5B1" stroke={INK} strokeWidth="3" />
      <g transform={`rotate(${tilt} 150 95)`}>
        <rect x="20" y="88" width="260" height="12" rx="6" fill="#C98B4B" stroke={INK} strokeWidth="3" />
        <text x="55" y="80" textAnchor="middle" fontSize="44">{left}</text>
        <text x="245" y="80" textAnchor="middle" fontSize="44">{right}</text>
      </g>
    </svg>
  );
}

function Board({ label, size, grid }: { label: string; size: [number, number]; grid: boolean }) {
  const u = 22;
  const [w, h] = size;
  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={w * u + 4} height={h * u + 4} aria-label={`${label} 판`}>
        <rect x="2" y="2" width={w * u} height={h * u} fill="#BFE3C0" stroke={INK} strokeWidth="3" />
        {grid &&
          Array.from({ length: w - 1 }, (_, i) => <line key={`v${i}`} x1={2 + (i + 1) * u} y1="2" x2={2 + (i + 1) * u} y2={2 + h * u} stroke={INK} strokeWidth="1" />)}
        {grid &&
          Array.from({ length: h - 1 }, (_, i) => <line key={`h${i}`} x1="2" y1={2 + (i + 1) * u} x2={2 + w * u} y2={2 + (i + 1) * u} stroke={INK} strokeWidth="1" />)}
      </svg>
      <span className="font-display text-xl font-bold" style={{ color: INK }}>{label}</span>
    </div>
  );
}

function Jar({ label, width, level }: { label: string; width: number; level: number }) {
  const w = 34 + width * 26;
  const h = 130;
  const water = (level / 5) * (h - 14);
  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={w + 8} height={h + 6} aria-label={`${label} 그릇`}>
        <rect x="4" y={h + 2 - water} width={w} height={water} fill="#8EC9F0" />
        <path d={`M4 2 V${h + 2} H${w + 4} V2`} fill="none" stroke={INK} strokeWidth="4" />
      </svg>
      <span className="font-display text-xl font-bold" style={{ color: INK }}>{label}</span>
    </div>
  );
}

const SHAPES = new Set(["circle", "triangle", "square"]);
const SOLIDS = new Set(["box", "cylinder", "ball"]);

/** 선택지 값 → 화면 모양 (값은 그대로 서버로 간다) */
export function ChoiceView({ value }: { value: string }) {
  if (SHAPES.has(value)) return <ShapeIcon shape={value as ShapeKind} />;
  if (SOLIDS.has(value)) return <SolidIcon solid={value as SolidKind} />;
  if (value === "맞아") return <span>⭕ 맞아</span>;
  if (value === "틀려") return <span>❌ 틀려</span>;
  return <span>{value}</span>;
}



// ───────────────────────── 3단계 그림 (9-6) ─────────────────────────

function Blocks({ hundreds, tens, ones }: { hundreds: number; tens: number; ones: number }) {
  const c = 6; // 한 칸
  return (
    <div className="flex flex-wrap items-end justify-center gap-3 rounded-2xl bg-white p-3" aria-label={`백 모형 ${hundreds}개, 십 모형 ${tens}개, 일 모형 ${ones}개`}>
      {Array.from({ length: hundreds }, (_, i) => (
        <svg key={`h${i}`} width={c * 10 + 2} height={c * 10 + 2} aria-hidden>
          <rect x="1" y="1" width={c * 10} height={c * 10} fill="#FFE7A3" stroke={INK} strokeWidth="2" />
          {Array.from({ length: 9 }, (_, k) => (
            <g key={k} stroke="#C9971F" strokeWidth="0.8">
              <line x1={1 + (k + 1) * c} y1="1" x2={1 + (k + 1) * c} y2={1 + c * 10} />
              <line x1="1" y1={1 + (k + 1) * c} x2={1 + c * 10} y2={1 + (k + 1) * c} />
            </g>
          ))}
        </svg>
      ))}
      {tens > 0 && (
        <div className="flex items-end gap-1">
          {Array.from({ length: tens }, (_, i) => (
            <svg key={`t${i}`} width={c + 2} height={c * 10 + 2} aria-hidden>
              <rect x="1" y="1" width={c} height={c * 10} fill="#BFE3C0" stroke={INK} strokeWidth="1.5" />
              {Array.from({ length: 9 }, (_, k) => (
                <line key={k} x1="1" y1={1 + (k + 1) * c} x2={1 + c} y2={1 + (k + 1) * c} stroke="#5E9B60" strokeWidth="0.8" />
              ))}
            </svg>
          ))}
        </div>
      )}
      {ones > 0 && (
        <div className="flex max-w-[60px] flex-wrap items-end gap-1">
          {Array.from({ length: ones }, (_, i) => (
            <span key={`o${i}`} className="h-2.5 w-2.5 border border-[#263040] bg-[#CFE8FF]" />
          ))}
        </div>
      )}
    </div>
  );
}

function Ruler({ from, to, max }: { from: number; to: number; max: number }) {
  const u = 26;
  const x0 = 14;
  const w = max * u + x0 * 2;
  return (
    <div className="rounded-2xl bg-white p-3">
      <svg viewBox={`0 0 ${w} 96`} width={Math.min(w, 360)} aria-label="자와 띠">
        <rect x={x0 + from * u} y="8" width={(to - from) * u} height="22" rx="4" fill="#F59E8B" stroke={INK} strokeWidth="2" />
        <rect x="4" y="40" width={w - 8} height="50" rx="6" fill="#FFF3C4" stroke={INK} strokeWidth="2" />
        {Array.from({ length: max * 2 + 1 }, (_, k) => {
          const x = x0 + (k / 2) * u;
          const whole = k % 2 === 0;
          return (
            <g key={k}>
              <line x1={x} y1="40" x2={x} y2={whole ? 58 : 50} stroke={INK} strokeWidth={whole ? 2 : 1.2} />
              {whole && (
                <text x={x} y="80" textAnchor="middle" fontSize="15" fill={INK}>
                  {k / 2}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function Cubes({ front, back, mark }: { front: number[]; back: number[]; mark: { row: "front" | "back"; col: number; level: number } | null }) {
  const s = 34;
  const d = s / 2;
  const cols = Math.max(front.length, back.length);
  const top = Math.max(1, ...front, ...back);
  const W = cols * s + d + 8;
  const H = top * s + d + 8;
  const cubes: { r: number; c: number; z: number }[] = [];
  for (const r of [1, 0]) for (let z = 0; z < top; z++) for (let c = 0; c < cols; c++) if (((r === 0 ? front : back)[c] ?? 0) > z) cubes.push({ r, c, z });
  return (
    <div className="rounded-2xl bg-white p-3">
      <svg width={W} height={H} aria-label="쌓기나무">
        {cubes.map(({ r, c, z }) => {
          const x = 4 + c * s + r * d;
          const y = H - 4 - z * s - r * d; // 앞면 아래쪽
          const red = mark && (mark.row === "front" ? 0 : 1) === r && mark.col === c && mark.level === z;
          const fill = red ? "#EF6B6B" : "#F3D9A4";
          return (
            <g key={`${r}-${c}-${z}`} stroke={INK} strokeWidth="1.6" strokeLinejoin="round">
              <polygon points={`${x},${y} ${x + s},${y} ${x + s},${y - s} ${x},${y - s}`} fill={fill} />
              <polygon points={`${x},${y - s} ${x + s},${y - s} ${x + s + d},${y - s - d} ${x + d},${y - s - d}`} fill={red ? "#F59A9A" : "#FBEBC8"} />
              <polygon points={`${x + s},${y} ${x + s + d},${y - d} ${x + s + d},${y - s - d} ${x + s},${y - s}`} fill={red ? "#C94B4B" : "#D9B677"} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function OutlineIcon({ shape, rotation = 0, size = 100 }: { shape: OutlineKind; rotation?: number; size?: number }) {
  const p = { fill: "#FFE7A3", stroke: INK, strokeWidth: 4, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <g transform={`rotate(${rotation} 50 50)`}>
        {shape === "triangle" && <polygon points="50,12 90,84 10,84" {...p} />}
        {shape === "right_triangle" && <polygon points="16,16 16,84 84,84" {...p} />}
        {shape === "thin_triangle" && <polygon points="30,8 46,92 14,92" {...p} />}
        {shape === "square" && <rect x="16" y="16" width="68" height="68" {...p} />}
        {shape === "rectangle" && <rect x="6" y="30" width="88" height="40" {...p} />}
        {shape === "quad" && <polygon points="14,24 78,12 90,82 22,74" {...p} />}
        {shape === "parallelogram" && <polygon points="30,28 92,28 70,72 8,72" {...p} />}
        {shape === "circle" && <circle cx="50" cy="50" r="38" {...p} />}
        {shape === "ellipse" && <ellipse cx="50" cy="50" rx="44" ry="24" {...p} />}
        {shape === "open_triangle" && <polyline points="44,22 10,84 90,84 56,22" {...p} fill="none" />}
        {shape === "curved_triangle" && <path d="M50 12 Q80 40 90 84 L10 84 Z" {...p} />}
        {shape === "open_square" && <polyline points="60,16 16,16 16,84 84,84 84,40" {...p} fill="none" />}
        {shape === "pentagon" && <polygon points="50,10 90,40 75,88 25,88 10,40" {...p} />}
      </g>
    </svg>
  );
}

const TOKEN_FILL: Record<TokenColor, string> = { 빨강: "#EF6B6B", 파랑: "#5B9BEF", 노랑: "#F5C842" };

function Tokens({ items }: { items: { shape: ShapeKind; color: TokenColor; big: boolean }[] }) {
  return (
    <div className="flex max-w-[440px] flex-wrap items-center justify-center gap-2 rounded-2xl bg-white p-3">
      {items.map((t, i) => {
        const size = t.big ? 56 : 34;
        return (
          <svg key={i} viewBox="0 0 100 100" width={size} height={size} aria-label={`${t.big ? "큰" : "작은"} ${t.color} ${t.shape === "circle" ? "동그라미" : t.shape === "triangle" ? "세모" : "네모"}`}>
            <g fill={TOKEN_FILL[t.color]} stroke={INK} strokeWidth="5" strokeLinejoin="round">
              {t.shape === "circle" && <circle cx="50" cy="50" r="40" />}
              {t.shape === "square" && <rect x="12" y="12" width="76" height="76" />}
              {t.shape === "triangle" && <polygon points="50,8 92,88 8,88" />}
            </g>
          </svg>
        );
      })}
    </div>
  );
}

function EqualGroups({ thing, groups, each }: { thing: Thing; groups: number; each: number }) {
  return (
    <div className="flex max-w-[520px] flex-wrap justify-center gap-2">
      {Array.from({ length: groups }, (_, g) => (
        <div key={g} className="flex min-w-[64px] max-w-[110px] items-center justify-center rounded-2xl border-2 border-[var(--border)] bg-white p-1.5">
          <div className="flex flex-wrap justify-center gap-0.5">
            {Array.from({ length: each }, (_, i) => (
              <span key={i} className="text-[22px] leading-none">
                {EMOJI[thing]}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function DataTable({ rows, rowHead }: { rows: string[][]; rowHead: boolean }) {
  return (
    <table className="border-collapse overflow-hidden rounded-2xl bg-white text-[18px] text-[#263040]">
      <tbody>
        {rows.map((row, r) => (
          <tr key={r}>
            {row.map((cell, c) => {
              const head = r === 0 || (rowHead && c === 0);
              return (
                <td key={c} className={`min-w-[44px] border-2 border-[#C9CED6] px-2.5 py-1.5 text-center ${head ? "bg-[#FFF3C4] font-bold" : ""} ${cell === "?" ? "font-bold text-[#E25B45]" : ""}`}>
                  {cell}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function CircleGraph({ labels, counts, max }: { labels: string[]; counts: number[]; max: number }) {
  return (
    <div className="rounded-2xl bg-white p-3 text-[#263040]">
      <table className="border-collapse">
        <tbody>
          {Array.from({ length: max }, (_, k) => max - k).map((level) => (
            <tr key={level}>
              <td className="pr-1.5 text-right text-xs text-[#8A93A0]">{level}</td>
              {counts.map((n, i) => (
                <td key={i} className="h-8 w-12 border-2 border-[#C9CED6] text-center text-[20px] leading-none">
                  {n >= level ? "○" : ""}
                </td>
              ))}
            </tr>
          ))}
          <tr>
            <td />
            {labels.map((l, i) => (
              <td key={i} className="px-1 pt-1 text-center text-sm font-bold">
                {l}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

function Calendar({ month, start, days, mark }: { month: number; start: number; days: number; mark: number[] }) {
  const cells: (number | null)[] = [...Array(start).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return (
    <div className="rounded-2xl bg-white p-3 text-[#263040]">
      <div className="mb-1 text-center text-lg font-bold">{month}월</div>
      <div className="grid grid-cols-7 gap-0.5 text-center text-[15px]">
        {WEEK.map((w, i) => (
          <div key={w} className={`font-bold ${i === 0 ? "text-[#E25B45]" : i === 6 ? "text-[#4A7FD0]" : ""}`}>
            {w}
          </div>
        ))}
        {cells.map((d, i) => (
          <div key={i} className={`flex h-8 w-9 items-center justify-center rounded-full ${d !== null && mark.includes(d) ? "border-2 border-[#E25B45] font-bold" : ""} ${i % 7 === 0 ? "text-[#E25B45]" : ""}`}>
            {d ?? ""}
          </div>
        ))}
      </div>
    </div>
  );
}
