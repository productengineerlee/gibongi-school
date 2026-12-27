import { Rich } from "./Rich";
import type { El, Fig, Pt } from "@/lib/math/types";

/** 초등수학 그림. 색은 모두 사이트 색 변수를 써서 어두운 화면에서도 보인다. */
const C = { ink: "var(--ink)", soft: "var(--ink-soft)", faint: "var(--border)", a: "var(--prime)", b: "var(--redpen)", c: "var(--composite)" } as const;
const color = (s?: string) => (s && s in C ? C[s as keyof typeof C] : (s ?? C.ink));
const PALETTE = ["#4FA3A5", "#E8A33D", "#7E6BB5", "#D9695F", "#6BA368", "#8C9AAF"];
const FILL: Record<string, [string, number]> = { a: [C.a, 0.22], a2: [C.a, 0.36], a3: [C.a, 0.12], b: [C.b, 0.25], c: [C.c, 0.28], none: ["none", 0], bg: ["var(--surface)", 1] };
const MONO = "'IBM Plex Mono', 'Noto Sans KR', monospace";

function Svg({ w, h, max, children }: { w: number; h: number; max?: number; children: React.ReactNode }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full" style={{ maxWidth: max ?? w * 1.35 }} role="img" aria-label="문제 그림">
      {children}
    </svg>
  );
}
const T = ({ x, y, s, size = 13, fill = C.ink as string, bold = true }: { x: number; y: number; s: string | number; size?: number; fill?: string; bold?: boolean }) => (
  <text x={x} y={y} fontSize={size} fill={fill} fontWeight={bold ? 700 : 400} textAnchor="middle" dominantBaseline="central">
    {s}
  </text>
);
const polar = (c: Pt, r: number, deg: number): Pt => [c[0] + r * Math.cos((deg * Math.PI) / 180), c[1] - r * Math.sin((deg * Math.PI) / 180)];
const wedge = (c: Pt, r: number, a: number, b: number) => {
  const [p, q] = [polar(c, r, a), polar(c, r, b)];
  return `M${c[0]},${c[1]} L${p[0]},${p[1]} A${r},${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 0 : 1} ${q[0]},${q[1]} Z`;
};

function Shape({ e }: { e: El }) {
  switch (e.t) {
    case "poly": {
      const [fill, op] = FILL[e.fill ?? "a"] ?? [e.fill!, 1];
      return <polygon points={e.p.map((q) => q.join(",")).join(" ")} fill={fill} fillOpacity={op} stroke={color(e.stroke)} strokeWidth={2} strokeLinejoin="round" strokeDasharray={e.dash ? "5 4" : undefined} />;
    }
    case "line": {
      const deg = Math.atan2(e.b[1] - e.a[1], e.b[0] - e.a[0]);
      const head = (p: Pt, d: number) => {
        const q = (o: number): Pt => [p[0] - 9 * Math.cos(d + o), p[1] - 9 * Math.sin(d + o)];
        return <polygon points={[p, q(0.42), q(-0.42)].map((x) => x.join(",")).join(" ")} fill={color(e.color)} />;
      };
      return (
        <g>
          <line x1={e.a[0]} y1={e.a[1]} x2={e.b[0]} y2={e.b[1]} stroke={color(e.color)} strokeWidth={e.w ?? 2} strokeLinecap="round" strokeDasharray={e.dash ? "5 5" : undefined} />
          {e.arrow && head(e.b, deg)}
          {e.arrow === "both" && head(e.a, deg + Math.PI)}
        </g>
      );
    }
    case "circ": {
      const [fill, op] = FILL[e.fill ?? "none"] ?? [e.fill!, 1];
      return <circle cx={e.c[0]} cy={e.c[1]} r={e.r} fill={fill} fillOpacity={op} stroke={C.ink} strokeWidth={2} strokeDasharray={e.dash ? "5 4" : undefined} />;
    }
    case "ell": {
      if (e.half) {
        const [l, r] = [e.c[0] - e.rx, e.c[0] + e.rx];
        return <path d={`M${l},${e.c[1]} A${e.rx},${e.ry} 0 0 ${e.half === "front" ? 0 : 1} ${r},${e.c[1]}`} fill="none" stroke={C.ink} strokeWidth={2} strokeDasharray={e.half === "back" ? "5 4" : undefined} />;
      }
      const [fill, op] = FILL[e.fill ?? "none"] ?? [e.fill!, 1];
      return <ellipse cx={e.c[0]} cy={e.c[1]} rx={e.rx} ry={e.ry} fill={fill} fillOpacity={op} stroke={C.ink} strokeWidth={2} />;
    }
    case "txt":
      return <T x={e.at[0]} y={e.at[1]} s={e.s} size={e.size ?? 14} fill={color(e.color)} />;
    case "dot":
      return <circle cx={e.at[0]} cy={e.at[1]} r={4} fill={color(e.color)} />;
    case "arc": {
      if (e.wedge) return <path d={wedge(e.at, e.r, e.from, e.to)} fill={C.a} fillOpacity={0.08} stroke={C.soft} strokeWidth={1} />;
      const [p, q] = [polar(e.at, e.r, e.from), polar(e.at, e.r, e.to)];
      return <path d={`M${p[0]},${p[1]} A${e.r},${e.r} 0 ${e.to - e.from > 180 ? 1 : 0} 0 ${q[0]},${q[1]}`} fill="none" stroke={color(e.color)} strokeWidth={2.5} />;
    }
  }
}

