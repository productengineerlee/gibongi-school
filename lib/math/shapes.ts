import type { El, Fig, Pt } from "./types";

/** 도형 그림 만들기. 좌표는 화면처럼 아래로 갈수록 y가 커진다. */
const RAD = Math.PI / 180;
export const at = (c: Pt, r: number, deg: number): Pt => [c[0] + r * Math.cos(deg * RAD), c[1] - r * Math.sin(deg * RAD)];
const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

export const draw = (w: number, h: number, ...els: (El | El[])[]): Fig => ({ k: "draw", w, h, els: els.flat() });
export const txt = (x: number, y: number, s: string | number, size?: number, color?: string): El => ({ t: "txt", at: [x, y], s: String(s), size, color });
export const line = (a: Pt, b: Pt, o: { dash?: boolean; color?: string; arrow?: "end" | "both"; w?: number } = {}): El => ({ t: "line", a, b, ...o });
export const dot = (x: number, y: number, color?: string): El => ({ t: "dot", at: [x, y], color });
export const poly = (p: Pt[], fill = "a", dash = false): El => ({ t: "poly", p, fill, dash });

/** 직각 표시: 꼭짓점 v에서 두 방향(도) */
export function right(v: Pt, d1: number, d2: number, s = 12): El[] {
  const a = at(v, s, d1);
  const b = at(v, s, d2);
  const c: Pt = [a[0] + b[0] - v[0], a[1] + b[1] - v[1]];
  return [line(a, c, { w: 1.5 }), line(b, c, { w: 1.5 })];
}

/** 변에 길이 글자 붙이기 (도형 바깥쪽) */
export function sideLabels(p: Pt[], labels: (string | null)[], off = 16): El[] {
  const c: Pt = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  return labels.flatMap((s, i) => {
    if (!s) return [];
    const m = mid(p[i], p[(i + 1) % p.length]);
    const a = p[i];
    const b = p[(i + 1) % p.length];
    let n: Pt = [-(b[1] - a[1]), b[0] - a[0]];
    const len = Math.hypot(n[0], n[1]) || 1;
    n = [n[0] / len, n[1] / len];
    if (n[0] * (m[0] - c[0]) + n[1] * (m[1] - c[1]) < 0) n = [-n[0], -n[1]];
    const wide = off + Math.abs(n[0]) * s.length * 3.2;
    return [txt(m[0] + n[0] * wide, m[1] + n[1] * wide, s)];
  });
}

/** 각 하나. deg도, rot만큼 돌려서. 각도기를 겹쳐 그릴 수 있다 */
export function angle(deg: number, o: { rot?: number; protractor?: boolean; label?: string; names?: [string, string, string] } = {}): Fig {
  const v: Pt = [150, 140];
  const rot = o.rot ?? 0;
  const els: El[] = [];
  if (o.protractor) {
    els.push({ t: "arc", at: v, r: 105, from: 0, to: 180, color: "faint", wedge: true });
    for (let d = 0; d <= 180; d += 10) {
      els.push(line(at(v, 105, d), at(v, d % 30 === 0 ? 92 : 98, d), { w: 1, color: "soft" }));
      if (d % 30 === 0) els.push(txt(...at(v, 81, d), d, 10, "soft"));
    }
  }
  els.push(line(v, at(v, 125, rot), { w: 3 }), line(v, at(v, 125, rot + deg), { w: 3 }), { t: "arc", at: v, r: 26, from: rot, to: rot + deg, color: "b" });
  if (o.label) els.push(txt(...at(v, 46, rot + deg / 2), o.label));
  if (o.names) {
    const [a, b, c] = o.names;
    els.push(txt(...at(v, 138, rot + deg), a), txt(v[0], v[1] + 16, b), txt(...at(v, 138, rot), c));
  }
  els.push(dot(...v));
  return draw(300, 165, els);
}

