"use client";

import { useState } from "react";

/**
 * 해 보기: 컵 두 개를 나란히 두고 한 가지만 다르게 한다. 시간을 움직이면 차가운 컵 바깥쪽에 물방울이 맺힌다.
 * 우리가 정한 대로 움직이는 모형이다. 본 것만 말하고 까닭은 말하지 않는다 (나중 생각에서 묻는다).
 */
const END = 10;
type Cup = { name: string; red: boolean; cold: boolean };
const TRIALS: { title: string; cups: [Cup, Cup]; text: (min: number) => string }[] = [
  {
    title: "① 물 색 바꾸기",
    cups: [
      { name: "얼음물", red: false, cold: true },
      { name: "빨간 얼음물", red: true, cold: true },
    ],
    text: (m) => (m === 0 ? "한 컵에는 얼음물을, 다른 컵에는 빨간 얼음물을 담았어요. 지금은 두 컵 모두 바깥쪽이 말라 있어요." : m < END ? "두 컵의 바깥쪽에 물방울이 생기고 있어요. 물방울이 무슨 색인지 잘 봐요." : "10분이 지났어요. 두 컵 모두 바깥쪽에 색이 없는 물방울이 생겼어요. 컵 속의 물은 밖으로 넘치지 않았어요."),
  },
  {
    title: "② 물 온도 바꾸기",
    cups: [
      { name: "얼음물", red: false, cold: true },
      { name: "미지근한 물", red: false, cold: false },
    ],
    text: (m) => (m === 0 ? "한 컵에는 얼음물을, 다른 컵에는 미지근한 물을 담았어요. 지금은 두 컵 모두 바깥쪽이 말라 있어요." : m < END ? "어느 컵의 바깥쪽에 물방울이 생기는지 잘 봐요." : "10분이 지났어요. 얼음물 컵의 바깥쪽에는 물방울이 생겼어요. 미지근한 물 컵의 바깥쪽은 그대로 말라 있어요."),
  },
];

/** 컵 바깥쪽 물방울: [가로, 세로, 다 자란 크기, 생기는 때(분)]. 컵 속 거품으로 보이지 않게 컵 벽과 가장자리에 걸치고, 흘러내리는 모양으로 그린다 */
const DROPS: [number, number, number, number][] = [
  [21, 84, 6, 1], [119, 96, 6, 2], [44, 100, 6, 1], [84, 92, 6, 2], [25, 134, 6, 3], [64, 128, 7, 3], [101, 122, 6, 4], [115, 148, 6, 5], [42, 152, 6, 5], [84, 158, 7, 6], [63, 84, 5, 7], [102, 78, 5, 8],
];
const DROP = "M0 -1.5 C0.35 -0.8 1 -0.25 1 0.4 A1 1 0 0 1 -1 0.4 C-1 -0.25 -0.35 -0.8 0 -1.5Z";