function Bars({ rows }: { rows: { n: number; d: number; label?: string }[] }) {
  const wholes = Math.max(...rows.map((r) => Math.max(1, Math.ceil(r.n / r.d))));
  const labeled = rows.some((r) => r.label);
  const L = labeled ? 58 : 4;
  const W = wholes > 2 ? 130 : wholes === 2 ? 170 : 280;
  const gap = 10;
  return (
    <Svg w={L + wholes * (W + gap)} h={rows.length * 44 + 4} max={520}>
      {rows.map((r, i) => {
        const y = 4 + i * 44;
        const n = Math.max(1, Math.ceil(r.n / r.d));
        return (
          <g key={i}>
            {r.label && <text x={0} y={y + 17} fontSize={13} fontWeight={700} fill={C.ink} dominantBaseline="central">{r.label}</text>}
            {Array.from({ length: n }, (_, w) =>
              Array.from({ length: r.d }, (_, c) => (
                <rect key={`${w}-${c}`} x={L + w * (W + gap) + (c * W) / r.d} y={y} width={W / r.d} height={34} fill={w * r.d + c < r.n ? PALETTE[i % 2] : "var(--surface)"} stroke={C.ink} strokeWidth={1.4} />
              )),
            )}
          </g>
        );
      })}
    </Svg>
  );
}

function Pies({ items }: { items: { n: number; d: number }[] }) {
  const all = items.flatMap((it, k) => Array.from({ length: Math.max(1, Math.ceil(it.n / it.d)) }, (_, w) => ({ d: it.d, n: Math.max(0, Math.min(it.d, it.n - w * it.d)), k })));
  return (
    <Svg w={all.length * 112} h={112} max={Math.min(520, all.length * 140)}>
      {all.map((p, i) => {
        const c: Pt = [56 + i * 112, 56];
        return (
          <g key={i}>
            <circle cx={c[0]} cy={c[1]} r={48} fill={p.d === 1 && p.n ? PALETTE[p.k % 2] : "var(--surface)"} stroke={C.ink} strokeWidth={2} />
            {p.d > 1 && Array.from({ length: p.d }, (_, s) => <path key={s} d={wedge(c, 48, 90 - (360 / p.d) * s, 90 - (360 / p.d) * (s + 1))} fill={s < p.n ? PALETTE[p.k % 2] : "transparent"} stroke={C.ink} strokeWidth={1.5} />)}
          </g>
        );
      })}
    </Svg>
  );
}

