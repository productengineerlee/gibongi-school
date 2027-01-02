"use client";

import { GLASS, LabFrame, LabPic, WATER, type Trial } from "./LabFrame";

/** 1차시 해 보기: 얼음을 데우고, 물을 차갑게 한다. 수증기는 눈에 보이지 않으므로 그리지 않는다. */
type Look = { temp: string; /** 얼음의 크기 0~1 */ ice: number; /** 물의 높이 0~1 */ water: number; boil?: boolean; frozen?: boolean; text: string };

const HEAT: Look[] = [
  { temp: "영하 10℃쯤", ice: 1, water: 0, text: "그릇에 단단한 얼음이 들어 있어요." },
  { temp: "영하 5℃쯤", ice: 1, water: 0, text: "조금 데웠지만 아직 얼음이 단단해요." },
  { temp: "약 0℃", ice: 0.75, water: 0.25, text: "얼음이 녹기 시작했어요. 얼음이 작아지고, 그릇 바닥에 물이 생겼어요." },
  { temp: "약 0℃", ice: 0.45, water: 0.5, text: "얼음은 더 작아지고 물은 더 많아졌어요." },
  { temp: "약 20℃", ice: 0, water: 0.8, text: "얼음이 모두 녹아 물이 됐어요." },
  { temp: "약 60℃", ice: 0, water: 0.79, text: "물이 따뜻해졌어요. 물의 높이는 거의 그대로예요." },
  { temp: "약 100℃", ice: 0, water: 0.65, boil: true, text: "물이 끓기 시작했어요. 물속에서 거품이 생기고, 그릇 위로 하얀 김이 보여요." },
  { temp: "약 100℃", ice: 0, water: 0.45, boil: true, text: "물이 계속 끓으면서 물의 높이가 낮아지고 있어요." },
  { temp: "약 100℃", ice: 0, water: 0.25, boil: true, text: "물이 많이 줄었어요. 물은 그릇 밖으로 넘치지 않았어요." },
];
const COOL: Look[] = [
  { temp: "약 20℃", ice: 0, water: 0.8, text: "그릇에 물이 들어 있어요. 그릇을 흔들면 물이 출렁거려요." },
  { temp: "약 10℃", ice: 0, water: 0.8, text: "물이 차가워졌어요. 아직 물이 출렁거려요." },
  { temp: "약 0℃", ice: 0, water: 0.8, frozen: true, text: "물의 겉부터 얼기 시작했어요. 위쪽에 얇은 얼음이 생겼어요." },
  { temp: "영하 10℃쯤", ice: 0, water: 0, frozen: true, text: "물이 모두 얼어서 단단한 얼음이 됐어요. 그릇을 흔들어도 출렁거리지 않아요." },
];

const ICE = { fill: "#F1FAFF", stroke: "#8FBFD6", strokeWidth: 2 };
const FLOOR = 158;
const FULL = 100;

/** heater: 데우는 판 위(on이면 켜짐), 아니면 냉동실 속 */
function Pot({ look, heater, on }: { look: Look; heater: boolean; on: boolean }) {
  const top = FLOOR - look.water * FULL;
  const solid = look.frozen && look.water === 0;
  const size = 62 * look.ice;
  const name = solid ? "얼음" : look.boil ? "끓는 물" : look.ice === 1 ? "얼음" : look.ice > 0 ? "얼음과 물" : look.frozen ? "얼고 있는 물" : "물";
  return (
    <LabPic name={name} box="0 0 200 200" wide label={`그릇 속에 ${name}이 있어요. ${look.text}`}>
      {look.boil &&
        [[72, 30], [100, 18], [128, 30], [86, 44], [114, 42]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="17" ry="10" fill="#C3D0D8" opacity="0.55" />)}
      {look.water > 0 && <rect x="42" y={top} width="116" height={FLOOR - top} fill={WATER} />}
      {look.water > 0 && look.frozen && <rect x="42" y={top - 2} width="116" height="13" {...ICE} />}
      {solid && <rect x="42" y={FLOOR - FULL * 0.87} width="116" height={FULL * 0.87} {...ICE} />}
      {solid && <path d="M62 92 L82 112 M118 84 L102 106 M130 122 L112 138" stroke="#8FBFD6" strokeWidth="2" strokeLinecap="round" />}
      {size > 0 && <rect x={100 - size / 2} y={Math.min(FLOOR - size, look.water > 0 ? top - size * 0.1 : FLOOR - size)} width={size} height={size} rx="7" {...ICE} />}
      {look.boil &&
        [[60, 0.2], [78, 0.6], [96, 0.35], [112, 0.75], [128, 0.25], [144, 0.55]].map(([x, h]) => (
          <circle key={x} cx={x} cy={FLOOR - 7 - h * (FLOOR - top - 14)} r={4 + h * 3} fill="#FFFFFF" fillOpacity="0.6" stroke="#5E8DA5" />
        ))}
      <path d="M38 52 V150 Q38 160 48 160 H152 Q162 160 162 150 V52" fill="none" stroke={GLASS} strokeWidth="4" strokeLinecap="round" />
      <rect x="34" y="166" width="132" height="14" rx="4" fill={!heater ? "#8FB6CC" : on ? "#E0703F" : "#A9B4BB"} />
      <text x="100" y="196" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor" className="text-[var(--ink-soft)]">{heater ? "데우는 판" : "냉동실 속"}</text>
    </LabPic>
  );
}

const trial = (title: string, looks: Look[], hot: boolean): Trial => ({
  title,
  slider: "온도",
  end: looks.length - 1,
  mark: (n) => `🌡️ ${looks[n].temp}`,
  text: (n) => looks[n].text,
  pics: (n) => <Pot look={looks[n]} heater={hot} on={n > 0} />,
});
const TRIALS = [trial("① 얼음 데우기", HEAT, true), trial("② 물 차갑게 하기", COOL, false)];

export const FormsLab = ({ onSeen }: { onSeen: () => void }) => <LabFrame trials={TRIALS} onSeen={onSeen} />;
