"use client";

import { useState } from "react";
import { LabPic } from "./LabFrame";

/** 5차시 해 보기: 덮개, 자리, 돌을 골라 물을 모으는 장치를 꾸민다. 가장 잘 모이는 장치를 찾고 견주어 볼 것이 둘 이상이면 끝난다. */
type Plan = { cover: boolean; sun: boolean; stone: boolean };
const PARTS: { key: keyof Plan; name: string; yes: string; no: string }[] = [
  { key: "cover", name: "투명한 덮개", yes: "씌우기", no: "안 씌우기" },
  { key: "sun", name: "두는 곳", yes: "햇볕", no: "그늘" },
  { key: "stone", name: "덮개 가운데에 돌", yes: "올리기", no: "안 올리기" },
];
const idOf = (p: Plan) => PARTS.map(({ key }) => (p[key] ? 1 : 0)).join("");

/** 컵에 모인 물 0~3 */
const cupOf = (p: Plan) => (!p.cover ? 0 : p.stone ? (p.sun ? 3 : 1) : 0);
/** 덮개에 맺힌 물방울 0~2 */
const dropsOf = (p: Plan) => (!p.cover ? 0 : p.sun ? 2 : 1);

function resultOf(p: Plan): string {
  if (!p.cover) return p.sun ? "큰 그릇의 바닷물은 많이 줄었어요. 그런데 덮개가 없어서 물방울이 맺힐 곳이 없고, 컵은 비어 있어요." : "큰 그릇의 바닷물이 조금 줄었어요. 덮개가 없어서 물방울이 맺힐 곳이 없고, 컵은 비어 있어요.";
  if (!p.sun) return p.stone ? "덮개 안쪽에 물방울이 조금 맺혔어요. 물방울이 가운데로 흘러 컵에 아주 조금 모였어요." : "덮개 안쪽에 물방울이 조금 맺혔어요. 물방울이 덮개에 붙어 있어서 컵에는 물이 거의 모이지 않았어요.";
  if (!p.stone) return "덮개 안쪽에 물방울이 많이 맺혔어요. 그런데 물방울이 덮개에 그대로 붙어 있거나 큰 그릇으로 떨어져서, 컵에는 물이 거의 모이지 않았어요.";
  return "덮개 안쪽에 물방울이 많이 맺혔어요. 물방울이 낮은 가운데로 흘러내려 컵에 물이 가득 모였어요! 컵의 물은 짜지 않고, 소금은 큰 그릇에 남아 있어요.";
}

function Still({ plan, done }: { plan: Plan; done: boolean }) {
  const { cover, sun, stone } = plan;
  const dip = stone ? 24 : 0;
  const edge = 62;
  /** 덮개의 높이 (가운데로 갈수록 낮다) */
  const lid = (x: number) => edge + dip * (1 - Math.abs(x - 120) / 92);
  const sea = done ? (sun ? 132 : 124) : 120;
  const cup = done ? cupOf(plan) : 0;
  const drops = done ? [[], [60, 104, 150, 186], [46, 62, 78, 94, 108, 134, 148, 164, 180, 196]][dropsOf(plan)] : [];
  return (
    <LabPic name={done ? "하루 지난 뒤" : "처음"} wide box="0 0 240 180" label={`물을 모으는 장치. ${done ? resultOf(plan) : "큰 그릇에 바닷물이 있고 가운데에 빈 컵이 있어요"}`}>
      {sun ? (
        <g stroke="#F2A72E" strokeWidth="3" strokeLinecap="round">
          <circle cx="26" cy="26" r="11" fill="#FFD15C" stroke="none" />
          <path d="M26 6 V10 M26 42 V46 M6 26 H10 M42 26 H46 M12 12 L15 15 M37 37 L40 40 M40 12 L37 15 M12 40 L15 37" />
        </g>
      ) : (
        <g fill="#9FB0BA">
          <circle cx="20" cy="28" r="10" />
          <circle cx="34" cy="22" r="12" />
          <circle cx="47" cy="29" r="9" />
          <rect x="18" y="27" width="31" height="11" rx="5" />
        </g>
      )}
      <rect x="28" y={sea} width="184" height={160 - sea} fill="#6DB3DA" />
      {done && sun && <path d="M32 157 H92 M148 157 H208" stroke="#FFFFFF" strokeWidth="4" strokeDasharray="5 4" strokeLinecap="round" />}
      <rect x="100" y="104" width="40" height="55" fill="#F5FAFD" />
      {cup > 0 && <rect x="101" y={157 - cup * 15} width="38" height={cup * 15} fill="#BFE6F8" />}
      <path d="M99 102 V159 H141 V102" fill="none" stroke="#5E8DA5" strokeWidth="3" strokeLinejoin="round" />
      <path d="M26 62 V156 Q26 162 32 162 H208 Q214 162 214 156 V62" fill="none" stroke="#7F98A6" strokeWidth="4" strokeLinecap="round" />
      {cover && (
        <>
          <path d={`M24 ${edge} L28 ${edge} L120 ${edge + dip} L212 ${edge} L216 ${edge}`} fill="none" stroke="#7D6BB3" strokeWidth="3" strokeLinejoin="round" />
          {drops.map((x) => (
            <circle key={x} cx={x} cy={lid(x) + 6} r="3.6" fill="#DCEBF2" stroke="#5E8DA5" />
          ))}
          {cup > 0 && <circle cx="120" cy={edge + dip + 9} r="4.2" fill="#DCEBF2" stroke="#5E8DA5" />}
        </>
      )}
      {cover && stone && <ellipse cx="120" cy={edge + dip - 8} rx="13" ry="8" fill="#84796C" />}
      <text x="62" y="176" textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor" className="text-[var(--ink-soft)]">바닷물</text>
      <text x="120" y="176" textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor" className="text-[var(--ink-soft)]">컵</text>
    </LabPic>
  );
}

