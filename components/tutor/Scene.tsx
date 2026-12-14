"use client";

import { useState } from "react";
import type { Scene as SceneData, ShapeKind, SolidKind, Thing } from "@/lib/tutor/diagnosis";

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

export function Scene({ scene, onTaps }: { scene: SceneData; onTaps?: (n: number) => void }) {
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