function CupPic({ cup, min }: { cup: Cup; min: number }) {
  const wet = cup.cold && min > 0;
  const drops = cup.cold ? DROPS.filter((d) => d[3] <= min) : [];
  return (
    <figure className="flex min-w-0 flex-1 flex-col items-center gap-1">
      <svg viewBox="0 0 140 200" className="w-full max-w-[190px]" role="img" aria-label={`${cup.name} 컵. ${wet ? "바깥쪽에 색 없는 물방울이 있어요" : "바깥쪽이 말라 있어요"}`}>
        <ellipse cx="70" cy="186" rx="56" ry="7" fill="#8A6A45" opacity="0.25" />
        <path d="M21 60 L28 180 Q70 190 112 180 L119 60 Q70 68 21 60Z" fill={cup.red ? "#E8574E" : "#9CD3F0"} opacity="0.85" />
        {cup.cold &&
          [[40, 62, -8], [66, 58, 10], [90, 63, -4]].map(([x, y, r]) => (
            <rect key={x} x={x - 11} y={y - 6} width="22" height="20" rx="4" transform={`rotate(${r} ${x} ${y})`} fill="#F4FBFF" stroke="#A9CFE2" strokeWidth="1.5" opacity="0.92" />
          ))}
        <path d="M17 28 L26 180 Q70 192 114 180 L123 28" fill="none" stroke="#7F98A6" strokeWidth="3" strokeLinejoin="round" />
        <ellipse cx="70" cy="28" rx="53" ry="8" fill="none" stroke="#7F98A6" strokeWidth="3" />
        {min >= 8 && cup.cold && <ellipse cx="70" cy="188" rx="50" ry="5" fill="#DCEBF2" stroke="#5E8DA5" strokeWidth="1" />}
        {drops.map(([x, y, r, at]) => {
          const size = r * Math.min(1, 0.55 + (min - at) * 0.12);
          // 다 자란 물방울은 조금씩 흘러내린다
          const down = Math.max(0, min - at - 4) * 1.5;
          return (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y + down})`}>
              {down > 0 && <line x1="0" x2="0" y1={-down - size} y2={-size} stroke="#DCEBF2" strokeWidth="2" strokeLinecap="round" opacity="0.8" />}
              <path d={DROP} transform={`translate(1 1.6) scale(${size})`} fill="#1F3A47" opacity="0.3" />
              <path d={DROP} transform={`scale(${size})`} fill="#DCEBF2" stroke="#5E8DA5" strokeWidth={1 / size} />
              <circle cx={-size * 0.35} cy={size * 0.2} r={size * 0.25} fill="#FFFFFF" />
            </g>
          );
        })}
      </svg>
      <figcaption className="break-keep text-center text-[15px] font-bold text-[var(--ink)]">{cup.name}</figcaption>
    </figure>
  );
}

/** 두 가지를 모두 10분까지 보면 onSeen을 부른다 */
export function CupLab({ onSeen }: { onSeen: () => void }) {
  const [no, setNo] = useState(0);
  const [mins, setMins] = useState([0, 0]);
  const [seen, setSeen] = useState([false, false]);
  const trial = TRIALS[no];
  const min = mins[no];

  function move(to: number) {
    const m = Math.max(0, Math.min(END, to));
    setMins(mins.map((x, i) => (i === no ? m : x)));
    if (m === END && !seen[no]) {
      const next = seen.map((x, i) => x || i === no);
      setSeen(next);
      if (next.every(Boolean)) onSeen();
    }
  }
  const step = "h-12 w-12 shrink-0 rounded-full border-2 border-[var(--border)] text-xl font-bold text-[var(--ink)] disabled:opacity-30";

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="무엇을 바꿔 볼까요" className="grid grid-cols-2 gap-2">
        {TRIALS.map((t, i) => (
          <button
            key={t.title}
            type="button"
            aria-pressed={i === no}
            onClick={() => setNo(i)}
            className={`min-h-12 break-keep rounded-xl border-2 px-2 py-2 font-bold ${i === no ? "border-[var(--prime)] bg-[var(--prime-tint)] text-[var(--ink)]" : "border-[var(--border)] text-[var(--ink-soft)]"}`}
          >
            {t.title} {seen[i] && "✅"}
          </button>
        ))}
      </div>
      <div className="flex justify-center gap-3">
        {trial.cups.map((c) => (
          <CupPic key={c.name} cup={c} min={min} />
        ))}
      </div>
      <p aria-live="polite" className="break-keep rounded-2xl bg-[var(--surface-soft)] p-4 text-center text-[17px] font-semibold leading-relaxed text-[var(--ink)]">
        {trial.text(min)}
      </p>
      <div className="flex items-center gap-3">
        <button type="button" aria-label="시간 되돌리기" disabled={min === 0} onClick={() => move(min - 1)} className={step}>−</button>
        <input aria-label="지난 시간(분)" type="range" min={0} max={END} value={min} onChange={(e) => move(Number(e.target.value))} className="h-12 min-w-0 flex-1 accent-[var(--prime)]" />
        <button type="button" aria-label="시간 보내기" disabled={min === END} onClick={() => move(min + 1)} className={step}>+</button>
      </div>
      <p className="text-center text-[15px] text-[var(--ink-soft)]">⏱️ {min}분 지남</p>
    </div>
  );
}
