"use client";

import { GLASS, LabFrame, LabPic, WATER, type Trial } from "./LabFrame";

/** 2차시 해 보기: 물이 얼고 녹을 때의 부피를 물기둥의 높이로 본다 (4과10-02 해설). 높이는 실제처럼 약 9% 달라진다. */
const END = 5;
const FLOOR = 150;
const HIGH = 110;
const LINE = FLOOR - HIGH;

/** froze: 언 만큼 0~1 */
function Bottle({ froze }: { froze: number }) {
  const h = HIGH * (1 + 0.09 * froze);
  const top = FLOOR - h;
  const name = froze === 0 ? "물" : froze === 1 ? "얼음" : "물과 얼음";
  return (
    <LabPic name={name} box="0 0 200 212" wide label={`병 속에 ${name}이 있어요. ${froze === 0 ? "높이가 빨간 선과 같아요" : "높이가 빨간 선보다 높아요"}. 저울의 숫자는 120그램이에요`}>
      {/* 바깥쪽부터 언다 */}
      <rect x="72" y={top} width="56" height={h} fill="#F1FAFF" />
      {froze < 1 && <rect x={72 + 26 * froze} y={top} width={56 - 52 * froze} height={h - 24 * froze} fill={WATER} />}
      {froze === 1 && <path d="M84 60 L98 78 M116 92 L102 108 M86 116 L100 132" stroke="#8FBFD6" strokeWidth="2" strokeLinecap="round" />}
      <line x1="72" x2="128" y1={top} y2={top} stroke="#5E8DA5" strokeWidth="2" />
      <path d="M69 14 V146 Q69 153 76 153 H124 Q131 153 131 146 V14" fill="none" stroke={GLASS} strokeWidth="4" strokeLinecap="round" />
      <line x1="60" x2="140" y1={LINE} y2={LINE} stroke="#D93A2B" strokeWidth="2.5" />
      <text x="145" y={LINE + 5} fontSize="13" fontWeight="700" fill="#D93A2B">처음 선</text>
      <rect x="48" y="157" width="104" height="8" rx="3" fill="#6C7F8A" />
      <path d="M58 165 H142 L152 204 H48Z" fill="#44545E" />
      <rect x="68" y="173" width="64" height="23" rx="4" fill="#DDF3E4" />
      <text x="100" y="190" textAnchor="middle" fontSize="15" fontWeight="700" fill="#1E3A2A">120 g</text>
    </LabPic>
  );
}

const TRIALS: Trial[] = [
  {
    title: "① 물 얼리기",
    slider: "지난 시간",
    end: END,
    mark: (n) => `⏱️ 냉동실에서 ${n}시간 지남`,
    text: (n) =>
      n === 0
        ? "병에 담은 물의 높이가 빨간 선과 같아요. 병과 물을 함께 재니 120그램이에요."
        : n < END
          ? "물이 얼고 있어요. 높이와 저울의 숫자가 어떻게 되는지 잘 봐요."
          : "물이 모두 얼었어요. 얼음이 빨간 선보다 높이 올라왔어요. 저울의 숫자는 그대로 120그램이에요.",
    pics: (n) => <Bottle froze={n / END} />,
  },
  {
    title: "② 얼음 녹이기",
    slider: "지난 시간",
    end: END,
    mark: (n) => `⏱️ 따뜻한 방에서 ${n}시간 지남`,
    text: (n) =>
      n === 0
        ? "냉동실에서 꺼낸 병이에요. 얼음이 빨간 선보다 높이 올라와 있고, 저울의 숫자는 120그램이에요."
        : n < END
          ? "얼음이 녹고 있어요. 병 바깥쪽의 물기는 닦으면서 무게를 재요."
          : "얼음이 모두 녹았어요. 물의 높이가 다시 빨간 선과 같아졌어요. 저울의 숫자는 그대로 120그램이에요.",
    pics: (n) => <Bottle froze={1 - n / END} />,
  },
];

export const FreezeLab = ({ onSeen }: { onSeen: () => void }) => <LabFrame trials={TRIALS} onSeen={onSeen} />;