export function StillLab({ onSeen }: { onSeen: () => void }) {
  const [plan, setPlan] = useState<Plan>({ cover: false, sun: false, stone: false });
  const [done, setDone] = useState(false);
  /** 지내 본 장치 */
  const [tried, setTried] = useState<string[]>([]);
  const best = tried.includes("111");

  function run() {
    const next = tried.includes(idOf(plan)) ? tried : [...tried, idOf(plan)];
    setDone(true);
    setTried(next);
    if (next.includes("111") && next.length >= 2) onSeen();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        {PARTS.map(({ key, name, yes, no }) => {
          // 덮개가 없으면 돌을 올릴 곳이 없다
          const off = key === "stone" && !plan.cover;
          return (
            <div key={key} role="group" aria-label={name} className="grid grid-cols-[1.2fr_1fr_1fr] items-center gap-2">
              <span className="break-keep text-[15px] font-bold text-[var(--ink)]">{name}</span>
              {[true, false].map((v) => (
                <button
                  key={String(v)}
                  type="button"
                  disabled={off}
                  aria-pressed={plan[key] === v}
                  onClick={() => {
                    setPlan({ ...plan, [key]: v, ...(key === "cover" && !v ? { stone: false } : {}) });
                    setDone(false);
                  }}
                  className={`min-h-12 break-keep rounded-xl border-2 px-1 text-[15px] font-bold disabled:opacity-40 ${plan[key] === v ? "border-[var(--prime)] bg-[var(--prime-tint)] text-[var(--ink)]" : "border-[var(--border)] text-[var(--ink-soft)]"}`}
                >
                  {v ? yes : no}
                </button>
              ))}
            </div>
          );
        })}
      </div>
      <div className="flex justify-center">
        <Still plan={plan} done={done} />
      </div>
      <p aria-live="polite" className="break-keep rounded-2xl bg-[var(--surface-soft)] p-4 text-center text-[17px] font-semibold leading-relaxed text-[var(--ink)]">
        {done ? resultOf(plan) : "큰 그릇에 바닷물을 담고, 가운데에 빈 컵을 세웠어요. 장치를 고르고 하루 지내 봐요."}
      </p>
      <button type="button" disabled={done} onClick={run} className="min-h-12 rounded-xl border-2 border-[var(--prime)] px-4 py-3 text-[17px] font-bold text-[var(--ink)] disabled:opacity-40">
        🌅 하루 지내 보기
      </button>
      <p className="break-keep text-center text-[15px] text-[var(--ink-soft)]">
        해 본 장치 {tried.length}가지{best ? (tried.length >= 2 ? " · 물이 가장 많이 모이는 장치를 찾았어요!" : " · 한 가지를 바꾸어 견주어 봐요.") : " · 컵에 물이 가득 모이는 장치를 찾아봐요."}
      </p>
    </div>
  );
}
