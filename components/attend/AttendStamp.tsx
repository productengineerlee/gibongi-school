import type { ReactNode } from "react";

const INK = "#6B5B4B";
const GOLD = "#E2B53A";
const EYE = "#2F8F64";

const dots = (
  <>
    <ellipse cx="42" cy="56" rx="5" ry="6.5" fill={EYE} />
    <ellipse cx="62" cy="56" rx="5" ry="6.5" fill={EYE} />
    <circle cx="43.8" cy="53.4" r="1.9" fill="#fff" />
    <circle cx="63.8" cy="53.4" r="1.9" fill="#fff" />
  </>
);
const line = (d: string, color = EYE) => <path d={d} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />;
const smiling = line("M36 58 Q42 50 48 58 M56 58 Q62 50 68 58");
const closed = line("M36 56 Q42 61 48 56 M56 56 Q62 61 68 56");
const wink = (
  <>
    <ellipse cx="42" cy="56" rx="5" ry="6.5" fill={EYE} />
    <circle cx="43.8" cy="53.4" r="1.9" fill="#fff" />
    {line("M56 57 Q62 51 68 57")}
  </>
);
const heart = (x: number, y: number) => <path key={x} d={`M${x} ${y + 6} C${x - 11} ${y - 2} ${x - 5} ${y - 9} ${x} ${y - 3} C${x + 5} ${y - 9} ${x + 11} ${y - 2} ${x} ${y + 6}Z`} fill="#E0483F" />;

const smile = line("M47 68 Q52 73 57 68", INK);
const laugh = <path d="M45 66 Q52 67 59 66 Q57 75 52 75 Q47 75 45 66Z" fill="#B5524F" />;
const oh = <ellipse cx="52" cy="70" rx="3.5" ry="4" fill="#B5524F" />;

type Pose = { name: string; bg: string; eyes: ReactNode; mouth: ReactNode; extra?: ReactNode };

/** 도장 그림 12가지. 수를 바꾸면 lib/attend/rules.ts의 POSES도 바꾼다. */
export const STAMP_POSES: Pose[] = [
  { name: "웃는 자룡이", bg: "#FFE9A8", eyes: smiling, mouth: laugh },
  {
    name: "책 읽는 자룡이",
    bg: "#CDE7FF",
    eyes: dots,
    mouth: smile,
    extra: <path d="M52 82 Q40 74 26 78 V94 Q40 90 52 97 Q64 90 78 94 V78 Q64 74 52 82Z M52 82 V97" fill="#fff" stroke="#3B7DC4" strokeWidth="2.5" strokeLinejoin="round" />,
  },
  {
    name: "잠자는 자룡이",
    bg: "#D9D3F5",
    eyes: closed,
    mouth: oh,
    extra: line("M76 34 h8 l-8 9 h8 M87 21 h6 l-6 7 h6", "#6A5ACD"),
  },
  {
    name: "왕관 쓴 자룡이",
    bg: "#FBD3DC",
    eyes: dots,
    mouth: laugh,
    extra: <path d="M36 32 L33 13 L44 22 L52 9 L60 22 L71 13 L68 32Z" fill={GOLD} stroke="#C9971F" strokeWidth="2" strokeLinejoin="round" />,
  },
  {
    name: "안경 쓴 자룡이",
    bg: "#CFEFD9",
    eyes: dots,
    mouth: smile,
    extra: (
      <g fill="none" stroke="#3D3D4A" strokeWidth="2.5">
        <circle cx="42" cy="56" r="9" />
        <circle cx="62" cy="56" r="9" />
      </g>
    ),
  },
  {
    name: "노래하는 자룡이",
    bg: "#FFD9B8",
    eyes: smiling,
    mouth: oh,
    extra: (
      <g fill="#D9622B" stroke="#D9622B" strokeWidth="2.5">
        <path d="M84 42 V24 L93 21 V38" fill="none" />
        <circle cx="81.5" cy="42" r="2.5" />
        <circle cx="90.5" cy="38" r="2.5" />
      </g>
    ),
  },
  { name: "윙크하는 자룡이", bg: "#C9F0EE", eyes: wink, mouth: laugh },
  {
    name: "고깔 쓴 자룡이",
    bg: "#FFE0F0",
    eyes: smiling,
    mouth: smile,
    extra: (
      <>
        <path d="M38 33 L52 6 L66 33 Q52 38 38 33Z" fill="#4E9BE0" stroke="#2F6FAF" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="52" cy="7" r="4" fill="#E0483F" />
        <circle cx="50" cy="25" r="2.5" fill="#fff" />
      </>
    ),
  },
  { name: "사랑에 빠진 자룡이", bg: "#FFD6D3", eyes: [heart(42, 56), heart(62, 56)], mouth: laugh },
  {
    name: "꽃을 단 자룡이",
    bg: "#E4F3BF",
    eyes: dots,
    mouth: laugh,
    extra: (
      <g transform="translate(74 34)">
        {[0, 72, 144, 216, 288].map((a) => (
          <circle key={a} cx="0" cy="-6" r="4.5" fill="#F58FB0" transform={`rotate(${a})`} />
        ))}
        <circle r="3.5" fill={GOLD} />
      </g>
    ),
  },
  {
    name: "목도리 두른 자룡이",
    bg: "#D3E4F7",
    eyes: closed,
    mouth: smile,
    extra: <path d="M28 78 Q52 92 76 78 L78 86 Q70 90 68 90 L70 99 L60 99 L58 92 Q40 94 26 86Z" fill="#E0483F" stroke="#A82F28" strokeWidth="2" strokeLinejoin="round" />,
  },
  {
    name: "별을 찾은 자룡이",
    bg: "#CBD5F5",
    eyes: dots,
    mouth: oh,
    extra: <path d="M81 18 L84.5 26 L93 26.8 L86.5 32.5 L88.5 41 L81 36.5 L73.5 41 L75.5 32.5 L69 26.8 L77.5 26Z" fill="#FFD23F" stroke="#C9971F" strokeWidth="2" strokeLinejoin="round" />,
  },
];

/** 출석 도장: 동그란 테두리 안의 자룡이 얼굴. 작게 여러 개를 그려도 가볍게 움직임이 없다. */
export function AttendStamp({ pose, className }: { pose: number; className?: string }) {
  const p = STAMP_POSES[pose % STAMP_POSES.length];
  return (
    <svg viewBox="0 0 104 104" className={className} role="img" aria-label={p.name}>
      <circle cx="52" cy="52" r="49" fill={p.bg} stroke="#E0483F" strokeWidth="4" />
      <path d="M38 37 C34 26 35 20 29 14 C40 17 44 26 44 35Z" fill={GOLD} stroke="#C9971F" strokeWidth="1.5" />
      <path d="M66 37 C70 26 69 20 75 14 C64 17 60 26 60 35Z" fill={GOLD} stroke="#C9971F" strokeWidth="1.5" />
      <circle cx="52" cy="58" r="27" fill="#fff" stroke="#C8C8D4" strokeWidth="1.5" />
      <path d="M52 33 L48.5 41 L52 39.3 L55.5 41Z" fill={GOLD} />
      <ellipse cx="34" cy="66" rx="4" ry="2.5" fill="#F7B8C4" />
      <ellipse cx="70" cy="66" rx="4" ry="2.5" fill="#F7B8C4" />
      {p.eyes}
      {p.mouth}
      {p.extra}
    </svg>
  );
}