function NumLine({ fig }: { fig: Extract<Fig, { k: "line" }> }) {
  const [x0, x1] = [24, 356];
  const X = (p: number) => x0 + (x1 - x0) * p;
  return (
    <Svg w={380} h={84} max={560}>
      <line x1={x0 - 12} y1={46} x2={x1 + 12} y2={46} stroke={C.ink} strokeWidth={2} />
      {fig.range && <line x1={X(fig.range[0])} y1={46} x2={X(fig.range[1])} y2={46} stroke={C.b} strokeWidth={6} strokeOpacity={0.6} />}
      {Array.from({ length: fig.div + 1 }, (_, i) => {
        const s = fig.labels[i];
        return (
          <g key={i}>
            <line x1={X(i / fig.div)} y1={s ? 37 : 41} x2={X(i / fig.div)} y2={s ? 55 : 51} stroke={C.ink} strokeWidth={s ? 2 : 1.2} />
            {s && <T x={X(i / fig.div)} y={70} s={s} size={12} />}
          </g>
        );
      })}
      {fig.marks?.map((m, i) => (
        <g key={i}>
          <circle cx={X(m.at)} cy={46} r={6} fill={m.open ? "var(--surface)" : C.b} stroke={C.b} strokeWidth={2.5} />
          {m.s && <T x={X(m.at)} y={24} s={m.s} size={14} fill={C.b} />}
        </g>
      ))}
    </Svg>
  );
}

