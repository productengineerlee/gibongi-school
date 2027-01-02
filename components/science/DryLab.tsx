"use client";

import { GLASS, LabFrame, LabPic, WATER, type Trial } from "./LabFrame";

/** 3차시 해 보기: 겉면이 넓은 물과 좁은 물, 그냥 둔 물과 끓는 물을 견준다. 처음 높이를 점선으로 남긴다. */
const FLOOR = 150;

function Dish({ name, width, full, left, boil = false, hot = false }: { name: string; width: number; /** 처음 높이 */ full: number; /** 남은 만큼 0~1 */ left: number; boil?: boolean; hot?: boolean }) {
  const x = 80 - width / 2;
  const top = FLOOR - full * left;
  const wall = FLOOR - full - 16;
  return (
    <LabPic name={name} box="0 0 160 190" label={`${name}. 물이 ${left === 1 ? "처음 그대로 있어요" : left === 0 ? "모두 없어졌어요" : left > 0.9 ? "거의 그대로 있어요" : "처음보다 줄었어요"}`}>
      {boil && [[62, 22], [80, 12], [98, 22], [80, 32]].map(([a, b]) => <ellipse key={`${a}-${b}`} cx={a} cy={b} rx="14" ry="8" fill="#C3D0D8" opacity="0.55" />)}
      {left > 0 && <rect x={x} y={top} width={width} height={FLOOR - top} fill={WATER} />}
      {left > 0 && <line x1={x} x2={x + width} y1={top} y2={top} stroke="#5E8DA5" strokeWidth="2" />}
      {boil &&
        [[0.15, 0.2], [0.32, 0.65], [0.5, 0.3], [0.68, 0.75], [0.85, 0.4]].map(([a, h]) => (
          <circle key={a} cx={x + width * a} cy={FLOOR - 6 - h * (FLOOR - top - 12)} r={3.5 + h * 2.5} fill="#FFFFFF" fillOpacity="0.6" stroke="#5E8DA5" />
        ))}
      <line x1={x} x2={x + width} y1={FLOOR - full} y2={FLOOR - full} stroke="#D93A2B" strokeWidth="2" strokeDasharray="5 4" />
      <path d={`M${x - 2} ${wall} V${FLOOR + 2} H${x + width + 2} V${wall}`} fill="none" stroke={GLASS} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      <rect x="10" y="157" width="140" height="10" rx="3" fill={hot ? "#E0703F" : "#A98F70"} />
      {hot && <text x="80" y="184" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor" className="text-[var(--ink-soft)]">데우는 판</text>}
    </LabPic>
  );
}

/** 같은 양의 물: 넓은 그릇 120×20, 좁은 컵 40×60 */
const DAYS = 4;
const MINUTES = 10;
const TRIALS: Trial[] = [
  {
    title: "① 그릇 바꾸기",
    slider: "지난 날",
    end: DAYS,
    mark: (n) => `📅 ${n}일 지남`,
    text: (n) =>
      n === 0
        ? "똑같은 양의 물을 넓은 그릇과 좁은 컵에 담았어요. 빨간 점선은 처음 물의 높이예요."
        : n < DAYS
          ? "두 그릇의 물이 조금씩 줄고 있어요. 어느 쪽이 더 빨리 줄어드는지 잘 봐요."
          : "4일이 지났어요. 넓은 그릇의 물은 모두 없어졌고, 좁은 컵에는 물이 많이 남아 있어요. 물은 한 번도 끓지 않았어요.",
    pics: (n) => [
      <Dish key="wide" name="넓은 그릇" width={120} full={20} left={1 - n / DAYS} />,
      <Dish key="thin" name="좁은 컵" width={40} full={60} left={1 - n / DAYS / 3} />,
    ],
  },
  {
    title: "② 물 끓이기",
    slider: "지난 시간(분)",
    end: MINUTES,
    mark: (n) => `⏱️ ${n}분 지남`,
    text: (n) =>
      n === 0
        ? "똑같은 그릇에 똑같은 양의 물을 담았어요. 한 그릇은 그냥 두고, 다른 그릇은 물을 끓일 거예요."
        : n < MINUTES
          ? "끓는 물은 물속에서 거품이 생겨요. 두 그릇의 물이 얼마나 줄어드는지 잘 봐요."
          : "10분이 지났어요. 끓는 물은 많이 줄었어요. 그냥 둔 물은 거의 그대로예요. 너무 조금 줄어서 눈으로 알기 어려워요.",
    pics: (n) => [
      <Dish key="still" name="그냥 둔 물" width={90} full={64} left={1 - n * 0.001} />,
      <Dish key="boil" name="끓는 물" width={90} full={64} left={1 - n * 0.06} boil={n > 0} hot={n > 0} />,
    ],
  },
];

export const DryLab = ({ onSeen }: { onSeen: () => void }) => <LabFrame trials={TRIALS} onSeen={onSeen} />;
