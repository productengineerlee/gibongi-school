import type { Scene } from "@/lib/tutor/diagnosis";

/** 그림 조각 (draw 그림 안에서 쓴다) */
export type Pt = [number, number];
export type El =
  | { t: "poly"; p: Pt[]; fill?: string; dash?: boolean; stroke?: string }
  | { t: "line"; a: Pt; b: Pt; dash?: boolean; color?: string; arrow?: "end" | "both"; w?: number }
  | { t: "circ"; c: Pt; r: number; fill?: string; dash?: boolean }
  | { t: "ell"; c: Pt; rx: number; ry: number; fill?: string; half?: "front" | "back" }
  | { t: "txt"; at: Pt; s: string; size?: number; color?: string }
  | { t: "dot"; at: Pt; color?: string }
  /** 각 표시: from도에서 to도까지 (오른쪽이 0°, 시계 반대 방향) */
  | { t: "arc"; at: Pt; r: number; from: number; to: number; color?: string; wedge?: boolean };

export type Fig =
  /** 분수 막대. n > d면 막대를 여러 개 그린다 */
  | { k: "bars"; rows: { n: number; d: number; label?: string }[] }
  /** 분수 원판. n > d면 원판을 여러 개 그린다 */
  | { k: "pie"; items: { n: number; d: number }[] }
  /** 수직선. div = 눈금 수, labels = 눈금 번호 → 글자, marks = 0~1 위치의 점 */
  | { k: "line"; div: number; labels: Record<number, string>; marks?: { at: number; s?: string; open?: boolean }[]; range?: [number, number] }
  | { k: "table"; rows: string[][]; head?: "row" | "col" | "both" }
  /** 세로셈. "-"는 가로줄 */
  | { k: "col"; rows: string[] }
  | { k: "blocks"; h: number; t: number; o: number }
  | { k: "groups"; n: number; each: number; e: string; rest?: number }
  | { k: "cells"; cols: number; rows: number; on: number; splitCol?: number; splitRow?: number; area?: [number, number] }
  | { k: "chart"; type: "bar" | "line"; labels: string[]; values: number[]; step: number; max: number; min?: number; unit: string; hide?: number }
  | { k: "picto"; rows: [string, number, number][]; big: string; small: string }
  | { k: "band" | "ring"; parts: [string, number][]; hide?: number }
  | { k: "clock"; h: number; m: number; s?: number }
  /** 쌓기나무 높이. 바깥 배열 = 뒤에서 앞으로, 안 배열 = 왼쪽에서 오른쪽 */
  | { k: "cubes"; map: number[][] }
  | { k: "draw"; w: number; h: number; els: El[] }
  | { k: "row"; figs: Fig[] };

/** 문제 하나. 글에서 {2/3}, {1 2/3}은 분수로, **굵게**는 굵은 글씨로 보인다. */
export type Q = {
  q: string;
  fig?: Fig;
  /** 보기 고르기. 없으면 답을 써넣는다 */
  choices?: string[];
  /** 정답. 칸이 여러 개면 "|"로 나눈다. 분수는 "2/3", "1 2/3" */
  answer: string;
  /** 답 칸 이름(여러 칸일 때) */
  fields?: string[];
  /** 답 뒤에 붙는 단위 */
  unit?: string;
  /** 분수의 모양까지 같아야 맞음 (기약분수, 대분수로 바꾸기 등) */
  exact?: boolean;
  hint: string;
  solve: string;
  /** 1~2학년: AI 튜터 그림 */
  scene?: Scene | null;
};

export type Rand = () => number;
export type Gen = (r: Rand) => Q;

export type Card = { title: string; body: string; fig?: Fig; scene?: Scene | null };

/** 직접 해 보기: 손잡이를 움직이면 그림과 설명이 바뀐다 */
export type Tool = {
  title: string;
  sliders: { label: string; min: number; max: number; init: number; step?: number }[];
  view: (v: number[]) => { fig: Fig; text: string };
};

export type LessonContent = { cards: Card[]; tool?: Tool; gens: Gen[] };
/** 차시 id → 내용 */
export type TermContent = Record<string, LessonContent>;
