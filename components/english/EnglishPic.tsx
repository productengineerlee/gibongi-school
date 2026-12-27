import type { ReactNode } from "react";
import type { EnglishWord } from "@/content/english/words";

const LINE = { stroke: "#3A3A44", strokeWidth: 4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const SKIN = "#FFD9B3";
const WOOD = "#C98B4E";

function Face({ children }: { children?: ReactNode }) {
  return (
    <>
      <circle cx="50" cy="54" r="30" fill={SKIN} {...LINE} strokeWidth={3} />
      <circle cx="40" cy="52" r="3" fill="#3A3A44" />
      <circle cx="60" cy="52" r="3" fill="#3A3A44" />
      {children}
    </>
  );
}

/** 알맞은 이모지가 없는 단어의 그림 (100×100) */
export const ENGLISH_ART: Record<string, ReactNode> = {
  // 몸은 흐리게, 머리만 또렷하게
  head: (
    <>
      <path d="M22 98c0-18 12-25 28-25s28 7 28 25z" fill="#D9DEE6" />
      <circle cx="50" cy="42" r="28" fill={SKIN} {...LINE} strokeWidth={3} />
      <circle cx="41" cy="41" r="3" fill="#3A3A44" />
      <circle cx="59" cy="41" r="3" fill="#3A3A44" />
      <path d="M42 53q8 7 16 0" fill="none" {...LINE} strokeWidth={3} />
      <circle cx="50" cy="42" r="37" fill="none" stroke="#E0483F" strokeWidth="4" strokeDasharray="8 7" />
    </>
  ),
  hair: (
    <>
      <circle cx="50" cy="50" r="26" fill="#EEF1F5" stroke="#B8C0CC" strokeWidth="3" />
      <path d="M18 86C10 40 24 10 50 10s40 30 32 76H68c6-20 4-34-2-44-10 4-26 3-34-4-6 10-6 26 0 48z" fill="#5A3420" stroke="#3B2114" strokeWidth="3" strokeLinejoin="round" />
    </>
  ),
  desk: (
    <>
      <path d="M14 46v42M86 46v42" {...LINE} stroke="#8A5A2B" strokeWidth={6} />
      <rect x="56" y="46" width="30" height="28" rx="2" fill={WOOD} stroke="#8A5A2B" strokeWidth="3" />
      <path d="M56 60h30M68 53h6M68 67h6" {...LINE} stroke="#8A5A2B" strokeWidth={3} />
      <rect x="8" y="38" width="84" height="9" rx="3" fill="#E0A867" stroke="#8A5A2B" strokeWidth="3" />
      <rect x="18" y="30" width="26" height="8" rx="2" fill="#4F8FDB" />
      <path d="M66 38V20l12-6" fill="none" {...LINE} />
      <path d="M72 10l14 6-6 10z" fill="#FFD21F" stroke="#3A3A44" strokeWidth="3" strokeLinejoin="round" />
    </>
  ),
  table: (
    <>
      <path d="M26 50l-6 40M74 50l6 40" {...LINE} stroke="#8A5A2B" strokeWidth={6} />
      <ellipse cx="50" cy="46" rx="42" ry="12" fill="#E0A867" stroke="#8A5A2B" strokeWidth="3" />
      <ellipse cx="50" cy="43" rx="15" ry="5" fill="#fff" stroke="#9AA6B5" strokeWidth="2.5" />
      <path d="M27 38v9M73 38v9" {...LINE} stroke="#9AA6B5" strokeWidth={3} />
    </>
  ),
  notebook: (
    <>
      <rect x="24" y="12" width="56" height="76" rx="5" fill="#fff" {...LINE} strokeWidth={3} />
      <path d="M38 32h34M38 44h34M38 56h34M38 68h34" stroke="#8FB6E8" strokeWidth="3" strokeLinecap="round" />
      {[22, 36, 50, 64, 78].map((y) => (
        <path key={y} d={`M18 ${y}h14`} {...LINE} strokeWidth={3.5} />
      ))}
    </>
  ),
  cup: (
    <>
      <path d="M70 38h8a11 11 0 0 1 0 24h-9" fill="none" stroke="#2B7A9E" strokeWidth="6" />
      <path d="M22 26h50l-5 56a6 6 0 0 1-6 5H33a6 6 0 0 1-6-5z" fill="#6CC5E8" stroke="#2B7A9E" strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="47" cy="26" rx="25" ry="6" fill="#E8F7FD" stroke="#2B7A9E" strokeWidth="3" />
    </>
  ),
  fan: (
    <>
      <path d="M50 62v22M32 88h36" {...LINE} stroke="#5B6675" strokeWidth={6} />
      <circle cx="50" cy="38" r="30" fill="#EAF6FD" stroke="#5B6675" strokeWidth="4" />
      {[0, 120, 240].map((a) => (
        <path key={a} d="M50 38c-10-8-10-22 0-24 10 2 10 16 0 24z" fill="#4FA3DB" transform={`rotate(${a} 50 38)`} />
      ))}
      <circle cx="50" cy="38" r="5" fill="#5B6675" />
    </>
  ),
  dig: (
    <>
      <path d="M6 74h34l10 12 12-12h32v20H6z" fill="#A8723F" />
      <path d="M62 74c4-14 22-14 28 0z" fill="#8A5A2B" />
      <path d="M22 16l26 42" {...LINE} stroke="#C98B4E" strokeWidth={7} />
      <path d="M14 22l16-11" {...LINE} stroke="#5B6675" strokeWidth={7} />
      <path d="M38 62l20-13 6 22c1 6-5 10-10 7z" fill="#9AA6B5" stroke="#5B6675" strokeWidth="3" strokeLinejoin="round" />
    </>
  ),
  jam: (
    <>
      <rect x="24" y="30" width="52" height="58" rx="10" fill="#D8344A" stroke="#8E1F30" strokeWidth="3" />
      <rect x="22" y="14" width="56" height="16" rx="4" fill="#F4C64E" stroke="#A97F16" strokeWidth="3" />
      <rect x="32" y="44" width="36" height="28" rx="4" fill="#fff" />
      <path d="M50 68c-9-5-11-12-8-16 3-3 13-3 16 0 3 4 1 11-8 16z" fill="#E0483F" />
      <path d="M44 51l6-5 6 5" fill="none" {...LINE} stroke="#2FA34A" strokeWidth={3} />
    </>
  ),
  zip: (
    <>
      <path d="M14 10h72v80H14z" fill="#5C7FC4" />
      <path d="M50 50L34 10h32z" fill="#F4F7FB" />
      <path d="M50 50L34 10M50 50l16-40M50 50v40" fill="none" {...LINE} stroke="#F4C64E" strokeWidth={5} strokeDasharray="1 7" />
      <rect x="43" y="44" width="14" height="14" rx="3" fill="#C9CFD8" stroke="#5B6675" strokeWidth="3" />
      <rect x="46" y="58" width="8" height="16" rx="4" fill="#C9CFD8" stroke="#5B6675" strokeWidth="3" />
    </>
  ),
  path: (
    <>
      <rect x="4" y="8" width="92" height="84" rx="12" fill="#A9DB8C" />
      <path d="M4 38V20A12 12 0 0 1 16 8h68a12 12 0 0 1 12 12v18z" fill="#BFE6FB" />
      <path d="M26 92C34 74 74 74 62 58 54 48 44 48 50 38h6c-4 10 20 10 22 24 2 14-14 16-14 30z" fill="#E3C08A" stroke="#B58B4E" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="20" cy="52" r="9" fill="#4E9B4A" />
      <circle cx="84" cy="48" r="7" fill="#4E9B4A" />
    </>
  ),
  sky: (
    <>
      <rect x="4" y="8" width="92" height="84" rx="12" fill="#6DB9F2" />
      <path d="M18 46a9 9 0 0 1 9-9 13 13 0 0 1 24-2 10 10 0 0 1 3 20H26a9 9 0 0 1-8-9zM54 74a7 7 0 0 1 7-7 10 10 0 0 1 18-1 8 8 0 0 1 2 15H61a7 7 0 0 1-7-7z" fill="#fff" />
    </>
  ),
  jump: (
    <>
      <circle cx="50" cy="16" r="9" fill={SKIN} {...LINE} />
      <path d="M50 25v25M50 32L32 18M50 32l18-14M50 50L36 60l6 12M50 50l14 10-6 12" fill="none" {...LINE} strokeWidth={5} />
      <path d="M14 94h72" {...LINE} stroke="#5FAE5A" strokeWidth={5} />
      <path d="M22 84V66m-6 7l6-7 6 7M78 84V66m-6 7l6-7 6 7" fill="none" {...LINE} stroke="#E0483F" />
    </>
  ),
  sit: (
    <>
      <path d="M28 34v56M28 62h34v28" fill="none" {...LINE} stroke={WOOD} strokeWidth={6} />
      <circle cx="44" cy="17" r="9" fill={SKIN} {...LINE} />
      <path d="M43 26v29h24v28h9M43 36l20 8" fill="none" {...LINE} strokeWidth={5} />
    </>
  ),
  eat: (
    <>
      <Face>
        <ellipse cx="50" cy="69" rx="9" ry="7" fill="#A33A3A" />
      </Face>
      <path d="M58 70l32 16" {...LINE} stroke="#7F8A99" strokeWidth={5} />
      <circle cx="56" cy="68" r="6" fill="#E0342B" />
    </>
  ),
  drink: (
    <>
      <Face />
      <g transform="rotate(-28 66 72)">
        <path d="M54 58h26l-3 28H57z" fill="#DFF3FD" stroke="#2B7A9E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M56 68h22l-2 17H58z" fill="#58B4E5" />
      </g>
    </>
  ),
};

/** 단어 그림. 이름을 읽어 주면 답이 되는 문제가 있어 alt는 붙이지 않는다. */
export function EnglishPic({ word, size = 96 }: { word: EnglishWord; size?: number }) {
  const { pic } = word;
  let inner: ReactNode;
  if (pic.t === "emoji") inner = <span style={{ fontSize: size * 0.78, lineHeight: 1 }}>{pic.v}</span>;
  else if (pic.t === "num") {
    inner = (
      <span className="font-display font-bold text-[var(--composite)]" style={{ fontSize: size * 0.8, lineHeight: 1 }}>
        {pic.v}
      </span>
    );
  } else {
    inner = (
      <svg viewBox="0 0 100 100" width={size} height={size}>
        {pic.t === "color" ? (
          <path d="M50 8c20-4 40 12 40 34 0 10 6 16 0 28-8 16-26 24-44 21C24 88 8 74 9 52 10 28 28 12 50 8z" fill={pic.v} stroke="#8C9AAF" strokeWidth="2" />
        ) : (
          // 어두운 화면에서도 선이 보이게 밝은 바탕을 깐다.
          <>
            <rect width="100" height="100" rx="16" fill="#F4F7FB" />
            <g transform="translate(6 6) scale(0.88)">{ENGLISH_ART[pic.v]}</g>
          </>
        )}
      </svg>
    );
  }
  return (
    <span className="flex flex-col items-center gap-1">
      <span aria-hidden="true" className="flex items-center justify-center" style={{ width: size, height: size }}>
        {inner}
      </span>
      {word.label && <span className="break-keep text-center text-sm font-semibold text-[var(--ink-soft)]">{word.ko}</span>}
    </span>
  );
}