/** 두 밑각으로 삼각형 만들기 (밑변이 아래) */
export function triPts(A: number, B: number, w = 180, x = 50, y = 140): Pt[] {
  const a = Math.tan(A * RAD);
  const b = Math.tan(B * RAD);
  const h = A === 90 ? w * b : B === 90 ? w * a : (w * a * b) / (a + b);
  const px = A === 90 ? x : x + h / a;
  return fit([[x, y], [x + w, y], [px, y - h]], 280, 150, 26);
}
/** 점들을 상자 안에 맞춘다 */
export function fit(p: Pt[], w: number, h: number, pad: number): Pt[] {
  const xs = p.map((q) => q[0]);
  const ys = p.map((q) => q[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min((w - 2 * pad) / (x1 - x0), (h - 2 * pad) / (y1 - y0));
  const ox = (w - k * (x1 - x0)) / 2;
  const oy = (h - k * (y1 - y0)) / 2;
  return p.map(([x, y]) => [ox + (x - x0) * k, oy + (y - y0) * k]);
}

/** 각도를 적은 삼각형 */
export function tri(A: number, B: number, o: { angles?: [string?, string?, string?]; sides?: [string?, string?, string?]; rot?: number; mark?: boolean } = {}): Fig {
  let p = triPts(A, B);
  if (o.rot) {
    const c: Pt = [140, 75];
    const [cs, sn] = [Math.cos(o.rot * RAD), Math.sin(o.rot * RAD)];
    p = fit(p.map(([x, y]) => [c[0] + (x - c[0]) * cs - (y - c[1]) * sn, c[1] + (x - c[0]) * sn + (y - c[1]) * cs]), 280, 150, 26);
  }
  const els: El[] = [poly(p)];
  const C = 180 - A - B;
  [A, B, C].forEach((deg, i) => {
    if (deg === 90 && o.mark !== false) {
      const d = (q: Pt) => Math.atan2(p[i][1] - q[1], q[0] - p[i][0]) / RAD;
      els.push(...right(p[i], d(p[(i + 1) % 3]), d(p[(i + 2) % 3])));
    }
    const s = o.angles?.[i];
    if (s) els.push(txt(...inner(p, i, 30), s, 13));
  });
  if (o.sides) els.push(...sideLabels(p, o.sides.map((s) => s ?? null)));
  return draw(280, 150, els);
}
/** 꼭짓점 i에서 도형 안쪽으로 d만큼 들어간 점 */
export function inner(p: Pt[], i: number, d: number): Pt {
  const c: Pt = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  const v: Pt = [c[0] - p[i][0], c[1] - p[i][1]];
  const l = Math.hypot(...v) || 1;
  const m = Math.min(d, l * 0.75);
  return [p[i][0] + (v[0] / l) * m, p[i][1] + (v[1] / l) * m];
}

/** 직사각형 (비율을 맞춰 그린다) */
export function rect(w: number, h: number, wl?: string, hl?: string): Fig {
  const k = Math.min(200 / w, 110 / h);
  const [W, H] = [w * k, h * k];
  const x = 150 - W / 2;
  const y = 72 - H / 2;
  const p: Pt[] = [[x, y], [x + W, y], [x + W, y + H], [x, y + H]];
  return draw(300, 160, poly(p), right([x, y + H], 0, 90, 10), wl ? txt(150, y + H + 16, wl) : [], hl ? txt(x + W + 8 + hl.length * 4, 72, hl) : []);
}

/** 사각형 종류 그림 */
export const QUADS: Record<string, Pt[]> = {
  정사각형: [[70, 20], [190, 20], [190, 140], [70, 140]],
  직사각형: [[40, 40], [220, 40], [220, 130], [40, 130]],
  마름모: [[130, 15], [215, 80], [130, 145], [45, 80]],
  평행사변형: [[80, 35], [235, 35], [180, 130], [25, 130]],
  사다리꼴: [[90, 35], [170, 35], [230, 130], [35, 130]],
  사각형: [[60, 25], [200, 55], [225, 135], [30, 115]],
};
export const quad = (name: string): Fig => draw(260, 160, poly(QUADS[name]), name === "정사각형" || name === "직사각형" ? right(QUADS[name][3], 0, 90) : []);

/** 평행사변형: 밑변, 높이 */
export function para(b: string, h: string, side?: string): Fig {
  const p: Pt[] = [[90, 25], [250, 25], [200, 115], [40, 115]];
  return draw(300, 145, poly(p), line([90, 25], [90, 115], { dash: true }), right([90, 115], 0, 90, 10), txt(104 + h.length * 3, 72, h), txt(120, 132, b), side ? txt(236 + side.length * 4, 76, side) : []);
}
/** 삼각형: 밑변, 높이 */
export const triBH = (b: string, h: string): Fig => draw(300, 150, poly([[40, 120], [240, 120], [110, 20]]), line([110, 20], [110, 120], { dash: true }), right([110, 120], 0, 90, 10), txt(124 + h.length * 3, 80, h), txt(140, 137, b));
/** 사다리꼴: 윗변, 아랫변, 높이 */
export const trap = (a: string, b: string, h: string): Fig =>
  draw(300, 160, poly([[95, 30], [190, 30], [255, 125], [45, 125]]), line([95, 30], [95, 125], { dash: true }), right([95, 125], 0, 90, 10), txt(142, 16, a), txt(150, 143, b), txt(110 + h.length * 3, 82, h));
/** 마름모: 두 대각선 */
export const rhom = (a: string, b: string): Fig =>
  draw(300, 160, poly([[150, 15], [260, 80], [150, 145], [40, 80]]), line([40, 80], [260, 80], { dash: true, color: "b" }), line([150, 15], [150, 145], { dash: true, color: "c" }), txt(90, 68, a, 13, "b"), txt(158 + b.length * 4, 50, b, 13, "c"));

/** 정n각형 꼭짓점 */
export const ngonPts = (n: number, c: Pt, r: number, rot = 90): Pt[] => Array.from({ length: n }, (_, i) => at(c, r, rot + (360 / n) * i));
export const POLY_NAME = ["", "", "", "삼각형", "사각형", "오각형", "육각형", "칠각형", "팔각형", "구각형", "십각형"];

/** 직육면체 겨냥도 */
export function box(a: string, b: string, c: string, hidden = true): Fig {
  const [x, y, w, h, d] = [60, 55, 130, 80, 40];
  const F: Pt[] = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const up = (p: Pt): Pt => [p[0] + d, p[1] - d * 0.8];
  return draw(
    290, 170,
    poly(F), poly([F[0], up(F[0]), up(F[1]), F[1]], "a2"), poly([F[1], up(F[1]), up(F[2]), F[2]], "a3"),
    hidden ? [line(F[3], up(F[3]), { dash: true, w: 1.5 }), line(up(F[3]), up(F[0]), { dash: true, w: 1.5 }), line(up(F[3]), up(F[2]), { dash: true, w: 1.5 })] : [],
    txt(x + w / 2, y + h + 16, a), txt(x + w + d / 2 + 12 + b.length * 3, y + h - 6, b), txt(x + w + d + 8 + c.length * 4, y + h / 2 - 20, c),
  );
}

/** 각기둥, 각뿔 */
export function prism(n: number, pyramid = false): Fig {
  const c1: Pt = [130, 125];
  const c0: Pt = [130, 40];
  const flat = (c: Pt): Pt[] => ngonPts(n, [0, 0], 70, n === 4 ? 60 : 100).map(([x, y]) => [c[0] + x, c[1] + y * 0.36]);
  const B = flat(c1);
  if (pyramid) {
    const top: Pt = [130, 18];
    // 뒤쪽 꼭짓점(y가 작은 점)에 닿은 모서리는 점선. 양 끝 점은 앞에서도 보인다.
    const xs = B.map((p) => p[0]);
    const back = B.map((p) => p[1] < c1[1] - 1 && p[0] !== Math.min(...xs) && p[0] !== Math.max(...xs));
    return draw(260, 170, B.map((p, i) => line(p, B[(i + 1) % n], { dash: back[i] || back[(i + 1) % n], w: 2 })), B.map((p, i) => line(top, p, { dash: back[i], w: 2 })), dot(...top));
  }
  const T = flat(c0);
  const xs = B.map((p) => p[0]);
  const back = B.map((p) => p[1] < c1[1] - 1 && p[0] !== Math.min(...xs) && p[0] !== Math.max(...xs));
  return draw(260, 170, poly(T, "a2"), B.map((p, i) => line(p, B[(i + 1) % n], { dash: back[i] || back[(i + 1) % n], w: 2 })), B.map((p, i) => line(T[i], p, { dash: back[i], w: 2 })));
}

export const cylinder = (r?: string, h?: string): Fig =>
  draw(260, 170, { t: "ell", c: [120, 130], rx: 60, ry: 18, half: "back" }, { t: "ell", c: [120, 130], rx: 60, ry: 18, half: "front" }, { t: "ell", c: [120, 35], rx: 60, ry: 18, fill: "a2" }, line([60, 35], [60, 130]), line([180, 35], [180, 130]), r ? [line([120, 35], [180, 35], { color: "b" }), dot(120, 35), txt(148, 25, r, 12, "b")] : [], h ? txt(192 + h.length * 4, 84, h) : []);
export const cone = (r?: string, l?: string, h?: string): Fig =>
  draw(260, 170, { t: "ell", c: [120, 135], rx: 65, ry: 18, half: "back" }, { t: "ell", c: [120, 135], rx: 65, ry: 18, half: "front" }, line([55, 135], [120, 15]), line([185, 135], [120, 15]), dot(120, 15), h ? [line([120, 15], [120, 135], { dash: true, color: "c" }), txt(113 - h.length * 3, 114, h, 11, "c")] : [], r ? [line([120, 135], [185, 135], { color: "b", dash: true }), txt(150, 126, r, 12, "b")] : [], l ? txt(164 + l.length * 4, 66, l) : []);
export const sphere = (r?: string): Fig =>
  draw(260, 170, { t: "circ", c: [130, 85], r: 65, fill: "a" }, { t: "ell", c: [130, 85], rx: 65, ry: 18, half: "back" }, { t: "ell", c: [130, 85], rx: 65, ry: 18, half: "front" }, dot(130, 85), r ? [line([130, 85], [195, 85], { color: "b" }), txt(162, 77, r, 11, "b")] : []);

export const circle = (o: { r?: string; d?: string; names?: boolean } = {}): Fig =>
  draw(260, 170, { t: "circ", c: [130, 85], r: 68, fill: "a" }, o.d ? [line([62, 85], [198, 85], { color: "c", w: 2.5 }), txt(100, 73, o.d, 13, "c")] : [], o.r ? [line([130, 85], at([130, 85], 68, 50), { color: "b", w: 2.5 }), txt(136, 50, o.r, 13, "b")] : [], dot(130, 85), o.names ? txt(130, 101, "중심", 12) : []);

/** 모눈 위 도형. cells = 색칠한 칸 [열, 행] */
export function gridShape(cols: number, rows: number, cells: [number, number][], o: { s?: number; extra?: El[]; label?: string } = {}): Fig {
  const s = o.s ?? 22;
  const g: El[] = [];
  for (let i = 0; i <= cols; i++) g.push(line([4 + i * s, 4], [4 + i * s, 4 + rows * s], { w: 1, color: "faint" }));
  for (let i = 0; i <= rows; i++) g.push(line([4, 4 + i * s], [4 + cols * s, 4 + i * s], { w: 1, color: "faint" }));
  return draw(8 + cols * s, 8 + rows * s + (o.label ? 18 : 0), g, cells.map(([x, y]) => poly([[4 + x * s, 4 + y * s], [4 + (x + 1) * s, 4 + y * s], [4 + (x + 1) * s, 4 + (y + 1) * s], [4 + x * s, 4 + (y + 1) * s]])), o.extra ?? [], o.label ? txt(4 + (cols * s) / 2, 16 + rows * s, o.label, Math.min(15, (cols * s * 1.05) / o.label.length)) : []);
}
