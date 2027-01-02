import { LabFrame, LabPic, type Trial } from "./LabFrame";

/** 4차시 해 보기: 컵 두 개를 나란히 둔다. 시간을 움직이면 차가운 컵 바깥쪽에 물방울이 맺힌다. */
const END = 10;
type Cup = { name: string; red: boolean; cold: boolean };
const ICED: Cup = { name: "얼음물", red: false, cold: true };

/** 컵 바깥쪽 물방울: [가로, 세로, 다 자란 크기, 생기는 때(분)]. 컵 속 거품으로 보이지 않게 컵 벽과 가장자리에 걸치고, 흘러내리는 모양으로 그린다 */
const DROPS: [number, number, number, number][] = [
  [21, 84, 6, 1], [119, 96, 6, 2], [44, 100, 6, 1], [84, 92, 6, 2], [25, 134, 6, 3], [64, 128, 7, 3], [101, 122, 6, 4], [115, 148, 6, 5], [42, 152, 6, 5], [84, 158, 7, 6], [63, 84, 5, 7], [102, 78, 5, 8],
];
const DROP = "M0 -1.5 C0.35 -0.8 1 -0.25 1 0.4 A1 1 0 0 1 -1 0.4 C-1 -0.25 -0.35 -0.8 0 -1.5Z";

function CupPic({ cup, min }: { cup: Cup; min: number }) {
  const wet = cup.cold && min > 0;
  const drops = cup.cold ? DROPS.filter((d) => d[3] <= min) : [];
  return (
    <LabPic name={cup.name} box="0 0 140 200" label={`${cup.name} 컵. ${wet ? "바깥쪽에 색 없는 물방울이 있어요" : "바깥쪽이 말라 있어요"}`}>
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
    </LabPic>
  );
}

const trial = (title: string, other: Cup, text: Trial["text"]): Trial => ({
  title,
  slider: "지난 시간(분)",
  end: END,
  mark: (m) => `⏱️ ${m}분 지남`,
  text,
  pics: (m) => [ICED, other].map((c) => <CupPic key={c.name} cup={c} min={m} />),
});

const TRIALS = [
  trial("① 물 색 바꾸기", { name: "빨간 얼음물", red: true, cold: true }, (m) =>
    m === 0
      ? "한 컵에는 얼음물을, 다른 컵에는 빨간 얼음물을 담았어요. 지금은 두 컵 모두 바깥쪽이 말라 있어요."
      : m < END
        ? "두 컵의 바깥쪽에 물방울이 생기고 있어요. 물방울이 무슨 색인지 잘 봐요."
        : "10분이 지났어요. 두 컵 모두 바깥쪽에 색이 없는 물방울이 생겼어요. 컵 속의 물은 밖으로 넘치지 않았어요.",
  ),
  trial("② 물 온도 바꾸기", { name: "미지근한 물", red: false, cold: false }, (m) =>
    m === 0
      ? "한 컵에는 얼음물을, 다른 컵에는 미지근한 물을 담았어요. 지금은 두 컵 모두 바깥쪽이 말라 있어요."
      : m < END
        ? "어느 컵의 바깥쪽에 물방울이 생기는지 잘 봐요."
        : "10분이 지났어요. 얼음물 컵의 바깥쪽에는 물방울이 생겼어요. 미지근한 물 컵의 바깥쪽은 그대로 말라 있어요.",
  ),
];

export const CupLab = ({ onSeen }: { onSeen: () => void }) => <LabFrame trials={TRIALS} onSeen={onSeen} />;