function Table({ rows, head = "row" }: { rows: string[][]; head?: "row" | "col" | "both" }) {
  return (
    <div className="max-w-full overflow-x-auto">
      <table className="border-collapse text-[15px]">
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, k) => {
                const h = (i === 0 && head !== "col") || (k === 0 && head !== "row");
                return (
                  <td key={k} className={`border border-[var(--border)] px-3 py-2 text-center ${h ? "bg-[var(--surface-soft)] font-bold text-[var(--ink)]" : "bg-[var(--surface)] text-[var(--ink)]"} ${c === "?" ? "font-bold text-[var(--redpen)]" : ""}`}>
                    <Rich>{c}</Rich>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Blocks({ h, t, o }: { h: number; t: number; o: number }) {
  const s = 5;
  let x = 4;
  const els: React.ReactNode[] = [];
  const cell = (cx: number, cy: number, w: number, k: number, fill: string, key: string) => {
    els.push(<rect key={key} x={cx} y={cy} width={w * s} height={k * s} fill={fill} fillOpacity={0.75} stroke="none" />);
    for (let i = 0; i <= w; i++) els.push(<line key={`${key}v${i}`} x1={cx + i * s} y1={cy} x2={cx + i * s} y2={cy + k * s} stroke="var(--surface)" strokeWidth={0.7} />);
    for (let i = 0; i <= k; i++) els.push(<line key={`${key}h${i}`} x1={cx} y1={cy + i * s} x2={cx + w * s} y2={cy + i * s} stroke="var(--surface)" strokeWidth={0.7} />);
  };
  for (let i = 0; i < h; i++) {
    cell(4 + (i % 5) * 56, 4 + Math.floor(i / 5) * 56, 10, 10, PALETTE[2], `h${i}`);
  }
  x += Math.min(h, 5) * 56 + (h ? 8 : 0);
  for (let i = 0; i < t; i++) {
    cell(x + i * 9, 4, 1, 10, PALETTE[0], `t${i}`);
  }
  x += t * 9 + (t ? 12 : 0);
  for (let i = 0; i < o; i++) {
    cell(x + Math.floor(i / 5) * 10, 4 + (i % 5) * 10, 1, 1, PALETTE[1], `o${i}`);
  }
  x += Math.ceil(o / 5) * 10;
  return (
    <Svg w={x + 6} h={h > 5 ? 116 : 60} max={Math.min(520, x * 1.7)}>
      {els}
    </Svg>
  );
}

function Cubes({ map }: { map: number[][] }) {
  const s = 26;
  const [dx, dy] = [s * 0.5, s * 0.38];
  const R = map.length;
  const Cn = Math.max(...map.map((r) => r.length));
  const top = Math.max(...map.flat());
  const w = Cn * s + R * dx + 16;
  const h = top * s + R * dy + 16;
  const els: React.ReactNode[] = [];
  map.forEach((r, i) => {
    // i = 0이 맨 뒤 줄. 뒤에서 앞으로, 아래에서 위로 그린다. 옆면(오른쪽)이 보인다.
    for (let c = 0; c < r.length; c++)
      for (let z = 0; z < r[c]; z++) {
        const back = R - 1 - i;
        const x = 6 + c * s + back * dx;
        const y = h - 8 - (z + 1) * s - back * dy;
        const P = (...p: Pt[]) => p.map((q) => q.join(",")).join(" ");
        els.push(
          <g key={`${i}-${c}-${z}`} stroke={"#1C2A3A"} strokeWidth={1.2} strokeLinejoin="round">
            <polygon points={P([x, y], [x + s, y], [x + s, y + s], [x, y + s])} fill="#8CCFC9" />
            <polygon points={P([x, y], [x + dx, y - dy], [x + s + dx, y - dy], [x + s, y])} fill="#C9EBE7" />
            <polygon points={P([x + s, y], [x + s + dx, y - dy], [x + s + dx, y - dy + s], [x + s, y + s])} fill="#5CAFA8" />
          </g>,
        );
      }
  });
  return (
    <Svg w={w} h={h} max={w * 1.6}>
      {els}
    </Svg>
  );
}

function Chart({ fig }: { fig: Extract<Fig, { k: "chart" }> }) {
  const { labels, values, step, max, unit, min = 0 } = fig;
  const [L, B, W, H] = [46, 34, 52 * labels.length, 150];
  const Y = (v: number) => 22 + H - ((v - min) / (max - min)) * H;
  const X = (i: number) => L + 26 + i * 52;
  const lines = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step);
  // 눈금 숫자는 겹치지 않게 다섯 칸마다(칸이 적으면 모두) 쓴다
  const every = lines.length > 7 ? 5 : 1;
  return (
    <Svg w={L + W + 8} h={H + B + 24} max={(L + W) * 1.6}>
      <text x={2} y={10} fontSize={11} fill={C.soft}>({unit})</text>
      {min > 0 && <path d={`M${L - 6},${Y(min) + 8} q4,-5 8,0 t8,0`} fill="none" stroke={C.b} strokeWidth={2} />}
      {lines.map((v, i) => (
        <g key={i}>
          <line x1={L} x2={L + W} y1={Y(v)} y2={Y(v)} stroke={C.faint} strokeWidth={i % every === 0 ? 1.6 : 0.8} />
          {i % every === 0 && <text x={L - 6} y={Y(v)} fontSize={11} fill={C.ink} textAnchor="end" dominantBaseline="central">{v}</text>}
        </g>
      ))}
      {fig.type === "bar" && values.map((v, i) => i !== fig.hide && <rect key={i} x={X(i) - 13} y={Y(v)} width={26} height={Y(min) - Y(v)} fill={PALETTE[0]} />)}
      {fig.type === "line" && (
        <>
          <polyline points={values.map((v, i) => `${X(i)},${Y(v)}`).join(" ")} fill="none" stroke={C.a} strokeWidth={2.5} />
          {values.map((v, i) => <circle key={i} cx={X(i)} cy={Y(v)} r={4} fill={C.b} />)}
        </>
      )}
      <line x1={L} x2={L + W} y1={Y(min)} y2={Y(min)} stroke={C.ink} strokeWidth={2} />
      <line x1={L} x2={L} y1={16} y2={Y(min)} stroke={C.ink} strokeWidth={2} />
      {labels.map((s, i) => <T key={i} x={X(i)} y={H + 38} s={s} size={12} />)}
    </Svg>
  );
}

function Parts({ fig }: { fig: Extract<Fig, { k: "band" | "ring" }> }) {
  const sum = fig.parts.reduce((s, p) => s + p[1], 0);
  const starts = fig.parts.map((_, i) => fig.parts.slice(0, i).reduce((s, p) => s + p[1], 0) / sum);
  const label = (i: number) => `${fig.parts[i][1]}%`;
  const legend = (
    <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-[var(--ink)]">
      {fig.parts.map(([s], i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm" style={{ background: PALETTE[i % PALETTE.length] }} />
          {s} {i === fig.hide ? "(?)" : `(${label(i)})`}
        </span>
      ))}
    </div>
  );
  return (
    <div className="flex w-full flex-col items-center gap-3">
      {fig.k === "band" ? (
        <Svg w={400} h={64} max={560}>
          {Array.from({ length: 11 }, (_, i) => <T key={i} x={10 + i * 38} y={8} s={i * 10} size={9} fill={C.soft} bold={false} />)}
          {fig.parts.map((p, i) => (
            <g key={i}>
              <rect x={10 + starts[i] * 380} y={18} width={(p[1] / sum) * 380} height={40} fill={PALETTE[i % PALETTE.length]} stroke="var(--surface)" strokeWidth={1.5} />
              <T x={10 + (starts[i] + p[1] / sum / 2) * 380} y={38} s={i === fig.hide ? "?" : p[0]} size={p[1] < 12 ? 10 : 13} fill="#fff" />
            </g>
          ))}
        </Svg>
      ) : (
        <Svg w={180} h={180} max={230}>
          {fig.parts.map((p, i) => {
            const m = polar([90, 90], 54, 90 - 360 * (starts[i] + p[1] / sum / 2));
            return (
              <g key={i}>
                <path d={wedge([90, 90], 84, 90 - 360 * starts[i], 90 - 360 * (starts[i] + p[1] / sum))} fill={PALETTE[i % PALETTE.length]} stroke="var(--surface)" strokeWidth={1.5} />
                <T x={m[0]} y={m[1]} s={i === fig.hide ? "?" : p[0]} size={12} fill="#fff" />
              </g>
            );
          })}
        </Svg>
      )}
      {legend}
    </div>
  );
}

function Clock({ h, m, s }: { h: number; m: number; s?: number }) {
  const c: Pt = [80, 80];
  const hand = (deg: number, len: number, w: number, col: string) => {
    const p = polar(c, len, 90 - deg);
    return <line x1={c[0]} y1={c[1]} x2={p[0]} y2={p[1]} stroke={col} strokeWidth={w} strokeLinecap="round" />;
  };
  return (
    <Svg w={160} h={160} max={210}>
      <circle cx={80} cy={80} r={74} fill="var(--surface)" stroke={C.ink} strokeWidth={3} />
      {Array.from({ length: 60 }, (_, i) => {
        const [p, q] = [polar(c, 72, i * 6), polar(c, i % 5 ? 69 : 65, i * 6)];
        return <line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={C.ink} strokeWidth={i % 5 ? 0.8 : 2} />;
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const p = polar(c, 55, 60 - i * 30);
        return <T key={i} x={p[0]} y={p[1]} s={i + 1} size={13} />;
      })}
      {hand((h % 12) * 30 + m / 2, 34, 5, C.ink)}
      {hand(m * 6 + (s ?? 0) / 10, 50, 3.5, C.ink)}
      {s !== undefined && hand(s * 6, 60, 1.6, C.b)}
      <circle cx={80} cy={80} r={4} fill={C.ink} />
    </Svg>
  );
}

export function MathFig({ fig }: { fig: Fig }) {
  switch (fig.k) {
    case "bars":
      return <Bars rows={fig.rows} />;
    case "pie":
      return <Pies items={fig.items} />;
    case "line":
      return <NumLine fig={fig} />;
    case "table":
      return <Table rows={fig.rows} head={fig.head} />;
    case "col":
      return (
        <div className="w-fit rounded-xl bg-[var(--surface-soft)] px-6 py-4 text-right text-[22px] leading-[1.45] text-[var(--ink)]" style={{ fontFamily: MONO, letterSpacing: "0.12em", whiteSpace: "pre" }}>
          {fig.rows.map((r, i) => (r === "-" ? <hr key={i} className="my-1 border-t-2 border-[var(--ink)]" /> : <div key={i}>{r}</div>))}
        </div>
      );
    case "blocks":
      return <Blocks h={fig.h} t={fig.t} o={fig.o} />;
    case "groups":
      return (
        <div className="flex max-w-full flex-wrap justify-center gap-2.5">
          {Array.from({ length: fig.n }, (_, i) => (
            <span key={i} className="flex max-w-[132px] flex-wrap justify-center rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xl leading-7">
              {Array.from({ length: fig.each }, (_, k) => <span key={k}>{fig.e}</span>)}
            </span>
          ))}
          {!!fig.rest && <span className="rounded-2xl border-2 border-dashed border-[var(--redpen)] px-2 py-1.5 text-xl leading-7">{fig.e.repeat(fig.rest)}</span>}
        </div>
      );
    case "cells": {
      const s = Math.min(26, 300 / fig.cols, 220 / fig.rows);
      const [w, h] = [fig.cols * s, fig.rows * s];
      return (
        <Svg w={w + 6} h={h + 6} max={(w + 6) * 1.4}>
          {Array.from({ length: fig.rows }, (_, y) =>
            Array.from({ length: fig.cols }, (_, x) => {
              const on = fig.area ? x < fig.area[0] && y < fig.area[1] : y * fig.cols + x < fig.on;
              const part = (fig.splitCol !== undefined && x >= fig.splitCol ? 1 : 0) + (fig.splitRow !== undefined && y >= fig.splitRow ? 2 : 0);
              const half = fig.area && !on && (x < fig.area[0] || y < fig.area[1]);
              return <rect key={`${x}-${y}`} x={3 + x * s} y={3 + y * s} width={s} height={s} fill={on ? PALETTE[part] : half ? PALETTE[0] : "var(--surface)"} fillOpacity={half ? 0.2 : 0.85} stroke={C.soft} strokeWidth={0.8} />;
            }),
          )}
          <rect x={3} y={3} width={w} height={h} fill="none" stroke={C.ink} strokeWidth={2} />
        </Svg>
      );
    }
    case "chart":
      return <Chart fig={fig} />;
    case "picto":
      return (
        <div className="flex flex-col items-center gap-2">
          <table className="border-collapse text-[15px] text-[var(--ink)]">
            <tbody>
              {fig.rows.map(([s, a, b]) => (
                <tr key={s}>
                  <td className="border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-1.5 font-bold">{s}</td>
                  <td className="min-w-[210px] border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5">
                    <span className="text-[28px] leading-none">{fig.big.split(" ")[0].repeat(a)}</span>
                    <span className="text-[15px] leading-none">{fig.small.split(" ")[0].repeat(b)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="text-sm text-[var(--ink-soft)]">
            <span className="text-[26px]">{fig.big.split(" ")[0]}</span> {fig.big.split(" ").slice(1).join(" ")} <span className="ml-3 text-[15px]">{fig.small.split(" ")[0]}</span> {fig.small.split(" ").slice(1).join(" ")}
          </div>
        </div>
      );
    case "band":
    case "ring":
      return <Parts fig={fig} />;
    case "clock":
      return <Clock h={fig.h} m={fig.m} s={fig.s} />;
    case "cubes":
      return <Cubes map={fig.map} />;
    case "draw":
      return (
        <Svg w={fig.w} h={fig.h}>
          {fig.els.map((e, i) => (
            <Shape key={i} e={e} />
          ))}
        </Svg>
      );
    case "row":
      return (
        <div className="flex w-full flex-wrap items-center justify-center gap-4">
          {fig.figs.map((x, i) => (
            <div key={i} className="flex min-w-[120px] max-w-full flex-1 justify-center">
              <MathFig fig={x} />
            </div>
          ))}
        </div>
      );
  }
}
