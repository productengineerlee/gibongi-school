import type { ReactNode } from "react";

/**
 * 속담 카드 삽화. 부품(아이 얼굴, 말풍선, 해·달 …)을 조합한 단순한 그림체.
 * 배경은 밝은 색으로 고정해 어두운 화면에서도 같게 보인다.
 */
const INK = "#2B2B3A";
const SKIN = "#FFD9B0";
const RED = "#E0483F";
const BLUE = "#2F7FD8";
const GREEN = "#3BA55C";
const YELLOW = "#F5C242";
const ORANGE = "#E8930C";
const PURPLE = "#8E6CC8";
const PINK = "#F28DB2";
const BROWN = "#9A6B43";

type Mood = "smile" | "frown" | "open" | "angry" | "shh" | "laugh" | "cry";

function Kid({ x, y, s = 1, hair = INK, mood = "smile", flip = false }: { x: number; y: number; s?: number; hair?: string; mood?: Mood; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <circle r="22" fill={SKIN} stroke={INK} strokeWidth="2.5" />
      <path d="M-22 -4 C-22 -26 22 -26 22 -4 C14 -14 -6 -16 -22 -4Z" fill={hair} />
      {mood === "angry" ? (
        <>
          <path d="M-12 -6 L-4 -2 M12 -6 L4 -2" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="-7" cy="2" r="2.5" fill={INK} />
          <circle cx="7" cy="2" r="2.5" fill={INK} />
        </>
      ) : mood === "laugh" ? (
        <path d="M-11 0 q4 -5 8 0 M3 0 q4 -5 8 0" stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      ) : (
        <>
          <circle cx="-7" cy="0" r="2.5" fill={INK} />
          <circle cx="7" cy="0" r="2.5" fill={INK} />
        </>
      )}
      {mood === "cry" && <path d="M-7 5 q-2 6 0 9 q2 -3 0 -9Z" fill={BLUE} />}
      <circle cx="-13" cy="8" r="3.5" fill={PINK} opacity="0.6" />
      <circle cx="13" cy="8" r="3.5" fill={PINK} opacity="0.6" />
      {mood === "smile" && <path d="M-7 9 q7 7 14 0" stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round" />}
      {mood === "laugh" && <path d="M-9 7 q9 12 18 0Z" fill={RED} stroke={INK} strokeWidth="2" />}
      {(mood === "frown" || mood === "cry" || mood === "angry") && <path d="M-7 13 q7 -6 14 0" stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round" />}
      {mood === "open" && <ellipse cx="0" cy="11" rx="4" ry="5" fill={RED} stroke={INK} strokeWidth="2" />}
      {mood === "shh" && (
        <>
          <path d="M-5 11 h10" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
          <rect x="-3" y="2" width="6" height="18" rx="3" fill={SKIN} stroke={INK} strokeWidth="2" />
        </>
      )}
    </g>
  );
}

function Bubble({ x, y, w, h, fill = "#fff", tail = "left", children }: { x: number; y: number; w: number; h: number; fill?: string; tail?: "left" | "right" | "none"; children?: ReactNode }) {
  const tx = tail === "left" ? x + w * 0.25 : x + w * 0.75;
  const dir = tail === "left" ? -12 : 12;
  return (
    <g>
      {tail !== "none" && <path d={`M${tx - 7} ${y + h - 2} L${tx + dir} ${y + h + 14} L${tx + 7} ${y + h - 2}Z`} fill={fill} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />}
      <rect x={x} y={y} width={w} height={h} rx={h / 2.4} fill={fill} stroke={INK} strokeWidth="2.5" />
      {tail !== "none" && <path d={`M${tx - 5} ${y + h - 2} h10`} stroke={fill} strokeWidth="4" />}
      {children}
    </g>
  );
}

function Heart({ x, y, s = 1, fill = RED }: { x: number; y: number; s?: number; fill?: string }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 6 C-12 -4 -6 -14 0 -7 C6 -14 12 -4 0 6Z" fill={fill} stroke={INK} strokeWidth={2 / s} />;
}

function Zig({ x, y, s = 1, color = ORANGE }: { x: number; y: number; s?: number; color?: string }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M-4 -12 L6 -2 L-2 0 L5 12 L-7 -1 L1 -3Z" fill={color} stroke={INK} strokeWidth={2 / s} strokeLinejoin="round" />;
}

function Sun({ x, y, r = 16 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <path key={a} transform={`rotate(${a})`} d={`M0 ${-r - 4} v-7`} stroke={ORANGE} strokeWidth="3" strokeLinecap="round" />
      ))}
      <circle r={r} fill={YELLOW} stroke={INK} strokeWidth="2.5" />
    </g>
  );
}

function Moon({ x, y }: { x: number; y: number }) {
  return <path transform={`translate(${x} ${y})`} d="M4 -16 A16 16 0 1 0 14 10 A12 12 0 1 1 4 -16Z" fill="#FFE9A6" stroke={INK} strokeWidth="2.5" />;
}

function Star({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 -6 L1.8 -1.8 L6 0 L1.8 1.8 L0 6 L-1.8 1.8 L-6 0 L-1.8 -1.8Z" fill="#FFE9A6" />;
}

function Bird({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse rx="15" ry="11" fill={BLUE} stroke={INK} strokeWidth="2.5" />
      <path d="M-4 -2 q6 8 14 0" fill="#9CC8F5" stroke={INK} strokeWidth="2" />
      <circle cx="-8" cy="-3" r="2" fill={INK} />
      <path d="M-15 0 l-8 2 l8 3Z" fill={ORANGE} stroke={INK} strokeWidth="1.5" />
      <path d="M-2 11 v5 M4 11 v5" stroke={INK} strokeWidth="2" />
    </g>
  );
}

function Mouse({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M14 4 q14 4 10 -10" stroke={INK} strokeWidth="2" fill="none" />
      <ellipse rx="16" ry="11" fill="#B9B9C6" stroke={INK} strokeWidth="2.5" />
      <circle cx="-10" cy="-12" r="8" fill="#D6D6E0" stroke={INK} strokeWidth="2.5" />
      <circle cx="-10" cy="-12" r="4" fill={PINK} />
      <circle cx="-10" cy="-1" r="2" fill={INK} />
      <circle cx="-17" cy="2" r="2" fill={PINK} />
    </g>
  );
}

function Frame({ bg, children }: { bg: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 240 150" className="h-auto w-full" role="img" aria-hidden="true">
      <rect width="240" height="150" rx="18" fill={bg} />
      {children}
    </svg>
  );
}

const ARTS: Record<string, () => ReactNode> = {
  "topic-mal-josim": () => (
    <Frame bg="#FFF3DD">
      <Kid x={70} y={95} s={1.5} mood="shh" hair={BROWN} />
      <Bubble x={116} y={18} w={108} h={42} tail="left">
        <Heart x={140} y={40} />
        <text x={156} y={45} fontSize="16" fontWeight="700" fill={GREEN}>
          고운 말
        </text>
      </Bubble>
      <Bubble x={124} y={80} w={100} h={38} fill="#FFE1DE" tail="left">
        <Zig x={146} y={99} s={0.85} color={RED} />
        <text x={160} y={104} fontSize="15" fontWeight="700" fill={RED} textDecoration="line-through">
          미운 말
        </text>
      </Bubble>
    </Frame>
  ),
  echo: () => (
    <Frame bg="#E9F6EE">
      <Kid x={50} y={100} hair={BROWN} />
      <Kid x={190} y={100} flip hair={ORANGE} />
      <path d="M78 70 C110 40 130 40 162 70" stroke={GREEN} strokeWidth="3" fill="none" strokeDasharray="6 6" />
      <path d="M160 110 C130 130 110 130 80 110" stroke={PINK} strokeWidth="3" fill="none" strokeDasharray="6 6" />
      <Heart x={120} y={44} s={1.3} />
      <Heart x={120} y={128} s={1.3} fill={PINK} />
    </Frame>
  ),
  flour: () => (
    <Frame bg="#FFF6E6">
      <ellipse cx="60" cy="48" rx="38" ry="10" fill="#E8D3B0" stroke={INK} strokeWidth="2.5" />
      <path d="M22 48 v10 a38 10 0 0 0 76 0 v-10" fill="#D9BE90" stroke={INK} strokeWidth="2.5" />
      {[40, 52, 64, 76, 46, 58, 70].map((x, i) => (
        <circle key={i} cx={x} cy={78 + (i % 3) * 14} r="2.5" fill="#fff" stroke="#C9B48E" />
      ))}
      <ellipse cx="60" cy="132" rx="30" ry="7" fill="#fff" stroke="#C9B48E" strokeWidth="2" />
      <Kid x={150} y={110} s={0.9} mood="angry" />
      <Kid x={208} y={110} s={0.9} mood="angry" flip hair={ORANGE} />
      <Bubble x={128} y={22} w={44} h={34} fill="#FFE1DE" tail="left">
        <Zig x={150} y={39} s={0.8} color={RED} />
      </Bubble>
      <Bubble x={184} y={22} w={44} h={34} fill="#FFE1DE" tail="right">
        <Zig x={206} y={39} s={0.8} color={RED} />
      </Bubble>
    </Frame>
  ),
  chatter: () => (
    <Frame bg="#F1ECFA">
      <Kid x={48} y={112} mood="open" hair={PURPLE} />
      <Bubble x={84} y={14} w={140} h={92} tail="left">
        {[34, 48, 62, 76, 90].map((y, i) => (
          <path key={y} d={`M${100 + (i % 2) * 6} ${y} q10 -8 20 0 t20 0 t20 0 t20 0 t20 0`} stroke="#B7A9D8" strokeWidth="3" fill="none" />
        ))}
        <circle cx="200" cy="80" r="9" fill={YELLOW} stroke={INK} strokeWidth="2" />
        <text x="196" y="85" fontSize="12" fontWeight="800" fill={INK}>
          !
        </text>
      </Bubble>
    </Frame>
  ),
  road: () => (
    <Frame bg="#E9F6EE">
      <path d="M120 150 L120 92 L60 30 M120 92 L180 30" stroke="#C9B48E" strokeWidth="22" fill="none" strokeLinecap="round" />
      <path d="M120 150 L120 92 L180 30" stroke="#fff" strokeWidth="2" strokeDasharray="6 8" fill="none" />
      <circle cx="60" cy="34" r="16" fill="#FFE1DE" stroke={INK} strokeWidth="2.5" />
      <path d="M52 26 L68 42 M68 26 L52 42" stroke={RED} strokeWidth="4" strokeLinecap="round" />
      <circle cx="180" cy="34" r="16" fill="#DFF3E5" stroke={INK} strokeWidth="2.5" />
      <path d="M172 34 l6 6 l10 -12" stroke={GREEN} strokeWidth="4" fill="none" strokeLinecap="round" />
      <Kid x={120} y={110} s={0.9} hair={BROWN} />
      <path d="M95 104 q-8 4 -2 14 q8 2 10 -6Z" fill={SKIN} stroke={INK} strokeWidth="2" />
      <path d="M145 104 q8 4 2 14 q-8 2 -10 -6Z" fill={SKIN} stroke={INK} strokeWidth="2" />
    </Frame>
  ),
  porridge: () => (
    <Frame bg="#FFF6E6">
      <path d="M40 80 h100 a50 44 0 0 1 -100 0Z" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <ellipse cx="90" cy="80" rx="50" ry="10" fill="#F4E7C8" stroke={INK} strokeWidth="2.5" />
      <path d="M110 74 L150 30" stroke={BROWN} strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="108" cy="76" rx="9" ry="5" fill="#E3C99A" stroke={INK} strokeWidth="2" />
      <text x="70" y="140" fontSize="13" fontWeight="700" fill={BLUE}>
        식어서 후루룩!
      </text>
      <Kid x={190} y={90} s={0.9} mood="laugh" hair={ORANGE} />
      <Bubble x={160} y={20} w={62} h={32} tail="left">
        <text x="172" y="41" fontSize="14" fontWeight="700" fill={INK}>
          쟤는…
        </text>
      </Bubble>
    </Frame>
  ),
  calendar: () => (
    <Frame bg="#EAF2FC">
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${24 + i * 70} ${40 + i * 6})`} opacity={1 - i * 0.25}>
          <rect width="56" height="62" rx="8" fill="#fff" stroke={INK} strokeWidth="2.5" />
          <rect width="56" height="16" rx="8" fill={RED} />
          <text x="15" y="46" fontSize="22" fontWeight="800" fill={INK}>
            {i + 1}
          </text>
          <text x="31" y="46" fontSize="11" fontWeight="700" fill={INK}>
            달
          </text>
        </g>
      ))}
      <Bubble x={20} y={112} w={70} h={26} tail="none">
        <text x="32" y="130" fontSize="12" fontWeight="700" fill={INK}>
          소문 소문!
        </text>
      </Bubble>
      <Bubble x={158} y={116} w={62} h={24} tail="none" fill="#F5F7FA">
        <text x="172" y="133" fontSize="12" fontWeight="700" fill="#B5BFCC">
          …음?
        </text>
      </Bubble>
    </Frame>
  ),
  "day-night": () => (
    <Frame bg="#DDEFFF">
      <path d="M120 0 H222 a18 18 0 0 1 18 18 V132 a18 18 0 0 1 -18 18 H120Z" fill="#26305A" />
      <Sun x={40} y={32} />
      <Moon x={200} y={30} />
      <Star x={156} y={24} />
      <Star x={176} y={56} s={0.7} />
      <path d="M20 118 h80" stroke={GREEN} strokeWidth="6" strokeLinecap="round" />
      <Bird x={70} y={92} />
      <path d="M140 132 h80" stroke="#46507A" strokeWidth="6" strokeLinecap="round" />
      <Mouse x={180} y={110} />
      <Bubble x={84} y={52} w={72} h={26} tail="none">
        <text x="94" y="70" fontSize="12" fontWeight="700" fill={INK}>
          쉿, 비밀…
        </text>
      </Bubble>
    </Frame>
  ),
  gossip: () => (
    <Frame bg="#FCEFF4">
      <Kid x={46} y={100} hair={BROWN} />
      <Kid x={96} y={100} flip hair={ORANGE} mood="open" />
      <path d="M68 90 q6 -6 12 0" stroke={INK} strokeWidth="2" fill="none" />
      <Kid x={196} y={104} hair={PURPLE} mood="frown" />
      <Bubble x={140} y={18} w={84} h={40} tail="right">
        <text x="150" y="43" fontSize="12" fontWeight="700" fill={INK}>
          내 얘기 하나?
        </text>
      </Bubble>
      <Bubble x={24} y={22} w={66} h={30} tail="left" fill="#FFF7D6">
        <text x="34" y="42" fontSize="12" fontWeight="700" fill={INK}>
          소곤소곤
        </text>
      </Bubble>
    </Frame>
  ),
  coins: () => (
    <Frame bg="#FFF6E0">
      <Kid x={50} y={104} hair={BROWN} mood="smile" />
      <Bubble x={20} y={20} w={78} h={40} tail="left">
        <text x="32" y="45" fontSize="15" fontWeight="800" fill={GREEN}>
          미안해
        </text>
      </Bubble>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <ellipse cx={168} cy={128 - i * 12} rx="34" ry="9" fill={YELLOW} stroke={INK} strokeWidth="2.5" />
        </g>
      ))}
      <ellipse cx="168" cy="80" rx="34" ry="9" fill={YELLOW} stroke={INK} strokeWidth="2.5" />
      <rect x="162" y="77" width="12" height="6" fill="#fff" stroke={INK} strokeWidth="1.5" />
      <text x="140" y="50" fontSize="16" fontWeight="800" fill={ORANGE}>
        천 냥
      </text>
      <path d="M104 92 h22 l-6 -6 M126 92 l-6 6" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
    </Frame>
  ),
  mountain: () => (
    <Frame bg="#E4F4FA">
      <path d="M0 120 L60 40 L100 90 L150 30 L240 120 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#6FC28A" stroke={INK} strokeWidth="2.5" />
      <path d="M150 30 L130 56 L150 50 L168 58Z" fill="#fff" />
      <path d="M150 46 C140 70 170 80 150 100 S130 130 120 150" stroke={BLUE} strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M150 46 C140 70 170 80 150 100 S130 130 120 150" stroke="#BFE3FF" strokeWidth="3" fill="none" strokeDasharray="6 8" />
      <Bubble x={20} y={14} w={86} h={30} tail="none">
        <text x="30" y="34" fontSize="13" fontWeight="700" fill={BLUE}>
          술술 술술~
        </text>
      </Bubble>
    </Frame>
  ),
  heart: () => (
    <Frame bg="#FDECEF">
      <Kid x={56} y={100} hair={BROWN} />
      <Bubble x={98} y={22} w={120} h={72} tail="left">
        <Heart x={158} y={58} s={2.4} />
      </Bubble>
    </Frame>
  ),
  telephone: () => (
    <Frame bg="#EEF1FA">
      {[0, 1, 2, 3].map((i) => (
        <Kid key={i} x={34 + i * 58} y={118} s={0.7} hair={[BROWN, ORANGE, PURPLE, INK][i]} mood={i === 3 ? "open" : "smile"} />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={14 + i * 54} y={72 - i * 16} width={28 + i * 10} height={22 + i * 8} rx="10" fill={i === 3 ? "#FFE1DE" : "#fff"} stroke={INK} strokeWidth="2.5" />
      ))}
      <Zig x={205} y={47} s={0.9} color={RED} />
      <Heart x={28} y={83} s={0.6} />
    </Frame>
  ),
  seed: () => (
    <Frame bg="#EDF7E6">
      <Kid x={50} y={66} hair={BROWN} />
      <Bubble x={86} y={16} w={74} h={30} tail="left">
        <text x="96" y="36" fontSize="13" fontWeight="700" fill={GREEN}>
          할 수 있어!
        </text>
      </Bubble>
      <ellipse cx="124" cy="72" rx="6" ry="8" fill={BROWN} stroke={INK} strokeWidth="2" />
      <path d="M124 84 v14" stroke={INK} strokeWidth="2" strokeDasharray="3 4" />
      <path d="M0 118 H240 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#B98A5E" />
      <path d="M190 118 v-36" stroke={GREEN} strokeWidth="5" strokeLinecap="round" />
      <path d="M190 96 q-22 -4 -24 -22 q20 2 24 22Z M190 88 q20 -6 26 -24 q-22 4 -26 24Z" fill="#6FC28A" stroke={INK} strokeWidth="2" />
      <circle cx="190" cy="72" r="9" fill={YELLOW} stroke={INK} strokeWidth="2" />
    </Frame>
  ),
  footprints: () => (
    <Frame bg="#EAF2FC">
      <path d="M0 120 q60 -20 120 0 t120 0 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#9FD6A9" />
      <Bubble x={18} y={52} w={56} h={34} tail="none">
        <text x="30" y="74" fontSize="14" fontWeight="800" fill={INK}>
          말
        </text>
      </Bubble>
      <path d="M22 62 q-14 -12 -6 -24 q10 6 12 18Z M70 62 q14 -12 6 -24 q-10 6 -12 18Z" fill="#fff" stroke={INK} strokeWidth="2" />
      <path d="M80 70 C120 30 160 40 200 30" stroke={INK} strokeWidth="2.5" fill="none" strokeDasharray="5 7" />
      <rect x="186" y="44" width="40" height="30" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <path d="M182 46 L206 24 L230 46Z" fill={RED} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <text x="192" y="96" fontSize="12" fontWeight="700" fill={INK}>
        천 리!
      </text>
    </Frame>
  ),
  tongue: () => (
    <Frame bg="#FDECEF">
      <path d="M40 40 h70 v40 a35 40 0 0 1 -70 0Z" fill={PINK} stroke={INK} strokeWidth="2.5" />
      <path d="M75 50 v40" stroke="#D86A93" strokeWidth="3" strokeLinecap="round" />
      <g transform="translate(170 80) rotate(-20)">
        <rect x="-36" y="-7" width="72" height="14" fill="#fff" stroke={INK} strokeWidth="2.5" />
        <circle cx="-38" cy="-8" r="9" fill="#fff" stroke={INK} strokeWidth="2.5" />
        <circle cx="-38" cy="8" r="9" fill="#fff" stroke={INK} strokeWidth="2.5" />
        <circle cx="38" cy="-8" r="9" fill="#fff" stroke={INK} strokeWidth="2.5" />
        <circle cx="38" cy="8" r="9" fill="#fff" stroke={INK} strokeWidth="2.5" />
        <rect x="-34" y="-5" width="68" height="10" fill="#fff" />
        <path d="M-2 -8 l6 6 l-6 4 l6 6" stroke={RED} strokeWidth="3" fill="none" />
      </g>
      <text x="40" y="140" fontSize="13" fontWeight="700" fill={INK}>
        뼈 없음
      </text>
      <Zig x={128} y={60} s={0.8} color={RED} />
    </Frame>
  ),
  ruler: () => (
    <Frame bg="#FFF6E0">
      <rect x="24" y="96" width="192" height="30" rx="4" fill={YELLOW} stroke={INK} strokeWidth="2.5" />
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d={`M${38 + i * 18} 96 v${i % 3 === 0 ? 14 : 8}`} stroke={INK} strokeWidth="2" />
      ))}
      <text x="94" y="120" fontSize="12" fontWeight="800" fill={INK}>
        약 9cm
      </text>
      <path d="M38 70 h150 v14 a75 16 0 0 1 -150 0Z" fill={PINK} stroke={INK} strokeWidth="2.5" />
      <Kid x={208} y={48} s={0.7} mood="cry" hair={PURPLE} />
      <Zig x={196} y={86} s={0.6} color={RED} />
    </Frame>
  ),
  joke: () => (
    <Frame bg="#F1ECFA">
      <Kid x={64} y={92} s={1.2} mood="laugh" hair={BROWN} />
      <Kid x={178} y={92} s={1.2} mood="cry" hair={ORANGE} flip />
      <Bubble x={20} y={14} w={86} h={30} tail="left">
        <text x="30" y="34" fontSize="13" fontWeight="700" fill={INK}>
          장난이야~
        </text>
      </Bubble>
      <Zig x={122} y={86} s={1.1} color={RED} />
    </Frame>
  ),
  mouth: () => (
    <Frame bg="#E9F6EE">
      <Kid x={64} y={88} s={1.4} hair={BROWN} mood="frown" />
      <Bubble x={120} y={34} w={102} h={40} tail="left">
        <text x="132" y="59" fontSize="13" fontWeight="800" fill={GREEN}>
          제가 그랬어요
        </text>
      </Bubble>
      <path d="M124 112 h86" stroke={GREEN} strokeWidth="5" strokeLinecap="round" />
      <path d="M200 102 l12 10 l-12 10" stroke={GREEN} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <text x="140" y="138" fontSize="12" fontWeight="700" fill={INK}>
        바르게, 솔직하게
      </text>
    </Frame>
  ),
  axe: () => (
    <Frame bg="#FFEDE8">
      <path d="M30 30 h90 v40 a45 40 0 0 1 -90 0Z" fill={PINK} stroke={INK} strokeWidth="2.5" />
      <path d="M75 40 v36" stroke="#D86A93" strokeWidth="3" strokeLinecap="round" />
      <path d="M150 40 L200 120" stroke={BROWN} strokeWidth="9" strokeLinecap="round" />
      <path d="M150 40 q-6 -26 26 -30 q-4 22 6 30 q-14 10 -32 0Z" fill="#C9D2DE" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <text x="40" y="132" fontSize="13" fontWeight="700" fill={RED}>
        말이 도끼처럼!
      </text>
    </Frame>
  ),
  tiger: () => (
    <Frame bg="#EDF7E6">
      <rect x="170" y="40" width="22" height="100" fill={BROWN} stroke={INK} strokeWidth="2.5" />
      <circle cx="181" cy="34" r="34" fill="#6FC28A" stroke={INK} strokeWidth="2.5" />
      <g transform="translate(212 96)">
        <circle r="20" fill={ORANGE} stroke={INK} strokeWidth="2.5" />
        <circle cx="-14" cy="-16" r="6" fill={ORANGE} stroke={INK} strokeWidth="2.5" />
        <circle cx="14" cy="-16" r="6" fill={ORANGE} stroke={INK} strokeWidth="2.5" />
        <path d="M-4 -19 v6 M4 -19 v6 M-19 -2 h6 M19 -2 h-6" stroke={INK} strokeWidth="2.5" />
        <circle cx="-7" cy="-2" r="2.5" fill={INK} />
        <circle cx="7" cy="-2" r="2.5" fill={INK} />
        <ellipse cx="0" cy="8" rx="8" ry="6" fill="#fff" stroke={INK} strokeWidth="2" />
        <circle cx="0" cy="5" r="2" fill={INK} />
      </g>
      <Kid x={46} y={108} s={0.9} hair={BROWN} mood="open" />
      <Kid x={104} y={108} s={0.9} hair={PURPLE} mood="open" flip />
      <Bubble x={20} y={22} w={110} h={32} tail="left">
        <text x="30" y="43" fontSize="12" fontWeight="700" fill={INK}>
          호랑이 말이야…
        </text>
      </Bubble>
    </Frame>
  ),
  // ── 친구 ──
  "topic-chingu": () => (
    <Frame bg="#FFF0F3">
      <Kid x={92} y={92} s={1.4} hair={BROWN} mood="laugh" />
      <Kid x={148} y={92} s={1.4} hair={ORANGE} mood="laugh" flip />
      <path d="M70 128 q50 22 100 0" stroke={SKIN} strokeWidth="12" fill="none" strokeLinecap="round" />
      <path d="M70 128 q50 22 100 0" stroke={INK} strokeWidth="2.5" fill="none" strokeDasharray="0" opacity="0.4" />
      <Heart x={120} y={30} s={1.5} />
      <Heart x={46} y={40} s={0.9} fill={PINK} />
      <Heart x={196} y={44} s={0.9} fill={PINK} />
    </Frame>
  ),
  crab: () => (
    <Frame bg="#E4F4FA">
      <path d="M0 122 H240 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#E8D3B0" />
      <g transform="translate(70 100)">
        <ellipse rx="30" ry="18" fill={RED} stroke={INK} strokeWidth="2.5" />
        <path d="M-26 -8 q-14 -22 -4 -30 M26 -8 q14 -22 4 -30" stroke={INK} strokeWidth="2.5" fill="none" />
        <circle cx="-30" cy="-40" r="9" fill={RED} stroke={INK} strokeWidth="2.5" />
        <circle cx="30" cy="-40" r="9" fill={RED} stroke={INK} strokeWidth="2.5" />
        <circle cx="-8" cy="-6" r="3" fill={INK} />
        <circle cx="8" cy="-6" r="3" fill={INK} />
        <path d="M-6 4 q6 5 12 0" stroke={INK} strokeWidth="2" fill="none" />
        <path d="M-20 16 l-10 10 M20 16 l10 10 M-10 18 l-4 12 M10 18 l4 12" stroke={INK} strokeWidth="2.5" />
      </g>
      <g transform="translate(170 100)">
        <ellipse rx="34" ry="13" fill={ORANGE} stroke={INK} strokeWidth="2.5" />
        <path d="M30 0 l16 -8 v16Z" fill={ORANGE} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M-30 -4 q-12 -20 -2 -30" stroke={INK} strokeWidth="2.5" fill="none" />
        <ellipse cx="-34" cy="-38" rx="7" ry="10" fill={ORANGE} stroke={INK} strokeWidth="2.5" />
        <circle cx="-18" cy="-4" r="3" fill={INK} />
        <path d="M-14 6 q5 4 10 0" stroke={INK} strokeWidth="2" fill="none" />
        <path d="M-10 12 v10 M4 12 v10 M18 12 v10" stroke={INK} strokeWidth="2.5" />
      </g>
      <Bubble x={64} y={12} w={112} h={30} tail="none">
        <text x="76" y="32" fontSize="13" fontWeight="800" fill={INK}>
          우리는 같은 편!
        </text>
      </Bubble>
    </Frame>
  ),
  liver: () => (
    <Frame bg="#FFF3E8">
      <path d="M20 70 q10 -30 60 -24 q20 4 10 40 q-20 30 -60 10 q-14 -8 -10 -26Z" fill="#B5433B" stroke={INK} strokeWidth="2.5" />
      <text x="40" y="76" fontSize="14" fontWeight="800" fill="#fff">
        간
      </text>
      <ellipse cx="186" cy="74" rx="22" ry="30" fill="#6FC28A" stroke={INK} strokeWidth="2.5" />
      <text x="174" y="80" fontSize="13" fontWeight="800" fill={INK}>
        쓸개
      </text>
      <Kid x={124} y={64} s={0.75} mood="laugh" hair={PURPLE} />
      <path d="M96 100 C110 128 140 128 154 100" stroke={INK} strokeWidth="2.5" fill="none" strokeDasharray="5 6" />
      <path d="M150 104 l6 -6 l2 9" stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M154 40 C140 14 110 14 96 40" stroke={INK} strokeWidth="2.5" fill="none" strokeDasharray="5 6" />
      <path d="M100 36 l-6 6 l-2 -9" stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <text x="96" y="142" fontSize="12" fontWeight="700" fill={INK}>
        이쪽? 저쪽?
      </text>
    </Frame>
  ),
  hedgehog: () => (
    <Frame bg="#EDF7E6">
      {[70, 170].map((x, k) => (
        <g key={x} transform={`translate(${x} 100) scale(${k ? -1 : 1} 1)`}>
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} transform={`rotate(${-80 + i * 20})`} d="M-6 -28 L0 -46 L6 -28Z" fill={BROWN} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          ))}
          <ellipse rx="36" ry="28" fill="#B98A5E" stroke={INK} strokeWidth="2.5" />
          <ellipse cx="22" cy="8" rx="18" ry="14" fill={SKIN} stroke={INK} strokeWidth="2.5" />
          <circle cx="24" cy="2" r="2.5" fill={INK} />
          <circle cx="40" cy="8" r="3.5" fill={INK} />
          <path d="M22 14 q6 4 12 0" stroke={INK} strokeWidth="2" fill="none" />
        </g>
      ))}
      <Heart x={120} y={64} s={1.6} />
      <path d="M0 132 H240 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#9FD6A9" />
    </Frame>
  ),
  walk: () => (
    <Frame bg="#E4F4FA">
      <path d="M40 150 C60 110 180 120 200 56" stroke="#E8D3B0" strokeWidth="26" fill="none" strokeLinecap="round" />
      <rect x="186" y="30" width="34" height="26" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <path d="M182 32 L203 12 L224 32Z" fill={RED} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <text x="190" y="50" fontSize="10" fontWeight="800" fill={INK}>
        학교
      </text>
      <Kid x={66} y={102} s={0.85} hair={BROWN} mood="laugh" />
      <Kid x={118} y={100} s={0.85} hair={ORANGE} mood="open" flip />
      <Bubble x={16} y={20} w={92} h={30} tail="left">
        <text x="26" y="40" fontSize="12" fontWeight="700" fill={INK}>
          벌써 다 왔네!
        </text>
      </Bubble>
    </Frame>
  ),
  acorns: () => (
    <Frame bg="#FFF6E6">
      {[
        [80, 0],
        [160, 6],
      ].map(([x, dy]) => (
        <g key={x} transform={`translate(${x} ${92 + dy})`}>
          <ellipse cx="0" cy="10" rx="24" ry="30" fill="#C98A4B" stroke={INK} strokeWidth="2.5" />
          <path d="M-28 -12 q28 -26 56 0 q-28 10 -56 0Z" fill="#7A5230" stroke={INK} strokeWidth="2.5" />
          <path d="M0 -24 v-10" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M-12 6 L-4 10 M12 6 L4 10" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="-7" cy="13" r="2.5" fill={INK} />
          <circle cx="7" cy="13" r="2.5" fill={INK} />
          <path d="M-6 26 q6 -5 12 0" stroke={INK} strokeWidth="2" fill="none" />
        </g>
      ))}
      <path d="M50 52 h140" stroke={RED} strokeWidth="2.5" strokeDasharray="6 5" />
      <Bubble x={14} y={10} w={64} h={26} tail="none">
        <text x="22" y="28" fontSize="12" fontWeight="800" fill={INK}>
          내가 커!
        </text>
      </Bubble>
      <Bubble x={162} y={10} w={64} h={26} tail="none">
        <text x="170" y="28" fontSize="12" fontWeight="800" fill={INK}>
          내가 커!
        </text>
      </Bubble>
    </Frame>
  ),
  ink: () => (
    <Frame bg="#F3F3F6">
      <rect x="26" y="88" width="96" height="44" rx="10" fill="#5B5B66" stroke={INK} strokeWidth="2.5" />
      <ellipse cx="74" cy="104" rx="34" ry="9" fill="#1C1C24" />
      <rect x="84" y="40" width="18" height="56" rx="3" fill="#1C1C24" stroke={INK} strokeWidth="2.5" transform="rotate(18 93 68)" />
      <Kid x={178} y={66} s={0.9} hair={BROWN} mood="open" />
      <g transform="translate(160 112)">
        <path d="M-12 0 q-4 -16 6 -18 q4 -8 10 0 q8 -2 8 8 q2 14 -10 16Z" fill="#2B2B3A" stroke={INK} strokeWidth="2" />
      </g>
      <g transform="translate(200 112)">
        <path d="M-12 0 q-4 -16 6 -18 q4 -8 10 0 q8 -2 8 8 q2 14 -10 16Z" fill="#2B2B3A" stroke={INK} strokeWidth="2" />
      </g>
      <text x="150" y="146" fontSize="12" fontWeight="700" fill={INK}>
        앗, 손이 까매!
      </text>
    </Frame>
  ),
  water: () => (
    <Frame bg="#E4F4FA">
      <path d="M0 50 q30 -8 60 0 t60 0 t60 0 t60 0 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#BFE7FF" stroke={BLUE} strokeWidth="2.5" />
      {[
        [40, 80],
        [96, 110],
        [150, 76],
      ].map(([x, y]) => (
        <Star key={`${x}`} x={x} y={y} s={1.2} />
      ))}
      <g transform="translate(206 104)">
        <ellipse rx="18" ry="10" fill={ORANGE} stroke={INK} strokeWidth="2.5" />
        <path d="M16 0 l12 -9 v18Z" fill={ORANGE} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="-8" cy="-2" r="2.5" fill={INK} />
      </g>
      <path d="M176 104 h-18 M180 92 h-14 M180 116 h-14" stroke={BLUE} strokeWidth="2.5" strokeLinecap="round" />
      <text x="20" y="34" fontSize="12" fontWeight="700" fill={INK}>
        너무 맑아서 숨을 곳이 없어…
      </text>
    </Frame>
  ),
  needle: () => (
    <Frame bg="#F1ECFA">
      <g transform="rotate(-20 90 76)">
        <path d="M40 76 L150 76 L156 76" stroke="#9AA3B2" strokeWidth="6" strokeLinecap="round" />
        <path d="M150 73 l14 3 l-14 3Z" fill="#9AA3B2" />
        <ellipse cx="48" cy="76" rx="7" ry="3" fill="#F1ECFA" stroke="#9AA3B2" strokeWidth="2" />
      </g>
      <path d="M58 92 C30 110 40 140 90 132 S170 118 200 136" stroke={RED} strokeWidth="4" fill="none" strokeLinecap="round" />
      <rect x="188" y="110" width="34" height="34" rx="6" fill={RED} stroke={INK} strokeWidth="2.5" />
      <circle cx="198" cy="124" r="2.5" fill="#fff" />
      <circle cx="212" cy="124" r="2.5" fill="#fff" />
      <Bubble x={150} y={18} w={74} h={28} tail="none">
        <text x="160" y="37" fontSize="12" fontWeight="800" fill={INK}>
          같이 가자~
        </text>
      </Bubble>
    </Frame>
  ),
  branch: () => (
    <Frame bg="#E9F6EE">
      <rect x="108" y="40" width="22" height="110" fill={BROWN} stroke={INK} strokeWidth="2.5" />
      <path d="M110 80 L40 60" stroke={BROWN} strokeWidth="9" strokeLinecap="round" />
      <path d="M48 52 l-6 -10 M70 58 l-4 -12 M58 64 l2 12" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M78 70 l6 4 l-4 6" stroke={RED} strokeWidth="3" fill="none" />
      <path d="M128 70 L206 54" stroke={BROWN} strokeWidth="9" strokeLinecap="round" />
      <circle cx="206" cy="46" r="14" fill="#6FC28A" stroke={INK} strokeWidth="2.5" />
      <circle cx="176" cy="48" r="11" fill="#6FC28A" stroke={INK} strokeWidth="2.5" />
      <Bird x={168} y={36} />
      <circle cx="60" cy="40" r="14" fill="#FFE1DE" stroke={INK} strokeWidth="2.5" />
      <path d="M53 33 L67 47 M67 33 L53 47" stroke={RED} strokeWidth="3.5" strokeLinecap="round" />
      <text x="140" y="104" fontSize="12" fontWeight="700" fill={INK}>
        여기가 좋겠다!
      </text>
    </Frame>
  ),
  help: () => (
    <Frame bg="#EAF2FC">
      <Kid x={74} y={104} s={0.95} hair={PURPLE} mood="cry" />
      <rect x="54" y="128" width="40" height="10" rx="5" fill="#fff" stroke={INK} strokeWidth="2" transform="rotate(-8 74 133)" />
      <path d="M70 128 v10 M78 127 v10" stroke={PINK} strokeWidth="2" />
      <Kid x={168} y={84} s={0.95} hair={BROWN} mood="smile" flip />
      <path d="M146 104 C130 112 112 110 98 104" stroke={SKIN} strokeWidth="10" strokeLinecap="round" fill="none" />
      <path d="M146 104 C130 112 112 110 98 104" stroke={INK} strokeWidth="2" fill="none" opacity="0.5" />
      <Bubble x={150} y={16} w={80} h={30} tail="left">
        <text x="160" y="36" fontSize="12" fontWeight="800" fill={GREEN}>
          같이 가자!
        </text>
      </Bubble>
      <Heart x={122} y={70} s={0.9} />
    </Frame>
  ),
  share: () => (
    <Frame bg="#FFF6E0">
      <g transform="rotate(-8 80 80)">
        <rect x="40" y="56" width="70" height="46" rx="4" fill="#7A4A2A" stroke={INK} strokeWidth="2.5" />
        <path d="M63 56 v46 M86 56 v46 M40 79 h70" stroke="#5B3520" strokeWidth="2" />
      </g>
      <g transform="rotate(8 160 80)">
        <rect x="130" y="56" width="70" height="46" rx="4" fill="#7A4A2A" stroke={INK} strokeWidth="2.5" />
        <path d="M153 56 v46 M176 56 v46 M130 79 h70" stroke="#5B3520" strokeWidth="2" />
      </g>
      <text x="108" y="44" fontSize="22" fontWeight="800" fill={ORANGE}>
        ½
      </text>
      <Kid x={50} y={128} s={0.6} hair={BROWN} mood="laugh" />
      <Kid x={190} y={128} s={0.6} hair={ORANGE} mood="laugh" flip />
      <text x="88" y="136" fontSize="12" fontWeight="800" fill={INK}>
        반씩 나눠요
      </text>
    </Frame>
  ),
  follow: () => (
    <Frame bg="#E9F6EE">
      <path d="M150 54 L184 22 L218 54Z M170 54 L196 30 L226 54Z" fill="#9FD6A9" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <text x="166" y="72" fontSize="12" fontWeight="800" fill={INK}>
        강남
      </text>
      <path d="M20 120 C80 120 120 100 190 78" stroke="#E8D3B0" strokeWidth="18" fill="none" strokeLinecap="round" />
      <Kid x={124} y={92} s={0.75} hair={ORANGE} mood="laugh" flip />
      <Kid x={64} y={108} s={0.75} hair={BROWN} mood="open" flip />
      <Bubble x={14} y={20} w={96} h={30} tail="left">
        <text x="24" y="40" fontSize="12" fontWeight="700" fill={INK}>
          나도 같이 갈래!
        </text>
      </Bubble>
    </Frame>
  ),
  "old-friends": () => (
    <Frame bg="#FCEFF4">
      <rect x="20" y="22" width="86" height="64" rx="6" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <Kid x={48} y={58} s={0.5} hair={BROWN} />
      <Kid x={78} y={58} s={0.5} hair={ORANGE} flip />
      <text x="30" y="100" fontSize="11" fontWeight="700" fill={INK}>
        유치원 때 우리
      </text>
      <Kid x={150} y={100} s={0.85} hair={BROWN} mood="laugh" />
      <Kid x={200} y={100} s={0.85} hair={ORANGE} mood="laugh" flip />
      <Heart x={175} y={52} s={1.1} />
      <path d="M150 140 h50" stroke={INK} strokeWidth="0" />
    </Frame>
  ),
  // ── 배움 ──
  "topic-baeum": () => (
    <Frame bg="#FFF3E6">
      {[0, 1, 2].map((i) => (
        <rect key={i} x={24 + i * 4} y={118 - i * 18} width="86" height="16" rx="3" fill={[BLUE, RED, GREEN][i]} stroke={INK} strokeWidth="2.5" />
      ))}
      <Kid x={150} y={62} s={1.1} hair={BROWN} mood="laugh" />
      <g transform="translate(196 34)">
        <circle r="16" fill={YELLOW} stroke={INK} strokeWidth="2.5" />
        <rect x="-7" y="14" width="14" height="10" rx="2" fill="#C9D2DE" stroke={INK} strokeWidth="2" />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <path key={a} transform={`rotate(${a})`} d="M0 -22 v-7" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" />
        ))}
      </g>
      <path d="M118 136 h64 v-30 h-64Z" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <path d="M150 106 v30 M126 116 h18 M126 124 h18 M156 116 h18 M156 124 h18" stroke={INK} strokeWidth="2" />
    </Frame>
  ),
  sickle: () => (
    <Frame bg="#EDF7E6">
      <path d="M30 40 L96 40" stroke="#9AA3B2" strokeWidth="10" strokeLinecap="round" />
      <path d="M96 40 L96 124" stroke={BROWN} strokeWidth="10" strokeLinecap="round" />
      <text x="120" y="84" fontSize="56" fontWeight="800" fill={INK}>
        ㄱ
      </text>
      <Kid x={196} y={96} s={0.9} hair={ORANGE} mood="open" />
      <text x="186" y="50" fontSize="28" fontWeight="800" fill={PURPLE}>
        ?
      </text>
    </Frame>
  ),
  wheel: () => (
    <Frame bg="#FFF6E6">
      <circle cx="120" cy="78" r="58" fill="none" stroke={BROWN} strokeWidth="8" />
      <circle cx="120" cy="78" r="58" fill="none" stroke={INK} strokeWidth="2" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} transform={`rotate(${i * 30} 120 78)`} d="M120 20 v8" stroke={INK} strokeWidth="2.5" />
      ))}
      <path d="M120 136 v12 M100 148 h40" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <g transform="translate(120 116)">
        <path d="M18 0 q26 -10 18 -36 q-10 14 -22 16Z" fill="#C98A4B" stroke={INK} strokeWidth="2" />
        <ellipse rx="22" ry="14" fill="#B5783E" stroke={INK} strokeWidth="2.5" />
        <circle cx="-18" cy="-10" r="10" fill="#B5783E" stroke={INK} strokeWidth="2.5" />
        <circle cx="-22" cy="-12" r="2" fill={INK} />
        <path d="M-12 -20 l2 -6 l4 5" fill="#B5783E" stroke={INK} strokeWidth="2" />
      </g>
      <path d="M60 60 q-12 18 0 36 M180 60 q12 18 0 36" stroke={ORANGE} strokeWidth="3" fill="none" strokeLinecap="round" />
      <text x="8" y="144" fontSize="11" fontWeight="700" fill={INK}>
        빙글빙글… 제자리
      </text>
    </Frame>
  ),
  stairs: () => (
    <Frame bg="#EAF2FC">
      <path d="M20 140 h40 v-20 h40 v-20 h40 v-20 h40 v-20 h40 v80Z" fill="#C9D2DE" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <Kid x={104} y={80} s={0.7} hair={BROWN} mood="smile" />
      <Star x={214} y={34} s={2} />
      <text x="190" y="20" fontSize="11" fontWeight="800" fill={INK}>
        목표!
      </text>
      <g transform="translate(46 50)">
        <circle r="18" fill="#FFE1DE" stroke={INK} strokeWidth="2.5" />
        <path d="M-9 -9 L9 9 M9 -9 L-9 9" stroke={RED} strokeWidth="4" strokeLinecap="round" />
      </g>
      <text x="22" y="86" fontSize="11" fontWeight="700" fill={RED}>
        지름길 없음
      </text>
    </Frame>
  ),
  eye: () => (
    <Frame bg="#E9F6EE">
      <g transform="translate(64 64)">
        <path d="M-10 -26 q30 -6 30 24 q0 22 -18 26 q-6 -12 -14 -12" fill={SKIN} stroke={INK} strokeWidth="2.5" />
        <path d="M0 -12 q10 0 8 12" stroke={INK} strokeWidth="2" fill="none" />
      </g>
      <text x="40" y="122" fontSize="16" fontWeight="800" fill={INK}>
        듣기 ×100
      </text>
      <text x="112" y="76" fontSize="24" fontWeight="800" fill={RED}>
        {"<"}
      </text>
      <g transform="translate(180 64)">
        <path d="M-34 0 q34 -30 68 0 q-34 30 -68 0Z" fill="#fff" stroke={INK} strokeWidth="2.5" />
        <circle r="12" fill={BLUE} stroke={INK} strokeWidth="2" />
        <circle r="5" fill={INK} />
        <circle cx="4" cy="-4" r="2" fill="#fff" />
      </g>
      <text x="152" y="122" fontSize="16" fontWeight="800" fill={GREEN}>
        보기 ×1
      </text>
    </Frame>
  ),
  grandma: () => (
    <Frame bg="#FCEFF4">
      <Kid x={84} y={92} s={1.3} hair="#D6D6E0" mood="smile" />
      <circle cx="75" cy="92" r="7" fill="none" stroke={INK} strokeWidth="2" />
      <circle cx="93" cy="92" r="7" fill="none" stroke={INK} strokeWidth="2" />
      <path d="M82 92 h4" stroke={INK} strokeWidth="2" />
      <rect x="132" y="70" width="40" height="66" rx="7" fill={INK} stroke={INK} strokeWidth="2.5" />
      <rect x="137" y="76" width="30" height="50" rx="3" fill="#BFE7FF" />
      <Kid x={152} y={100} s={0.45} hair={BROWN} mood="laugh" />
      <Bubble x={132} y={14} w={92} h={30} tail="left">
        <text x="144" y="34" fontSize="12" fontWeight="800" fill={GREEN}>
          아직 배우는 중!
        </text>
      </Bubble>
    </Frame>
  ),
  "book-mold": () => (
    <Frame bg="#EEF1FA">
      <Kid x={70} y={88} s={1.4} hair={BROWN} mood="frown" />
      {[
        [56, 62],
        [82, 58],
        [70, 70],
      ].map(([x, y]) => (
        <circle key={`${x}`} cx={x} cy={y} r="6" fill="#8BC34A" stroke={INK} strokeWidth="1.5" />
      ))}
      <path d="M140 96 l40 -12 l40 12 v40 l-40 -10 l-40 10Z" fill="#fff" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M180 84 v42" stroke={INK} strokeWidth="2" />
      <text x="150" y="60" fontSize="13" fontWeight="800" fill={INK}>
        사흘째…
      </text>
      <text x="150" y="76" fontSize="11" fontWeight="700" fill={PURPLE}>
        책아, 미안!
      </text>
    </Frame>
  ),
  "dog-school": () => (
    <Frame bg="#FFF6E6">
      <path d="M20 60 L120 24 L220 60Z" fill="#7A5230" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="36" y="60" width="168" height="76" fill="#F4E7C8" stroke={INK} strokeWidth="2.5" />
      <text x="96" y="50" fontSize="13" fontWeight="800" fill="#fff">
        서당
      </text>
      <g transform="translate(120 108)">
        <ellipse cx="0" cy="12" rx="26" ry="16" fill="#E8C08A" stroke={INK} strokeWidth="2.5" />
        <circle cx="0" cy="-12" r="16" fill="#E8C08A" stroke={INK} strokeWidth="2.5" />
        <ellipse cx="-14" cy="-14" rx="6" ry="11" fill={BROWN} stroke={INK} strokeWidth="2" />
        <ellipse cx="14" cy="-14" rx="6" ry="11" fill={BROWN} stroke={INK} strokeWidth="2" />
        <circle cx="-5" cy="-14" r="2" fill={INK} />
        <circle cx="5" cy="-14" r="2" fill={INK} />
        <ellipse cx="0" cy="-6" rx="4" ry="3" fill={INK} />
        <path d="M-4 -1 q4 5 8 0" stroke={INK} strokeWidth="2" fill="none" />
      </g>
      <text x="152" y="92" fontSize="20" fill={PURPLE}>
        ♪
      </text>
      <text x="166" y="80" fontSize="16" fill={PURPLE}>
        ♫
      </text>
      <rect x="50" y="76" width="30" height="40" rx="3" fill="#fff" stroke={INK} strokeWidth="2" />
      <path d="M58 84 v26 M66 84 v26 M74 84 v26" stroke={INK} strokeWidth="1.5" />
    </Frame>
  ),
  listen: () => (
    <Frame bg="#E4F4FA">
      <Kid x={64} y={108} s={0.7} hair={ORANGE} mood="open" />
      <Kid x={170} y={92} s={1.1} hair={BROWN} mood="smile" flip />
      <path d="M190 86 q14 -6 12 10 q-2 10 -12 8" fill={SKIN} stroke={INK} strokeWidth="2.5" />
      <Bubble x={20} y={22} w={104} h={34} tail="left">
        <text x="30" y="44" fontSize="11" fontWeight="800" fill={INK}>
          신발 끈 풀렸어!
        </text>
      </Bubble>
      <path d="M128 72 q8 -4 16 0 M126 64 q12 -8 22 0" stroke={GREEN} strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </Frame>
  ),
  cow: () => (
    <Frame bg="#EDF7E6">
      <g transform="translate(170 92)">
        <ellipse cx="0" cy="0" rx="36" ry="30" fill="#fff" stroke={INK} strokeWidth="2.5" />
        <ellipse cx="-14" cy="-8" rx="10" ry="8" fill={INK} />
        <ellipse cx="0" cy="16" rx="20" ry="12" fill={PINK} stroke={INK} strokeWidth="2.5" />
        <circle cx="-6" cy="16" r="2.5" fill={INK} />
        <circle cx="6" cy="16" r="2.5" fill={INK} />
        <path d="M-12 -6 h6 M6 -6 h6" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
        <ellipse cx="-42" cy="-12" rx="14" ry="7" fill="#fff" stroke={INK} strokeWidth="2.5" />
        <ellipse cx="42" cy="-12" rx="14" ry="7" fill="#fff" stroke={INK} strokeWidth="2.5" />
        <path d="M-22 -26 q-4 -14 6 -16 M22 -26 q4 -14 -6 -16" stroke="#C9B48E" strokeWidth="5" fill="none" strokeLinecap="round" />
      </g>
      <Kid x={52} y={104} s={0.85} hair={BROWN} mood="open" />
      <rect x="62" y="110" width="40" height="28" rx="3" fill="#F4E7C8" stroke={INK} strokeWidth="2" />
      <Bubble x={150} y={14} w={70} h={28} tail="none">
        <text x="160" y="33" fontSize="12" fontWeight="800" fill={INK}>
          음매~?
        </text>
      </Bubble>
    </Frame>
  ),
  watermelon: () => (
    <Frame bg="#FFF0F3">
      <ellipse cx="96" cy="86" rx="58" ry="46" fill={GREEN} stroke={INK} strokeWidth="2.5" />
      {[-30, -10, 10, 30].map((dx) => (
        <path key={dx} d={`M${96 + dx} 42 q${dx > 0 ? 10 : -10} 44 0 88`} stroke="#1E6B35" strokeWidth="4" fill="none" />
      ))}
      <Kid x={190} y={86} s={0.9} hair={ORANGE} mood="open" flip />
      <path d="M160 92 q-6 4 -8 0" fill={PINK} stroke={INK} strokeWidth="2" />
      <ellipse cx="156" cy="94" rx="8" ry="5" fill={PINK} stroke={INK} strokeWidth="2" />
      <text x="140" y="140" fontSize="12" fontWeight="700" fill={INK}>
        속은 무슨 맛?
      </text>
    </Frame>
  ),
  start: () => (
    <Frame bg="#EAF2FC">
      <path d="M0 116 H240 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#E8D3B0" />
      <path d="M30 116 v-50" stroke={INK} strokeWidth="3" />
      <path d="M30 66 h28 l-6 8 l6 8 h-28" fill={RED} stroke={INK} strokeWidth="2" />
      <text x="22" y="140" fontSize="11" fontWeight="800" fill={INK}>
        출발
      </text>
      <path d="M120 116 v-50" stroke={INK} strokeWidth="3" />
      <path d="M120 66 h34 l-6 8 l6 8 h-34" fill={YELLOW} stroke={INK} strokeWidth="2" />
      <text x="126" y="80" fontSize="12" fontWeight="800" fill={INK}>
        반!
      </text>
      <path d="M210 116 v-50" stroke={INK} strokeWidth="3" />
      <path d="M210 66 h20 v16 h-20" fill={GREEN} stroke={INK} strokeWidth="2" />
      <Kid x={78} y={92} s={0.8} hair={BROWN} mood="laugh" />
      <path d="M48 84 h-14 M50 96 h-18" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
    </Frame>
  ),
  well: () => (
    <Frame bg="#E4F4FA">
      <circle cx="120" cy="40" r="22" fill="#BFE7FF" stroke={BLUE} strokeWidth="2.5" />
      <path d="M70 60 h100 v86 h-100Z" fill="#8C9AAF" stroke={INK} strokeWidth="2.5" />
      <path d="M80 60 h80 v86 h-80Z" fill="#46507A" />
      {[80, 100, 120].map((y) => (
        <path key={y} d={`M70 ${y} h10 M160 ${y} h10`} stroke={INK} strokeWidth="2" />
      ))}
      <g transform="translate(120 118)">
        <ellipse rx="20" ry="13" fill="#6FC28A" stroke={INK} strokeWidth="2.5" />
        <circle cx="-9" cy="-12" r="7" fill="#6FC28A" stroke={INK} strokeWidth="2.5" />
        <circle cx="9" cy="-12" r="7" fill="#6FC28A" stroke={INK} strokeWidth="2.5" />
        <circle cx="-9" cy="-13" r="3" fill={INK} />
        <circle cx="9" cy="-13" r="3" fill={INK} />
        <path d="M-8 2 q8 6 16 0" stroke={INK} strokeWidth="2" fill="none" />
      </g>
      <Bubble x={176} y={84} w={56} h={42} tail="none">
        <text x="184" y="102" fontSize="10" fontWeight="800" fill={INK}>
          하늘은
        </text>
        <text x="184" y="117" fontSize="10" fontWeight="800" fill={INK}>
          동그래!
        </text>
      </Bubble>
    </Frame>
  ),
  elephant: () => (
    <Frame bg="#F1ECFA">
      <g transform="translate(120 74)">
        <ellipse rx="50" ry="36" fill="#B9B9C6" stroke={INK} strokeWidth="2.5" />
        <rect x="-36" y="24" width="16" height="34" fill="#B9B9C6" stroke={INK} strokeWidth="2.5" />
        <rect x="20" y="24" width="16" height="34" fill="#B9B9C6" stroke={INK} strokeWidth="2.5" />
        <circle cx="-44" cy="-14" r="22" fill="#B9B9C6" stroke={INK} strokeWidth="2.5" />
        <ellipse cx="-30" cy="-16" rx="12" ry="18" fill="#D6D6E0" stroke={INK} strokeWidth="2.5" />
        <circle cx="-52" cy="-18" r="2.5" fill={INK} />
        <path d="M-62 -4 q-10 30 4 40" stroke="#B9B9C6" strokeWidth="10" fill="none" strokeLinecap="round" />
        <path d="M-62 -4 q-10 30 4 40" stroke={INK} strokeWidth="2" fill="none" opacity="0.5" />
      </g>
      <Kid x={30} y={122} s={0.6} hair={BROWN} mood="open" />
      <path d="M18 118 h24" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <Kid x={188} y={128} s={0.6} hair={ORANGE} mood="open" flip />
      <path d="M176 124 h24" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <Bubble x={8} y={14} w={66} h={26} tail="none">
        <text x="16" y="32" fontSize="11" fontWeight="800" fill={INK}>
          뱀이다!
        </text>
      </Bubble>
      <Bubble x={168} y={14} w={66} h={26} tail="none">
        <text x="174" y="32" fontSize="11" fontWeight="800" fill={INK}>
          기둥이다!
        </text>
      </Bubble>
    </Frame>
  ),
  bulb: () => (
    <Frame bg="#FFF6E0">
      <g transform="translate(70 70)">
        <circle r="30" fill={YELLOW} stroke={INK} strokeWidth="2.5" />
        <rect x="-12" y="26" width="24" height="16" rx="3" fill="#C9D2DE" stroke={INK} strokeWidth="2.5" />
        <path d="M-8 8 q8 -18 16 0" stroke={ORANGE} strokeWidth="3" fill="none" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <path key={a} transform={`rotate(${a})`} d="M0 -38 v-8" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" />
        ))}
      </g>
      <text x="124" y="84" fontSize="30" fontWeight="800" fill={INK}>
        1 → 10
      </text>
      <text x="130" y="116" fontSize="12" fontWeight="700" fill={INK}>
        아하! 알겠다!
      </text>
    </Frame>
  ),
  "one-two": () => (
    <Frame bg="#EEF1FA">
      <Kid x={70} y={90} s={1.1} hair={BROWN} mood="smile" />
      <path d="M44 70 v32 M96 70 v32" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M100 86 h34" stroke={INK} strokeWidth="2.5" strokeDasharray="4 5" />
      <text x="140" y="100" fontSize="40" fontWeight="800" fill={BLUE}>
        1
      </text>
      <text x="196" y="60" fontSize="34" fontWeight="800" fill="#C9D2DE">
        2
      </text>
      <text x="186" y="126" fontSize="34" fontWeight="800" fill="#C9D2DE">
        3
      </text>
    </Frame>
  ),
  ear: () => (
    <Frame bg="#FFEDE8">
      <Kid x={120} y={84} s={1.5} hair={BROWN} mood="smile" />
      <path d="M84 84 q-8 -4 -8 6 q0 8 8 6" fill={SKIN} stroke={INK} strokeWidth="2.5" />
      <path d="M156 84 q8 -4 8 6 q0 8 -8 6" fill={SKIN} stroke={INK} strokeWidth="2.5" />
      <path d="M16 88 h50" stroke={BLUE} strokeWidth="4" strokeLinecap="round" />
      <path d="M58 80 l10 8 l-10 8" stroke={BLUE} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M172 88 h50" stroke={RED} strokeWidth="4" strokeLinecap="round" strokeDasharray="6 6" />
      <path d="M214 80 l10 8 l-10 8" stroke={RED} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <text x="12" y="76" fontSize="11" fontWeight="800" fill={BLUE}>
        준비물!
      </text>
      <text x="176" y="76" fontSize="11" fontWeight="800" fill={RED}>
        슝~
      </text>
    </Frame>
  ),
  // ── 노력 ──
  "topic-noryeok": () => (
    <Frame bg="#EDF7E6">
      <path d="M20 140 L120 30 L220 140Z" fill="#9FD6A9" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M120 30 v-18" stroke={INK} strokeWidth="2.5" />
      <path d="M120 12 h22 l-6 6 l6 6 h-22" fill={RED} stroke={INK} strokeWidth="2" />
      <path d="M60 120 q30 -10 40 -40 t40 -30" stroke="#fff" strokeWidth="3" fill="none" strokeDasharray="5 6" />
      <Kid x={96} y={84} s={0.75} hair={BROWN} mood="laugh" />
      <text x="164" y="58" fontSize="13" fontWeight="800" fill={INK}>
        영차 영차!
      </text>
    </Frame>
  ),
  rainbow: () => (
    <Frame bg="#EAF2FC">
      {[RED, ORANGE, YELLOW, GREEN, BLUE, PURPLE].map((c, i) => (
        <path key={c} d={`M${96 + i * 7} 140 A${66 - i * 7} ${66 - i * 7} 0 0 1 ${228 - i * 7} 140`} stroke={c} strokeWidth="7" fill="none" />
      ))}
      <path d="M10 40 q20 -18 40 0 q20 -10 30 6 q14 2 10 16 h-80 q-14 -10 0 -22Z" fill="#9AA3B2" stroke={INK} strokeWidth="2" />
      {[24, 44, 64].map((x) => (
        <path key={x} d={`M${x} 70 l-4 10`} stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      ))}
      <Kid x={60} y={118} s={0.8} hair={BROWN} mood="laugh" />
      <Sun x={214} y={28} r={12} />
    </Frame>
  ),
  tower: () => (
    <Frame bg="#FFF6E6">
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={70 + i * 8} y={130 - i * 22} width={100 - i * 16} height="20" rx="3" fill={["#C9B48E", "#D9BE90", "#E8D3B0", "#F4E7C8", "#FFF6E0"][i]} stroke={INK} strokeWidth="2.5" />
      ))}
      <path d="M120 20 l-12 22 h24Z" fill={RED} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <Kid x={200} y={104} s={0.8} hair={ORANGE} mood="laugh" flip />
      <Heart x={190} y={60} s={1} />
    </Frame>
  ),
  "rolling-stone": () => (
    <Frame bg="#E9F6EE">
      <path d="M0 120 L240 96 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#B98A5E" />
      <circle cx="60" cy="104" r="22" fill="#9AA3B2" stroke={INK} strokeWidth="2.5" />
      <path d="M48 96 q12 -8 24 0" stroke={INK} strokeWidth="2" fill="none" />
      <path d="M90 92 q10 -6 20 0 M90 104 q8 -4 16 0" stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <circle cx="190" cy="80" r="22" fill="#9AA3B2" stroke={INK} strokeWidth="2.5" />
      <path d="M170 70 q6 -12 20 -10 q-4 8 6 10 q-10 6 -26 0Z M176 92 q10 6 26 -2" fill="#6FC28A" stroke={INK} strokeWidth="2" />
      <text x="40" y="60" fontSize="12" fontWeight="800" fill={GREEN}>
        데굴데굴 깨끗!
      </text>
      <text x="166" y="40" fontSize="12" fontWeight="800" fill={INK}>
        이끼…
      </text>
    </Frame>
  ),
  beads: () => (
    <Frame bg="#FCEFF4">
      {[
        [30, 110, RED],
        [52, 124, BLUE],
        [44, 100, YELLOW],
        [68, 112, GREEN],
        [26, 128, PURPLE],
      ].map(([x, y, c], i) => (
        <circle key={i} cx={x as number} cy={y as number} r="8" fill={c as string} stroke={INK} strokeWidth="2" />
      ))}
      <path d="M104 86 h26 l-6 -6 M130 86 l-6 6" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M150 40 C140 90 160 130 190 130 S230 90 220 40" stroke={INK} strokeWidth="2" fill="none" />
      {Array.from({ length: 11 }, (_, i) => {
        const t = i / 10;
        const x = 150 + (220 - 150) * t;
        const y = 40 + Math.sin(t * Math.PI) * 88;
        return <circle key={i} cx={x} cy={y} r="7" fill={[RED, BLUE, YELLOW, GREEN, PURPLE][i % 5]} stroke={INK} strokeWidth="2" />;
      })}
      <Star x={186} y={26} s={1.5} />
    </Frame>
  ),
  grind: () => (
    <Frame bg="#EEF1FA">
      <rect x="20" y="100" width="120" height="26" rx="6" fill="#9AA3B2" stroke={INK} strokeWidth="2.5" />
      <rect x="40" y="70" width="70" height="30" rx="4" fill="#5B5B66" stroke={INK} strokeWidth="2.5" />
      <path d="M140 88 h22 l-6 -6 M162 88 l-6 6" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M180 120 L214 46" stroke="#9AA3B2" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="211" cy="54" rx="2" ry="4" fill="#EEF1FA" stroke="#9AA3B2" strokeWidth="1.5" transform="rotate(25 211 54)" />
      <Star x={222} y={36} />
      <text x="30" y="40" fontSize="12" fontWeight="800" fill={INK}>
        쓱싹쓱싹 매일매일
      </text>
    </Frame>
  ),
  "mountain-sea": () => (
    <Frame bg="#E4F4FA">
      <path d="M0 130 L60 40 L120 130Z" fill="#6FC28A" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <g transform="translate(60 92)">
        <ellipse rx="12" ry="8" fill={BROWN} stroke={INK} strokeWidth="2" />
        <path d="M10 -2 q20 -10 30 -2" stroke={RED} strokeWidth="3" fill="none" />
        <circle cx="-10" cy="-8" r="6" fill={GREEN} stroke={INK} strokeWidth="2" />
      </g>
      <path d="M120 100 q15 -8 30 0 t30 0 t30 0 t30 0 V132 a18 18 0 0 1 -18 18 H120Z" fill="#5BB5F0" stroke={INK} strokeWidth="2.5" />
      <g transform="translate(180 124)">
        <ellipse rx="14" ry="8" fill={ORANGE} stroke={INK} strokeWidth="2" />
        <path d="M12 0 l10 -7 v14Z" fill={ORANGE} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      </g>
      <text x="30" y="24" fontSize="12" fontWeight="800" fill={INK}>
        꿩은 산에
      </text>
      <text x="150" y="80" fontSize="12" fontWeight="800" fill={INK}>
        물고기는 바다에
      </text>
    </Frame>
  ),
  chop: () => (
    <Frame bg="#EDF7E6">
      <rect x="150" y="40" width="26" height="100" fill={BROWN} stroke={INK} strokeWidth="2.5" />
      <circle cx="163" cy="34" r="30" fill="#6FC28A" stroke={INK} strokeWidth="2.5" />
      <path d="M150 104 l12 -6 l-12 -4" fill="#F4E7C8" stroke={INK} strokeWidth="2" />
      <Kid x={70} y={96} s={0.95} hair={BROWN} mood="angry" />
      <path d="M96 100 L132 84" stroke={BROWN} strokeWidth="6" strokeLinecap="round" />
      <path d="M132 84 q8 -14 14 -4 q-4 10 -14 4Z" fill="#C9D2DE" stroke={INK} strokeWidth="2" />
      <text x="40" y="40" fontSize="13" fontWeight="800" fill={INK}>
        여덟, 아홉, 열!
      </text>
    </Frame>
  ),
  dig: () => (
    <Frame bg="#FFF6E6">
      <path d="M0 70 H240 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#B98A5E" />
      {[30, 70, 200].map((x) => (
        <ellipse key={x} cx={x} cy="78" rx="14" ry="5" fill="#8A6040" />
      ))}
      <path d="M120 70 v76" stroke="#5BB5F0" strokeWidth="22" />
      <path d="M120 70 v76" stroke={INK} strokeWidth="0" />
      <path d="M109 70 v76 M131 70 v76" stroke={INK} strokeWidth="2.5" />
      <path d="M112 140 h16" stroke="#BFE7FF" strokeWidth="6" strokeLinecap="round" />
      <Kid x={150} y={46} s={0.75} hair={BROWN} mood="laugh" flip />
      <path d="M134 56 L120 74" stroke={BROWN} strokeWidth="4" strokeLinecap="round" />
      <text x="16" y="40" fontSize="12" fontWeight="800" fill={INK}>
        여기저기 X
      </text>
      <text x="166" y="22" fontSize="12" fontWeight="800" fill={GREEN}>
        한 곳만 깊게!
      </text>
    </Frame>
  ),
  spoon: () => (
    <Frame bg="#FFF0F3">
      <path d="M40 90 h80 a40 34 0 0 1 -80 0Z" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <path d="M50 90 q30 -22 60 0Z" fill="#fff" stroke={INK} strokeWidth="2" />
      <Kid x={180} y={86} s={1.1} hair={BROWN} mood="open" flip />
      <path d="M100 70 L150 82" stroke="#9AA3B2" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="152" cy="84" rx="9" ry="6" fill="#fff" stroke={INK} strokeWidth="2" />
      <text x="150" y="30" fontSize="12" fontWeight="800" fill={GREEN}>
        내가 할래!
      </text>
    </Frame>
  ),
  sincere: () => (
    <Frame bg="#E9F6EE">
      <path d="M90 140 l8 -40 h44 l8 40Z" fill="#C98A4B" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M120 100 v-40" stroke={GREEN} strokeWidth="4" />
      <path d="M120 80 q-18 -2 -20 -16 q16 0 20 16Z M120 74 q18 -4 22 -18 q-18 2 -22 18Z" fill="#6FC28A" stroke={INK} strokeWidth="2" />
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} transform={`translate(120 50) rotate(${a})`} cx="0" cy="-10" rx="6" ry="10" fill={PINK} stroke={INK} strokeWidth="1.5" />
      ))}
      <circle cx="120" cy="50" r="6" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
      <g transform="translate(46 70) rotate(-20)">
        <path d="M0 0 h26 v20 h-26Z" fill={BLUE} stroke={INK} strokeWidth="2" />
        <path d="M26 6 l20 -10" stroke={BLUE} strokeWidth="5" strokeLinecap="round" />
      </g>
      <path d="M90 70 l4 6 M84 80 l4 6" stroke={BLUE} strokeWidth="2.5" strokeLinecap="round" />
      <Sun x={200} y={34} r={14} />
    </Frame>
  ),
  beans: () => (
    <Frame bg="#FFF6E6">
      <path d="M0 110 H240 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#B98A5E" />
      {[
        [60, "#E8D27A", "콩"],
        [180, "#A2413A", "팥"],
      ].map(([x, c, label]) => (
        <g key={x as number}>
          <path d={`M${x} 110 v-40`} stroke={GREEN} strokeWidth="4" />
          <path d={`M${x} 90 q-18 -4 -20 -18 q18 2 20 18Z M${x} 82 q18 -6 22 -20 q-20 4 -22 20Z`} fill="#6FC28A" stroke={INK} strokeWidth="2" />
          {[-14, 0, 14].map((dx) => (
            <ellipse key={dx} cx={(x as number) + dx} cy="128" rx="6" ry="4.5" fill={c as string} stroke={INK} strokeWidth="1.5" />
          ))}
          <text x={(x as number) - 8} y="40" fontSize="16" fontWeight="800" fill={INK}>
            {label}
          </text>
        </g>
      ))}
    </Frame>
  ),
  piggy: () => (
    <Frame bg="#FFF0F3">
      <g transform="translate(140 92)">
        <ellipse rx="56" ry="40" fill={PINK} stroke={INK} strokeWidth="2.5" />
        <path d="M-30 -32 l-6 -16 l18 8Z" fill={PINK} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <ellipse cx="-50" cy="6" rx="12" ry="10" fill="#F6B6CC" stroke={INK} strokeWidth="2.5" />
        <circle cx="-54" cy="6" r="2" fill={INK} />
        <circle cx="-46" cy="6" r="2" fill={INK} />
        <circle cx="-30" cy="-10" r="3" fill={INK} />
        <rect x="-10" y="-42" width="24" height="6" rx="3" fill={INK} />
        <path d="M-30 38 v10 M30 38 v10" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      </g>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${138 + i * 2} ${16 + i * 14})`}>
          <circle r="7" fill={YELLOW} stroke={INK} strokeWidth="2" />
        </g>
      ))}
      <text x="16" y="40" fontSize="12" fontWeight="800" fill={INK}>
        하루에 동전 하나
      </text>
    </Frame>
  ),
  "sky-help": () => (
    <Frame bg="#EAF2FC">
      <path d="M150 30 q14 -16 30 -4 q16 -6 22 8 q14 4 8 16 h-66 q-10 -10 6 -20Z" fill="#fff" stroke={INK} strokeWidth="2" />
      <Sun x={210} y={24} r={10} />
      <path d="M176 52 l-24 40" stroke={YELLOW} strokeWidth="6" strokeLinecap="round" opacity="0.8" />
      <Kid x={90} y={104} s={0.95} hair={BROWN} mood="angry" />
      <path d="M40 132 h160" stroke="#C9B48E" strokeWidth="4" />
      <path d="M118 92 q14 -20 4 -36" stroke={SKIN} strokeWidth="8" strokeLinecap="round" fill="none" />
      <Star x={150} y={96} s={1.6} />
      <text x="20" y="40" fontSize="12" fontWeight="800" fill={INK}>
        혼자서도 열심히!
      </text>
    </Frame>
  ),
  "star-catch": () => (
    <Frame bg="#26305A">
      <Star x={180} y={34} s={3} />
      <Star x={60} y={30} s={1.4} />
      <Star x={220} y={80} s={1} />
      <Star x={30} y={70} s={1} />
      <path d="M70 130 L170 44" stroke={BROWN} strokeWidth="4" strokeLinecap="round" />
      <path d="M170 44 v14" stroke="#fff" strokeWidth="1.5" />
      <Kid x={80} y={116} s={0.8} hair={ORANGE} mood="open" />
      <Kid x={130} y={124} s={0.65} hair={INK} mood="smile" flip />
    </Frame>
  ),
  "one-spoon": () => (
    <Frame bg="#FFF6E0">
      <path d="M30 100 h70 a35 30 0 0 1 -70 0Z" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <path d="M40 100 q25 -20 50 0Z" fill="#fff" stroke={INK} strokeWidth="2" />
      <path d="M112 60 L160 100" stroke="#9AA3B2" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="108" cy="56" rx="10" ry="7" fill="#fff" stroke={INK} strokeWidth="2" />
      <Kid x={196} y={96} s={0.95} hair={BROWN} mood="frown" flip />
      <text x="132" y="36" fontSize="12" fontWeight="800" fill={INK}>
        한 입으론 부족해~
      </text>
    </Frame>
  ),
  stream: () => (
    <Frame bg="#E9F6EE">
      <path d="M0 60 C60 40 100 110 160 90 S220 60 240 70 V100 C220 90 200 120 160 120 S60 80 0 100Z" fill="#5BB5F0" stroke={INK} strokeWidth="2.5" />
      <path d="M20 76 q20 -6 40 4 M110 100 q20 6 40 -2 M180 88 q20 -6 40 0" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Star x={90} y={90} s={1.2} />
      <Star x={200} y={84} s={1} />
      <text x="20" y="134" fontSize="12" fontWeight="800" fill={INK}>
        졸졸 흐르면 늘 맑아요
      </text>
    </Frame>
  ),
  // ── 신중 ──
  "topic-sinjung": () => (
    <Frame bg="#F3EEFA">
      <Kid x={90} y={92} s={1.1} hair={BROWN} mood="smile" />
      <path d="M112 100 q14 -6 10 -22" stroke={SKIN} strokeWidth="8" strokeLinecap="round" fill="none" />
      <Bubble x={128} y={24} w={96} h={44} tail="left">
        <text x="176" y="52" fontSize="13" fontWeight="800" fill={INK} textAnchor="middle">
          한 번 더 생각!
        </text>
      </Bubble>
      <text x="40" y="40" fontSize="22" fontWeight="800" fill={PURPLE}>
        ?
      </text>
    </Frame>
  ),
  toddler: () => (
    <Frame bg="#FFF6E6">
      <path d="M0 128 H240" stroke="#C9B48E" strokeWidth="4" />
      <Kid x={70} y={100} s={0.8} hair={YELLOW} mood="open" />
      <path d="M62 120 l-8 8 M78 120 l8 8" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M110 92 h40 l-6 -6 M150 92 l-6 6" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      <Zig x={196} y={100} s={1.4} color={RED} />
      <text x="164" y="70" fontSize="13" fontWeight="800" fill={RED}>
        달리기?!
      </text>
      <text x="40" y="46" fontSize="12" fontWeight="800" fill={INK}>
        아직 아장아장
      </text>
    </Frame>
  ),
  measure: () => (
    <Frame bg="#EAF2FC">
      <rect x="112" y="20" width="16" height="116" fill="#FFE9A8" stroke={INK} strokeWidth="2" />
      {[30, 50, 70, 90, 110, 130].map((y) => (
        <path key={y} d={`M112 ${y} h8`} stroke={INK} strokeWidth="2" />
      ))}
      <Kid x={78} y={64} s={0.9} hair={BROWN} mood="smile" />
      <rect x="64" y="86" width="28" height="44" rx="8" fill={BLUE} stroke={INK} strokeWidth="2.5" />
      <Kid x={162} y={64} s={0.9} hair={ORANGE} mood="laugh" flip />
      <rect x="148" y="86" width="28" height="44" rx="8" fill={RED} stroke={INK} strokeWidth="2.5" />
      <path d="M56 42 H184" stroke={PURPLE} strokeWidth="2.5" strokeDasharray="6 4" />
      <text x="180" y="28" fontSize="12" fontWeight="800" fill={PURPLE}>
        똑같네!
      </text>
    </Frame>
  ),
  "crow-pear": () => (
    <Frame bg="#EDF7E6">
      <rect x="40" y="70" width="14" height="70" fill={BROWN} stroke={INK} strokeWidth="2.5" />
      <circle cx="48" cy="56" r="34" fill="#6FC28A" stroke={INK} strokeWidth="2.5" />
      <path d="M70 46 l10 -6" stroke={BROWN} strokeWidth="3" />
      <g transform="translate(140 40)">
        <ellipse rx="16" ry="10" fill="#2D2D33" stroke={INK} strokeWidth="2" />
        <path d="M-4 -6 q-10 -16 -24 -10 q10 4 14 12Z" fill="#2D2D33" stroke={INK} strokeWidth="2" />
        <circle cx="10" cy="-3" r="2" fill="#fff" />
        <path d="M16 -2 l8 2 l-8 2" fill={ORANGE} stroke={INK} strokeWidth="1.5" />
      </g>
      <path d="M92 40 q14 -6 26 0" stroke={INK} strokeWidth="2" fill="none" strokeDasharray="3 4" />
      <path d="M74 64 q-4 14 0 22 q12 6 12 -8 q-2 -10 -12 -14Z" fill="#F4E27A" stroke={INK} strokeWidth="2" />
      <path d="M80 92 v26" stroke={INK} strokeWidth="2" strokeDasharray="3 4" />
      <text x="122" y="100" fontSize="12" fontWeight="800" fill={INK}>
        내가 안 그랬어!
      </text>
    </Frame>
  ),
  "stone-bridge": () => (
    <Frame bg="#E4F4FA">
      <path d="M0 110 q30 -8 60 0 t60 0 t60 0 t60 0 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#5BB5F0" />
      {[60, 110, 160].map((x) => (
        <ellipse key={x} cx={x} cy="110" rx="20" ry="9" fill="#9AA3B2" stroke={INK} strokeWidth="2.5" />
      ))}
      <path d="M0 96 q20 -6 36 4 v18 H0Z" fill="#9FD6A9" stroke={INK} strokeWidth="2" />
      <Kid x={22} y={72} s={0.85} hair={BROWN} mood="smile" />
      <path d="M42 82 L58 104" stroke={BROWN} strokeWidth="4" strokeLinecap="round" />
      <text x="70" y="40" fontSize="13" fontWeight="800" fill={INK}>
        똑똑, 튼튼한가?
      </text>
    </Frame>
  ),
  think: () => (
    <Frame bg="#F3EEFA">
      <Kid x={60} y={96} s={1} hair={BROWN} mood="smile" />
      {[
        [104, "#C9B6F0", 34, "생각 많이"],
        [104, "#FFE3A3", 74, "말 적게"],
        [104, "#BFE7C8", 114, "글 더 적게"],
      ].map(([x, c, y, t]) => (
        <g key={t as string}>
          <rect x={x as number} y={(y as number) - 16} width={t === "생각 많이" ? 120 : t === "말 적게" ? 84 : 92} height="24" rx="12" fill={c as string} stroke={INK} strokeWidth="2" />
          <text x={(x as number) + 10} y={(y as number) + 1} fontSize="12" fontWeight="800" fill={INK}>
            {t}
          </text>
        </g>
      ))}
    </Frame>
  ),
  barn: () => (
    <Frame bg="#FFF6E6">
      <path d="M40 70 L90 36 L140 70 V136 H40Z" fill="#D9A066" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="70" y="90" width="40" height="46" fill="#8A6040" stroke={INK} strokeWidth="2.5" />
      <path d="M70 90 l40 46 M110 90 l-40 46" stroke={INK} strokeWidth="2" />
      <Kid x={170} y={100} s={0.85} hair={BROWN} mood="cry" flip />
      <path d="M150 112 L132 98" stroke={BROWN} strokeWidth="4" strokeLinecap="round" />
      <text x="150" y="40" fontSize="12" fontWeight="800" fill={INK}>
        소가 없어요…
      </text>
      <path d="M196 60 q8 -6 14 0 q4 8 -6 10" stroke={INK} strokeWidth="2" fill="none" strokeDasharray="3 3" />
    </Frame>
  ),
  "ask-way": () => (
    <Frame bg="#EDF7E6">
      <rect x="110" y="40" width="8" height="96" fill={BROWN} stroke={INK} strokeWidth="2" />
      <path d="M118 46 h50 l10 10 l-10 10 h-50Z" fill="#fff" stroke={INK} strokeWidth="2" />
      <text x="124" y="61" fontSize="11" fontWeight="800" fill={INK}>
        도서관
      </text>
      <Kid x={60} y={100} s={0.85} hair={BROWN} mood="open" />
      <Kid x={190} y={104} s={0.95} hair="#9AA3B2" mood="smile" flip />
      <Bubble x={14} y={18} w={86} h={36} tail="left">
        <text x="57" y="41" fontSize="12" fontWeight="800" fill={INK} textAnchor="middle">
          이 길 맞죠?
        </text>
      </Bubble>
    </Frame>
  ),
  "kid-say": () => (
    <Frame bg="#FFF0F3">
      <Kid x={60} y={104} s={0.7} hair={YELLOW} mood="laugh" />
      <Bubble x={20} y={20} w={100} h={40} tail="left">
        <text x="70" y="45" fontSize="12" fontWeight="800" fill={INK} textAnchor="middle">
          먹어도 돼~
        </text>
      </Bubble>
      <g transform="translate(140 110)">
        <path d="M-6 0 v20 h12 v-20" fill="#F4E7C8" stroke={INK} strokeWidth="2" />
        <path d="M-24 2 q24 -34 48 0Z" fill={RED} stroke={INK} strokeWidth="2.5" />
        <circle cx="-8" cy="-10" r="3" fill="#fff" />
        <circle cx="8" cy="-6" r="3" fill="#fff" />
      </g>
      <Kid x={200} y={100} s={0.9} hair={BROWN} mood="frown" flip />
      <text x="176" y="50" fontSize="22" fontWeight="800" fill={RED}>
        ?!
      </text>
    </Frame>
  ),
  chest: () => (
    <Frame bg="#F3EEFA">
      <Kid x={120} y={60} s={1} hair={BROWN} mood="shh" />
      <rect x="98" y="84" width="44" height="54" rx="10" fill={PURPLE} stroke={INK} strokeWidth="2.5" />
      <Heart x={120} y={108} s={1.2} />
      <text x="20" y="40" fontSize="12" fontWeight="800" fill={INK}>
        비밀은
      </text>
      <text x="168" y="40" fontSize="12" fontWeight="800" fill={INK}>
        마음속에
      </text>
    </Frame>
  ),
  sungnyung: () => (
    <Frame bg="#EAF2FC">
      <ellipse cx="70" cy="110" rx="40" ry="14" fill="#9AA3B2" stroke={INK} strokeWidth="2.5" />
      <ellipse cx="70" cy="106" rx="30" ry="8" fill="#5BB5F0" stroke={INK} strokeWidth="2" />
      <path d="M30 110 v20 a40 14 0 0 0 80 0 v-20" fill="#9AA3B2" stroke={INK} strokeWidth="2.5" />
      <Kid x={170} y={96} s={0.95} hair={BROWN} mood="open" flip />
      <Bubble x={120} y={14} w={110} h={36} tail="right">
        <text x="175" y="37" fontSize="12" fontWeight="800" fill={INK} textAnchor="middle">
          숭늉 주세요!
        </text>
      </Bubble>
      <text x="38" y="70" fontSize="12" fontWeight="800" fill={BLUE}>
        우물
      </text>
    </Frame>
  ),
  steps: () => (
    <Frame bg="#EDF7E6">
      <path d="M150 30 L200 130 H100Z" fill="#9FD6A9" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M150 30 v-14" stroke={INK} strokeWidth="2" />
      <path d="M150 16 h16 l-4 4 l4 4 h-16" fill={RED} stroke={INK} strokeWidth="1.5" />
      {[0, 1, 2, 3].map((i) => (
        <ellipse key={i} cx={30 + i * 20} cy={136 - i * 6} rx="5" ry="3" fill={BROWN} />
      ))}
      <Kid x={40} y={96} s={0.8} hair={BROWN} mood="laugh" />
      <text x="16" y="40" fontSize="12" fontWeight="800" fill={INK}>
        한 걸음씩!
      </text>
    </Frame>
  ),
  // ── 용기 ──
  "topic-yonggi": () => (
    <Frame bg="#E4F4FA">
      <Sun x={200} y={34} r={16} />
      <Kid x={100} y={86} s={1.1} hair={BROWN} mood="laugh" />
      <path d="M78 96 q-18 -10 -14 -32 M122 96 q18 -10 14 -32" stroke={SKIN} strokeWidth="9" strokeLinecap="round" fill="none" />
      <path d="M86 112 h28 v26 h-28Z" fill={RED} stroke={INK} strokeWidth="2.5" />
      <Star x={50} y={40} s={1.4} />
      <text x="150" y="124" fontSize="14" fontWeight="800" fill={INK}>
        할 수 있어!
      </text>
    </Frame>
  ),
  "dragon-stream": () => (
    <Frame bg="#EAF2FC">
      <path d="M0 126 q30 -8 60 0 t60 0 t60 0 t60 0 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#5BB5F0" stroke={INK} strokeWidth="2" />
      <path d="M40 124 C60 90 30 70 70 50 S130 40 150 30" stroke={GREEN} strokeWidth="14" fill="none" strokeLinecap="round" />
      <path d="M40 124 C60 90 30 70 70 50 S130 40 150 30" stroke={INK} strokeWidth="2" fill="none" strokeDasharray="2 8" />
      <g transform="translate(160 28)">
        <ellipse rx="16" ry="12" fill={GREEN} stroke={INK} strokeWidth="2.5" />
        <circle cx="4" cy="-3" r="2.5" fill={INK} />
        <path d="M-8 -10 l-6 -12 M2 -12 l2 -12" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" />
        <path d="M14 4 q10 2 14 -4" stroke={INK} strokeWidth="2" fill="none" />
      </g>
      <Star x={200} y={70} s={1.2} />
      <Star x={110} y={90} />
    </Frame>
  ),
  grub: () => (
    <Frame bg="#FFF6E6">
      <path d="M0 96 H240 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#B98A5E" />
      <g transform="translate(110 72)">
        {[0, 1, 2, 3, 4].map((i) => (
          <circle key={i} cx={-32 + i * 15} cy={Math.sin(i) * 3} r="12" fill="#FFF1D6" stroke={INK} strokeWidth="2" />
        ))}
        <circle cx="34" cy="0" r="2.5" fill={INK} />
        <path d="M30 6 q4 3 8 0" stroke={INK} strokeWidth="1.8" fill="none" />
      </g>
      <text x="40" y="34" fontSize="12" fontWeight="800" fill={INK}>
        데굴데굴, 내 재주!
      </text>
      <Star x={190} y={50} s={1.3} />
    </Frame>
  ),
  dawn: () => (
    <Frame bg="#26305A">
      <path d="M0 150 V100 H240 V150Z" fill="#F7B267" opacity="0.5" />
      <path d="M90 108 a30 30 0 0 1 60 0Z" fill={YELLOW} stroke={INK} strokeWidth="2.5" />
      <path d="M0 108 H240 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#3B4A7A" />
      <Moon x={40} y={34} />
      <Star x={90} y={24} />
      <Star x={190} y={30} s={1.2} />
      <text x="150" y="70" fontSize="12" fontWeight="800" fill="#FFE9A8">
        곧 아침이야!
      </text>
    </Frame>
  ),
  "rain-ground": () => (
    <Frame bg="#EDF7E6">
      <path d="M10 40 q16 -18 36 -4 q14 -8 24 6 q12 2 8 14 h-64 q-12 -8 -4 -16Z" fill="#9AA3B2" stroke={INK} strokeWidth="2" />
      {[24, 40, 56].map((x) => (
        <path key={x} d={`M${x} 64 l-4 10`} stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      ))}
      <path d="M0 110 H240 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#8A6040" stroke={INK} strokeWidth="2" />
      <Kid x={150} y={80} s={0.85} hair={BROWN} mood="laugh" />
      <path d="M140 102 v8 M160 102 v8" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <Sun x={214} y={30} r={12} />
      <text x="90" y="134" fontSize="12" fontWeight="800" fill="#fff">
        단단해졌어요!
      </text>
    </Frame>
  ),
  "snake-head": () => (
    <Frame bg="#FFF6E6">
      <path d="M20 120 q30 -30 60 0 t60 0" stroke={GREEN} strokeWidth="12" fill="none" strokeLinecap="round" />
      <g transform="translate(150 118)">
        <ellipse rx="14" ry="10" fill={GREEN} stroke={INK} strokeWidth="2.5" />
        <circle cx="5" cy="-3" r="2.5" fill={INK} />
        <path d="M14 2 l8 0 m-3 -3 l3 3 l-3 3" stroke={RED} strokeWidth="1.8" fill="none" />
      </g>
      <g transform="translate(148 109)">
        <path d="M-10 0 l4 -12 l6 8 l6 -8 l4 12Z" fill={YELLOW} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      </g>
      <text x="20" y="40" fontSize="12" fontWeight="800" fill={INK}>
        작아도 앞장서요!
      </text>
      <Star x={200} y={60} s={1.4} />
    </Frame>
  ),
  "monkey-fall": () => (
    <Frame bg="#EDF7E6">
      <path d="M120 30 H240" stroke={BROWN} strokeWidth="10" strokeLinecap="round" />
      <circle cx="200" cy="22" r="18" fill="#6FC28A" stroke={INK} strokeWidth="2" />
      <g transform="translate(110 86) rotate(-20)">
        <ellipse cx="0" cy="16" rx="14" ry="16" fill={BROWN} stroke={INK} strokeWidth="2.5" />
        <circle r="14" fill={BROWN} stroke={INK} strokeWidth="2.5" />
        <ellipse cx="0" cy="3" rx="9" ry="8" fill="#F4D6B0" />
        <circle cx="-4" cy="-2" r="2" fill={INK} />
        <circle cx="4" cy="-2" r="2" fill={INK} />
        <ellipse cx="0" cy="6" rx="3" ry="2.5" fill={RED} />
        <path d="M-12 12 l-14 -14 M12 12 l14 -14" stroke={BROWN} strokeWidth="5" strokeLinecap="round" />
      </g>
      <path d="M150 48 q-4 8 0 14 M160 50 q-4 8 0 14" stroke={INK} strokeWidth="2" fill="none" />
      <path d="M0 136 H240" stroke="#9FD6A9" strokeWidth="10" />
      <text x="16" y="40" fontSize="12" fontWeight="800" fill={INK}>
        앗, 미끄러졌다!
      </text>
    </Frame>
  ),
  pepper: () => (
    <Frame bg="#FFF0F3">
      <g transform="translate(70 90) rotate(-20)">
        <path d="M0 -40 q24 10 10 60 q-6 16 -14 0 q-12 -40 4 -60Z" fill="#E86A5A" stroke={INK} strokeWidth="2.5" />
        <path d="M0 -40 q-6 -10 4 -16" stroke={GREEN} strokeWidth="4" fill="none" />
      </g>
      <g transform="translate(170 96) rotate(15)">
        <path d="M0 -18 q14 4 6 30 q-4 8 -8 0 q-6 -20 2 -30Z" fill={RED} stroke={INK} strokeWidth="2.5" />
        <path d="M0 -18 q-4 -6 2 -10" stroke={GREEN} strokeWidth="3" fill="none" />
      </g>
      <Zig x={196} y={60} s={1.2} color={RED} />
      <Zig x={150} y={56} s={1} color={ORANGE} />
      <text x="138" y="140" fontSize="13" fontWeight="800" fill={RED}>
        작아도 매워!
      </text>
    </Frame>
  ),
  "mouse-hole": () => (
    <Frame bg="#FFF6E6">
      <rect x="0" y="40" width="240" height="110" fill="#E8D3B0" />
      <path d="M90 140 V110 a30 30 0 0 1 60 0 V140Z" fill="#3B3B44" stroke={INK} strokeWidth="2.5" />
      <path d="M120 0 L84 140 H156Z" fill={YELLOW} opacity="0.45" />
      <Mouse x={120} y={128} />
      <Sun x={120} y={20} r={12} />
      <text x="160" y="80" fontSize="12" fontWeight="800" fill={INK}>
        드디어 햇볕!
      </text>
    </Frame>
  ),
  talents: () => (
    <Frame bg="#F3EEFA">
      <Kid x={44} y={96} s={0.75} hair={BROWN} mood="laugh" />
      <Kid x={120} y={96} s={0.75} hair={ORANGE} mood="smile" />
      <Kid x={196} y={96} s={0.75} hair={INK} mood="laugh" />
      <text x="34" y="54" fontSize="20">
        🎨
      </text>
      <text x="110" y="54" fontSize="20">
        ⚽
      </text>
      <text x="186" y="54" fontSize="20">
        🎵
      </text>
      <text x="56" y="140" fontSize="12" fontWeight="800" fill={PURPLE}>
        잘하는 게 다 달라요
      </text>
    </Frame>
  ),
  "sky-hole": () => (
    <Frame bg="#9AA3B2">
      <path d="M0 0 H240 V40 L200 60 L160 36 L120 58 L80 34 L40 56 L0 36Z" fill="#5B5B66" stroke={INK} strokeWidth="2" />
      <path d="M0 110 H240 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#8A6040" />
      <ellipse cx="170" cy="112" rx="26" ry="8" fill="#3B3B44" stroke={INK} strokeWidth="2" />
      <path d="M170 112 V70" stroke={YELLOW} strokeWidth="20" opacity="0.5" />
      <Kid x={170} y={86} s={0.75} hair={BROWN} mood="laugh" />
      <text x="16" y="96" fontSize="12" fontWeight="800" fill="#fff">
        여기로 나가자!
      </text>
    </Frame>
  ),
  // ── 절제 ──
  "topic-jeolje": () => (
    <Frame bg="#EEF1FA">
      <g transform="translate(70 70)">
        <path d="M-17 -40 h34 l24 24 v34 l-24 24 h-34 l-24 -24 v-34Z" fill={RED} stroke={INK} strokeWidth="2.5" />
        <text x="0" y="8" fontSize="20" fontWeight="800" fill="#fff" textAnchor="middle">
          멈춰
        </text>
      </g>
      <path d="M70 112 v30" stroke="#9AA3B2" strokeWidth="6" />
      <Kid x={170} y={92} s={1} hair={BROWN} mood="smile" flip />
      <path d="M150 104 q-16 -4 -18 -20" stroke={SKIN} strokeWidth="8" strokeLinecap="round" fill="none" />
      <text x="140" y="34" fontSize="12" fontWeight="800" fill={INK}>
        욕심은 그만!
      </text>
    </Frame>
  ),
  "tail-step": () => (
    <Frame bg="#FFF6E6">
      <path d="M0 132 H240" stroke="#C9B48E" strokeWidth="4" />
      <g transform="translate(60 100)">
        <ellipse rx="22" ry="16" fill="#9AA3B2" stroke={INK} strokeWidth="2.5" />
        <circle cx="-20" cy="-8" r="6" fill="#9AA3B2" stroke={INK} strokeWidth="2" />
        <circle cx="-24" cy="-4" r="1.8" fill={INK} />
      </g>
      <path d="M82 104 C120 120 150 120 200 126" stroke={PINK} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M180 132 l4 -22 h26 l4 22Z" fill={BROWN} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <Zig x={150} y={96} s={1.1} color={YELLOW} />
      <text x="20" y="44" fontSize="12" fontWeight="800" fill={INK}>
        꾹! 들켰다!
      </text>
    </Frame>
  ),
  persimmon: () => (
    <Frame bg="#EDF7E6">
      <rect x="40" y="70" width="14" height="70" fill={BROWN} stroke={INK} strokeWidth="2.5" />
      <path d="M47 70 q30 -30 70 -36" stroke={BROWN} strokeWidth="6" fill="none" strokeLinecap="round" />
      <circle cx="120" cy="50" r="14" fill={ORANGE} stroke={INK} strokeWidth="2.5" />
      <path d="M114 37 l6 4 l6 -4" stroke={GREEN} strokeWidth="3" fill="none" />
      <Kid x={180} y={106} s={0.85} hair={BROWN} mood="angry" flip />
      <path d="M164 92 L132 60" stroke={BROWN} strokeWidth="4" strokeLinecap="round" />
      <text x="140" y="140" fontSize="12" fontWeight="800" fill={RED}>
        그러면 안 돼요
      </text>
    </Frame>
  ),
  "calf-horn": () => (
    <Frame bg="#FFF6E6">
      <g transform="translate(120 92)">
        <ellipse rx="44" ry="26" fill="#fff" stroke={INK} strokeWidth="2.5" />
        <ellipse cx="-10" cy="-6" rx="12" ry="9" fill={BROWN} />
        <ellipse cx="20" cy="6" rx="10" ry="7" fill={BROWN} />
        <circle cx="-46" cy="-14" r="16" fill="#fff" stroke={INK} strokeWidth="2.5" />
        <circle cx="-50" cy="-16" r="2.2" fill={INK} />
        <path d="M-30 24 v18 M-10 24 v18 M14 24 v18 M32 24 v18" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <path d="M30 -14 l6 -20 l6 18Z" fill="#F4E7C8" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <path d="M44 -6 q10 4 8 14" stroke={INK} strokeWidth="2" fill="none" />
      </g>
      <text x="150" y="40" fontSize="16" fontWeight="800" fill={RED}>
        엉?!
      </text>
    </Frame>
  ),
  "needle-thief": () => (
    <Frame bg="#EEF1FA">
      <path d="M40 90 l30 -30" stroke="#9AA3B2" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="68" cy="62" rx="2" ry="4" fill="#EEF1FA" stroke="#9AA3B2" strokeWidth="1.5" transform="rotate(45 68 62)" />
      <path d="M90 80 h30 l-6 -6 M120 80 l-6 6" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      <g transform="translate(180 90)">
        <ellipse rx="36" ry="22" fill="#C98A4B" stroke={INK} strokeWidth="2.5" />
        <circle cx="-34" cy="-12" r="14" fill="#C98A4B" stroke={INK} strokeWidth="2.5" />
        <circle cx="-38" cy="-14" r="2" fill={INK} />
        <path d="M-40 -24 l-6 -10 M-28 -24 l4 -10" stroke="#F4E7C8" strokeWidth="3" strokeLinecap="round" />
        <path d="M-24 20 v16 M-6 20 v16 M12 20 v16 M26 20 v16" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      </g>
      <text x="16" y="40" fontSize="12" fontWeight="800" fill={INK}>
        작은 잘못이 점점 커져요
      </text>
    </Frame>
  ),
  "sea-fill": () => (
    <Frame bg="#E4F4FA">
      <path d="M0 100 q20 -8 40 0 t40 0 t40 0 V132 a18 18 0 0 1 -18 18 H0Z" fill="#5BB5F0" stroke={INK} strokeWidth="2" />
      <path d="M120 150 V100 H240 V132 a18 18 0 0 1 -18 18Z" fill="#C9B48E" stroke={INK} strokeWidth="2" />
      <Kid x={180} y={66} s={0.85} hair={BROWN} mood="open" />
      <Heart x={210} y={30} s={0.9} />
      <Heart x={160} y={24} s={0.7} />
      <text x="14" y="40" fontSize="12" fontWeight="800" fill={INK}>
        더! 더! 더!
      </text>
    </Frame>
  ),
  "tiger-skin": () => (
    <Frame bg="#FFF6E6">
      <g transform="translate(70 90)">
        <ellipse rx="30" ry="22" fill={ORANGE} stroke={INK} strokeWidth="2.5" />
        <path d="M-16 -18 v12 M0 -22 v14 M16 -18 v12" stroke={INK} strokeWidth="3" />
        <circle cx="-10" cy="-2" r="3" fill={INK} />
        <circle cx="10" cy="-2" r="3" fill={INK} />
        <path d="M-8 10 q8 6 16 0" stroke={INK} strokeWidth="2.5" fill="none" />
        <path d="M-26 -16 l-4 -12 l12 6Z M26 -16 l4 -12 l-12 6Z" fill={ORANGE} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      </g>
      <Kid x={180} y={100} s={0.85} hair={BROWN} mood="frown" flip />
      <text x="112" y="40" fontSize="12" fontWeight="800" fill={INK}>
        무섭지만 갖고 싶어…
      </text>
      <Zig x={120} y={70} s={1} color={RED} />
    </Frame>
  ),
  habit: () => (
    <Frame bg="#F3EEFA">
      <Kid x={60} y={96} s={0.65} hair={BROWN} mood="smile" />
      <text x="48" y="140" fontSize="12" fontWeight="800" fill={INK}>
        3살
      </text>
      <path d="M90 92 h50 l-6 -6 M140 92 l-6 6" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      <Kid x={186} y={90} s={1} hair="#E8E8EE" mood="smile" />
      <path d="M170 84 h12 M190 84 h12" stroke={INK} strokeWidth="2" />
      <text x="168" y="140" fontSize="12" fontWeight="800" fill={INK}>
        80살
      </text>
      <text x="40" y="40" fontSize="12" fontWeight="800" fill={PURPLE}>
        버릇은 그대로~
      </text>
    </Frame>
  ),
  "nine-one": () => (
    <Frame bg="#FFF0F3">
      {Array.from({ length: 9 }, (_, i) => (
        <circle key={i} cx={30 + (i % 3) * 22} cy={60 + Math.floor(i / 3) * 22} r="9" fill={RED} stroke={INK} strokeWidth="2" />
      ))}
      <Kid x={110} y={110} s={0.7} hair={BROWN} mood="frown" />
      <circle cx="200" cy="82" r="9" fill={RED} stroke={INK} strokeWidth="2" />
      <Kid x={200} y={118} s={0.6} hair={ORANGE} mood="smile" flip />
      <path d="M128 92 q30 -20 56 -12" stroke={INK} strokeWidth="2" fill="none" strokeDasharray="4 4" />
      <text x="120" y="40" fontSize="12" fontWeight="800" fill={INK}>
        저것도 갖고 싶어!
      </text>
    </Frame>
  ),
  "tall-tree": () => (
    <Frame bg="#EAF2FC">
      <rect x="150" y="20" width="22" height="130" fill={BROWN} stroke={INK} strokeWidth="2.5" />
      <circle cx="161" cy="20" r="30" fill="#6FC28A" stroke={INK} strokeWidth="2.5" />
      <Kid x={80} y={110} s={0.85} hair={BROWN} mood="smile" />
      <Bubble x={20} y={22} w={100} h={38} tail="left">
        <text x="70" y="46" fontSize="12" fontWeight="800" fill={INK} textAnchor="middle">
          다음에 할래
        </text>
      </Bubble>
    </Frame>
  ),
  "two-rabbits": () => (
    <Frame bg="#EDF7E6">
      {[
        [40, 100, -1],
        [200, 100, 1],
      ].map(([x, y, d]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${d} 1)`}>
          <ellipse rx="16" ry="12" fill="#fff" stroke={INK} strokeWidth="2.5" />
          <circle cx="12" cy="-10" r="9" fill="#fff" stroke={INK} strokeWidth="2.5" />
          <ellipse cx="10" cy="-28" rx="3.5" ry="10" fill="#fff" stroke={INK} strokeWidth="2" />
          <ellipse cx="17" cy="-26" rx="3.5" ry="10" fill="#fff" stroke={INK} strokeWidth="2" />
          <circle cx="15" cy="-11" r="1.8" fill={INK} />
          <path d="M28 6 h14 M30 -2 h10" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
      <Kid x={120} y={100} s={0.9} hair={BROWN} mood="cry" />
      <text x="70" y="40" fontSize="12" fontWeight="800" fill={INK}>
        둘 다 놓쳤어요…
      </text>
    </Frame>
  ),
  // ── 가족 ──
  "topic-gajok": () => (
    <Frame bg="#FFF0F3">
      <path d="M60 70 L120 26 L180 70 V136 H60Z" fill="#FFE3A3" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M50 74 L120 20 L190 74" stroke={RED} strokeWidth="8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Kid x={90} y={100} s={0.75} hair={INK} mood="smile" />
      <Kid x={150} y={100} s={0.75} hair={BROWN} mood="laugh" flip />
      <Kid x={120} y={118} s={0.55} hair={ORANGE} mood="laugh" />
      <Heart x={120} y={56} s={1.2} />
    </Frame>
  ),
  "hedgehog-baby": () => (
    <Frame bg="#EDF7E6">
      {[
        [80, 96, 1.4],
        [160, 112, 0.8],
      ].map(([x, y, k]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
          {Array.from({ length: 9 }, (_, i) => {
            const a = Math.PI + (i / 8) * Math.PI;
            return <path key={i} d={`M${Math.cos(a) * 16} ${Math.sin(a) * 12} l${Math.cos(a) * 10} ${Math.sin(a) * 10}`} stroke={INK} strokeWidth="2.5" strokeLinecap="round" />;
          })}
          <ellipse rx="20" ry="13" fill="#8A6040" stroke={INK} strokeWidth="2" />
          <ellipse cx="16" cy="4" rx="8" ry="6" fill="#F4D6B0" stroke={INK} strokeWidth="1.5" />
          <circle cx="16" cy="2" r="1.6" fill={INK} />
          <circle cx="23" cy="5" r="1.6" fill={INK} />
        </g>
      ))}
      <Heart x={124} y={62} s={1.1} />
      <Heart x={140} y={46} s={0.7} />
      <text x="140" y="34" fontSize="12" fontWeight="800" fill={INK}>
        우리 아기 최고!
      </text>
    </Frame>
  ),
  "win-win": () => (
    <Frame bg="#EAF2FC">
      <Kid x={70} y={90} s={0.95} hair={INK} mood="laugh" />
      <Kid x={170} y={90} s={0.95} hair={BROWN} mood="laugh" flip />
      <path d="M94 100 q26 -24 52 0" stroke={SKIN} strokeWidth="8" fill="none" strokeLinecap="round" />
      <Star x={120} y={64} s={1.4} />
      <text x="72" y="34" fontSize="13" fontWeight="800" fill={INK}>
        둘 다 좋아!
      </text>
    </Frame>
  ),
  "listen-sibling": () => (
    <Frame bg="#FFF6E6">
      <Kid x={80} y={92} s={1} hair={BROWN} mood="smile" />
      <path d="M58 92 q-8 -6 -4 -14" stroke={INK} strokeWidth="2" fill="none" />
      <Kid x={170} y={104} s={0.7} hair={ORANGE} mood="open" flip />
      <Bubble x={130} y={24} w={96} h={36} tail="right">
        <text x="178" y="47" fontSize="12" fontWeight="800" fill={INK} textAnchor="middle">
          형, 들어 봐!
        </text>
      </Bubble>
      <path d="M104 74 q8 -4 14 0 M106 66 q10 -6 18 0" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
    </Frame>
  ),
  "rice-cake": () => (
    <Frame bg="#26305A">
      <rect x="40" y="100" width="110" height="26" rx="8" fill="#9AA3B2" stroke={INK} strokeWidth="2" />
      <Kid x={70} y={92} s={0.8} hair={BROWN} mood="smile" />
      <path d="M60 86 q4 -3 8 0 M76 86 q4 -3 8 0" stroke={INK} strokeWidth="2" fill="none" />
      <g transform="translate(180 70)">
        <ellipse rx="34" ry="10" fill="#fff" stroke={INK} strokeWidth="2" />
        {[-18, 0, 18].map((x) => (
          <rect key={x} x={x - 8} y="-20" width="16" height="12" rx="4" fill={x === 0 ? PINK : "#9FD6A9"} stroke={INK} strokeWidth="1.5" />
        ))}
      </g>
      <text x="96" y="58" fontSize="14" fontWeight="800" fill="#FFE9A8">
        Zzz…
      </text>
      <Star x={30} y={30} />
      <Moon x={210} y={26} />
    </Frame>
  ),
  "good-parents": () => (
    <Frame bg="#FFF0F3">
      <Kid x={50} y={86} s={0.95} hair="#E8E8EE" mood="smile" />
      <Kid x={110} y={80} s={1} hair={INK} mood="smile" flip />
      <path d="M90 100 q-10 -10 -20 -6" stroke={SKIN} strokeWidth="7" strokeLinecap="round" fill="none" />
      <Kid x={180} y={104} s={0.7} hair={BROWN} mood="laugh" />
      <Heart x={80} y={40} s={1} />
      <Heart x={200} y={64} s={0.8} />
      <text x="140" y="30" fontSize="12" fontWeight="800" fill={INK}>
        나도 할래!
      </text>
    </Frame>
  ),
  "ruler-kid": () => (
    <Frame bg="#EAF2FC">
      <rect x="40" y="20" width="18" height="120" fill="#FFE9A8" stroke={INK} strokeWidth="2" />
      {[30, 50, 70, 90, 110, 130].map((y) => (
        <path key={y} d={`M40 ${y} h8`} stroke={INK} strokeWidth="2" />
      ))}
      <Kid x={100} y={110} s={0.65} hair={BROWN} mood="laugh" />
      <g opacity="0.5">
        <Kid x={100} y={60} s={1.2} hair={BROWN} mood="laugh" />
      </g>
      <Kid x={190} y={100} s={0.9} hair={INK} mood="laugh" flip />
      <text x="150" y="34" fontSize="12" fontWeight="800" fill={INK}>
        정말 컸구나!
      </text>
    </Frame>
  ),
  "cousin-land": () => (
    <Frame bg="#EDF7E6">
      <path d="M0 110 H240 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#9FD6A9" />
      <path d="M150 110 v-40 h40 v40" fill="none" stroke={BROWN} strokeWidth="3" />
      <path d="M150 70 h40" stroke={RED} strokeWidth="6" />
      <Kid x={170} y={90} s={0.7} hair={ORANGE} mood="laugh" />
      <Kid x={60} y={90} s={0.95} hair={BROWN} mood="frown" />
      <path d="M48 112 q12 -8 24 0" stroke={SKIN} strokeWidth="7" fill="none" strokeLinecap="round" />
      <text x="20" y="34" fontSize="12" fontWeight="800" fill={RED}>
        샘내지 말고 축하해요!
      </text>
    </Frame>
  ),
  "proud-dad": () => (
    <Frame bg="#FFF6E6">
      <Kid x={50} y={84} s={1} hair={INK} mood="laugh" />
      <Kid x={120} y={104} s={0.7} hair={BROWN} mood="smile" />
      <Kid x={190} y={92} s={0.85} hair={BROWN} mood="angry" flip />
      <Heart x={50} y={40} s={1} />
      <Zig x={196} y={50} s={1} color={RED} />
      <text x="90" y="36" fontSize="12" fontWeight="800" fill={INK}>
        동생이 더 잘해?
      </text>
    </Frame>
  ),
  "copy-kid": () => (
    <Frame bg="#EEF1FA">
      <Kid x={70} y={80} s={1} hair={INK} mood="smile" />
      <rect x="92" y="78" width="10" height="16" rx="2" fill="#BFE7FF" stroke={INK} strokeWidth="1.5" />
      <Kid x={170} y={100} s={0.7} hair={BROWN} mood="smile" flip />
      <rect x="148" y="98" width="8" height="12" rx="2" fill="#BFE7FF" stroke={INK} strokeWidth="1.5" />
      <text x="130" y="40" fontSize="12" fontWeight="800" fill={INK}>
        나도 똑같이~
      </text>
      <path d="M100 60 q30 -16 56 10" stroke={INK} strokeWidth="2" fill="none" strokeDasharray="4 4" />
    </Frame>
  ),
  "ten-fingers": () => (
    <Frame bg="#FFF0F3">
      {[60, 180].map((cx) => (
        <g key={cx} transform={`translate(${cx} 100)`}>
          <ellipse rx="26" ry="22" fill={SKIN} stroke={INK} strokeWidth="2.5" />
          {[-20, -10, 0, 10, 20].map((x, i) => (
            <rect key={x} x={x - 4.5} y={-50 + Math.abs(i - 2) * 6} width="9" height="34" rx="4.5" fill={SKIN} stroke={INK} strokeWidth="2" />
          ))}
        </g>
      ))}
      <Heart x={120} y={60} s={1.4} />
      <text x="60" y="140" fontSize="12" fontWeight="800" fill={INK}>
        하나하나 다 소중해
      </text>
    </Frame>
  ),
  "up-down-water": () => (
    <Frame bg="#EDF7E6">
      <path d="M0 40 H90 q30 0 40 30 t50 40 H240 V132 a18 18 0 0 1 -18 18 H180 q-50 0 -60 -40 t-60 -40 H0Z" fill="#5BB5F0" stroke={INK} strokeWidth="2.5" />
      <path d="M20 54 q14 -4 28 0 M150 110 q14 -4 28 0 M196 124 q14 -4 28 0" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Star x={40} y={24} />
      <Star x={200} y={92} />
      <text x="70" y="28" fontSize="12" fontWeight="800" fill={INK}>
        위가 맑으면
      </text>
      <text x="20" y="130" fontSize="12" fontWeight="800" fill={INK}>
        아래도 맑아요
      </text>
    </Frame>
  ),
  "raise-child": () => (
    <Frame bg="#FFF6E6">
      <Kid x={90} y={90} s={1} hair={BROWN} mood="smile" />
      <g transform="translate(160 112)">
        <ellipse rx="22" ry="14" fill="#E8C690" stroke={INK} strokeWidth="2.5" />
        <circle cx="20" cy="-12" r="12" fill="#E8C690" stroke={INK} strokeWidth="2.5" />
        <path d="M14 -22 l-4 -8 l8 4Z M26 -22 l4 -8 l-8 4Z" fill="#C98A4B" stroke={INK} strokeWidth="1.5" />
        <circle cx="24" cy="-12" r="1.8" fill={INK} />
      </g>
      <path d="M112 100 L140 108" stroke={RED} strokeWidth="2.5" />
      <text x="130" y="40" fontSize="12" fontWeight="800" fill={INK}>
        돌보기, 쉽지 않네!
      </text>
    </Frame>
  ),
  "water-order": () => (
    <Frame bg="#EAF2FC">
      <Kid x={60} y={84} s={1} hair="#E8E8EE" mood="smile" />
      <path d="M50 74 h8 M66 74 h8" stroke={INK} strokeWidth="2" />
      <Kid x={170} y={96} s={0.8} hair={BROWN} mood="smile" flip />
      <rect x="110" y="86" width="16" height="22" rx="3" fill="#BFE7FF" stroke={INK} strokeWidth="2" />
      <path d="M150 100 L128 98" stroke={SKIN} strokeWidth="7" strokeLinecap="round" />
      <text x="96" y="36" fontSize="12" fontWeight="800" fill={INK}>
        할아버지 먼저 드세요
      </text>
    </Frame>
  ),
  "blood-drop": () => (
    <Frame bg="#FFF0F3">
      <path d="M80 40 q-30 40 -30 60 a30 30 0 0 0 60 0 q0 -20 -30 -60Z" fill={RED} stroke={INK} strokeWidth="2.5" />
      <path d="M160 50 q-24 32 -24 48 a24 24 0 0 0 48 0 q0 -16 -24 -48Z" fill="#BFE7FF" stroke={INK} strokeWidth="2.5" />
      <circle cx="72" cy="96" r="3" fill="#fff" />
      <circle cx="88" cy="96" r="3" fill="#fff" />
      <path d="M72 108 q8 6 16 0" stroke="#fff" strokeWidth="2.5" fill="none" />
      <text x="116" y="94" fontSize="18" fontWeight="800" fill={INK}>
        &gt;
      </text>
      <text x="56" y="30" fontSize="12" fontWeight="800" fill={INK}>
        가족의 정은 진해요
      </text>
    </Frame>
  ),
  "big-brother": () => (
    <Frame bg="#F3EEFA">
      <Kid x={80} y={84} s={1.05} hair={INK} mood="smile" />
      <Kid x={170} y={104} s={0.7} hair={BROWN} mood="open" flip />
      <g transform="translate(124 120)">
        <rect x="-16" y="-10" width="14" height="14" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
        <rect x="2" y="-10" width="14" height="14" fill={BLUE} stroke={INK} strokeWidth="1.5" />
      </g>
      <Bubble x={20} y={18} w={110} h={36} tail="left">
        <text x="75" y="41" fontSize="12" fontWeight="800" fill={INK} textAnchor="middle">
          이렇게 해 봐
        </text>
      </Bubble>
    </Frame>
  ),
  "stone-grass": () => (
    <Frame bg="#EDF7E6">
      <ellipse cx="120" cy="116" rx="60" ry="24" fill="#9AA3B2" stroke={INK} strokeWidth="2.5" />
      {[100, 114, 128, 142].map((x, i) => (
        <path key={x} d={`M${x} 100 q${i % 2 ? 6 : -6} -16 ${i % 2 ? 2 : -2} -26`} stroke={GREEN} strokeWidth="4" fill="none" strokeLinecap="round" />
      ))}
      <circle cx="128" cy="70" r="6" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
      <Star x={80} y={60} />
      <Star x={170} y={56} s={1.2} />
      <text x="70" y="30" fontSize="12" fontWeight="800" fill={INK}>
        돌 위에도 새싹이!
      </text>
    </Frame>
  ),
  // ── 이웃 ──
  "topic-iut": () => (
    <Frame bg="#FFF6E6">
      {[
        [30, "#9FD6A9"],
        [140, "#BFE7FF"],
      ].map(([x, c]) => (
        <g key={x as number}>
          <path d={`M${x} 70 l35 -28 l35 28 v56 h-70Z`} fill={c as string} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x={(x as number) + 26} y="96" width="18" height="30" fill={BROWN} stroke={INK} strokeWidth="2" />
        </g>
      ))}
      <Kid x={112} y={104} s={0.6} hair={BROWN} mood="laugh" />
      <Kid x={130} y={110} s={0.5} hair={ORANGE} mood="laugh" flip />
      <Heart x={120} y={60} s={1} />
      <path d="M0 132 H240" stroke="#C9B48E" strokeWidth="4" />
    </Frame>
  ),
  "cat-bell": () => (
    <Frame bg="#F3EEFA">
      <g transform="translate(70 100)">
        <ellipse rx="34" ry="22" fill="#F7B267" stroke={INK} strokeWidth="2.5" />
        <circle cx="-30" cy="-14" r="18" fill="#F7B267" stroke={INK} strokeWidth="2.5" />
        <path d="M-42 -28 l-2 -14 l10 8 M-24 -30 l6 -12 l2 12" fill="#F7B267" stroke={INK} strokeWidth="2" />
        <path d="M-38 -16 q3 -3 6 0 M-26 -16 q3 -3 6 0" stroke={INK} strokeWidth="2" fill="none" />
      </g>
      <Mouse x={170} y={120} />
      <Mouse x={200} y={110} />
      <circle cx="186" cy="80" r="8" fill={YELLOW} stroke={INK} strokeWidth="2" />
      <text x="140" y="40" fontSize="12" fontWeight="800" fill={INK}>
        누가 달지…?
      </text>
    </Frame>
  ),
  age: () => (
    <Frame bg="#FFF0F3">
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={40 + i * 26} y={130 - (i + 1) * 18} width="26" height={(i + 1) * 18} fill="#E8D3B0" stroke={INK} strokeWidth="2" />
      ))}
      <Kid x={170} y={84} s={0.95} hair="#E8E8EE" mood="frown" />
      <path d="M156 76 h10 M174 76 h10" stroke={INK} strokeWidth="2" />
      <text x="140" y="34" fontSize="12" fontWeight="800" fill={INK}>
        아이고, 다리야
      </text>
    </Frame>
  ),
  spit: () => (
    <Frame bg="#EAF2FC">
      <path d="M30 120 H210" stroke="#C9B48E" strokeWidth="4" />
      <Kid x={80} y={104} s={0.8} hair={BROWN} mood="open" />
      <path d="M80 80 q10 -30 0 -56 q-10 26 0 56" stroke={BLUE} strokeWidth="2" fill="none" strokeDasharray="3 4" />
      <ellipse cx="80" cy="22" rx="5" ry="6" fill="#BFE7FF" stroke={INK} strokeWidth="1.5" />
      <text x="120" y="60" fontSize="12" fontWeight="800" fill={INK}>
        나한테 돌아와요!
      </text>
    </Frame>
  ),
  "thief-foot": () => (
    <Frame bg="#EEF1FA">
      <Kid x={100} y={80} s={1} hair={INK} mood="frown" />
      <rect x="76" y="70" width="48" height="10" rx="5" fill={INK} />
      <path d="M80 112 l-12 26 M120 112 l12 26" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <Zig x={60} y={132} s={0.9} color={YELLOW} />
      <Zig x={144} y={132} s={0.9} color={YELLOW} />
      <text x="146" y="40" fontSize="12" fontWeight="800" fill={RED}>
        난 안 그랬어!
      </text>
    </Frame>
  ),
  "dirty-dogs": () => (
    <Frame bg="#FFF6E6">
      {[
        [70, "#C98A4B", BROWN],
        [170, "#F4E7C8", "#E8D3B0"],
      ].map(([x, c, spot], i) => (
        <g key={i} transform={`translate(${x} 100) scale(${i ? -1 : 1} 1)`}>
          <ellipse rx="30" ry="18" fill={c as string} stroke={INK} strokeWidth="2.5" />
          <circle cx="28" cy="-14" r="14" fill={c as string} stroke={INK} strokeWidth="2.5" />
          <ellipse cx="22" cy="-26" rx="5" ry="9" fill={c as string} stroke={INK} strokeWidth="2" />
          <circle cx="32" cy="-16" r="2" fill={INK} />
          <ellipse cx={-6} cy="0" rx={i ? 4 : 14} ry={i ? 3 : 10} fill={spot as string} />
          <path d="M-18 16 v12 M14 16 v12" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}
      <text x="40" y="40" fontSize="12" fontWeight="800" fill={INK}>
        너 지저분해!
      </text>
      <text x="150" y="40" fontSize="12" fontWeight="800" fill={RED}>
        누가 할 소리?
      </text>
    </Frame>
  ),
  avoid: () => (
    <Frame bg="#EDF7E6">
      <path d="M0 126 H240" stroke="#C9B48E" strokeWidth="4" />
      <path d="M100 120 q-12 0 -10 -8 q2 -8 10 -6 q4 -8 10 -2 q8 2 6 10 q-4 6 -16 6Z" fill="#8A6040" stroke={INK} strokeWidth="2" />
      <path d="M96 96 q4 -8 0 -14 M108 94 q4 -8 0 -14" stroke="#9AA3B2" strokeWidth="2" fill="none" />
      <Kid x={180} y={96} s={0.9} hair={BROWN} mood="smile" />
      <path d="M130 100 q20 -30 40 -30" stroke={INK} strokeWidth="2" fill="none" strokeDasharray="4 4" />
      <text x="20" y="40" fontSize="12" fontWeight="800" fill={INK}>
        살짝 비켜 가요
      </text>
    </Frame>
  ),
  flying: () => (
    <Frame bg="#EAF2FC">
      <path d="M0 130 H240" stroke="#C9B48E" strokeWidth="4" />
      <Kid x={70} y={104} s={0.8} hair={BROWN} mood="laugh" />
      <path d="M56 124 l-10 6 M84 124 l10 6" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <Bird x={170} y={50} />
      <path d="M140 60 q-10 6 -24 4" stroke={INK} strokeWidth="2" fill="none" strokeDasharray="3 4" />
      <text x="20" y="40" fontSize="12" fontWeight="800" fill={INK}>
        내가 제일 빨라!
      </text>
    </Frame>
  ),
  "extra-cake": () => (
    <Frame bg="#FFF0F3">
      <Kid x={60} y={92} s={0.95} hair={BROWN} mood="smile" />
      <Kid x={180} y={92} s={0.95} hair={INK} mood="open" flip />
      <g transform="translate(120 96)">
        <ellipse rx="22" ry="7" fill="#fff" stroke={INK} strokeWidth="2" />
        <rect x="-14" y="-16" width="12" height="10" rx="3" fill={PINK} stroke={INK} strokeWidth="1.5" />
        <rect x="2" y="-16" width="12" height="10" rx="3" fill="#9FD6A9" stroke={INK} strokeWidth="1.5" />
      </g>
      <text x="80" y="40" fontSize="12" fontWeight="800" fill={INK}>
        너도 하나 더 먹어
      </text>
    </Frame>
  ),
  "trust-axe": () => (
    <Frame bg="#FFF6E6">
      <path d="M100 30 L130 110" stroke={BROWN} strokeWidth="6" strokeLinecap="round" />
      <path d="M96 22 q-22 4 -18 24 q14 -6 24 -8Z" fill="#C9D2DE" stroke={INK} strokeWidth="2" />
      <path d="M120 128 q20 -14 40 0 v6 h-40Z" fill={SKIN} stroke={INK} strokeWidth="2.5" />
      <Zig x={150} y={108} s={1.1} color={RED} />
      <text x="160" y="60" fontSize="14" fontWeight="800" fill={RED}>
        앗, 내 발!
      </text>
    </Frame>
  ),
  fart: () => (
    <Frame bg="#EDF7E6">
      <Kid x={70} y={92} s={0.95} hair={BROWN} mood="angry" />
      <path d="M40 116 q-16 4 -20 -6 q-4 -10 8 -12 q2 -10 14 -6" fill="#D9E6A0" stroke={INK} strokeWidth="1.5" opacity="0.8" />
      <Kid x={180} y={96} s={0.85} hair={ORANGE} mood="frown" flip />
      <text x="100" y="40" fontSize="12" fontWeight="800" fill={RED}>
        왜 나만 쳐다봐!
      </text>
    </Frame>
  ),
  "paper-lift": () => (
    <Frame bg="#EAF2FC">
      <Kid x={60} y={100} s={0.85} hair={BROWN} mood="laugh" />
      <Kid x={180} y={100} s={0.85} hair={ORANGE} mood="laugh" flip />
      <path d="M80 72 L160 72 L168 82 L88 82Z" fill="#fff" stroke={INK} strokeWidth="2" />
      <path d="M78 90 l6 -10 M162 90 l-6 -10" stroke={SKIN} strokeWidth="6" strokeLinecap="round" />
      <text x="82" y="40" fontSize="12" fontWeight="800" fill={INK}>
        같이 하면 가뿐!
      </text>
    </Frame>
  ),
  "sick-medicine": () => (
    <Frame bg="#FFF0F3">
      <Kid x={70} y={92} s={0.95} hair={BROWN} mood="cry" />
      <rect x="54" y="62" width="20" height="8" rx="2" fill="#fff" stroke={INK} strokeWidth="1.5" transform="rotate(-20 64 66)" />
      <Kid x={180} y={92} s={0.95} hair={INK} mood="smile" flip />
      <rect x="130" y="90" width="22" height="16" rx="4" fill="#fff" stroke={INK} strokeWidth="2" />
      <path d="M141 94 v8 M137 98 h8" stroke={RED} strokeWidth="2.5" />
      <text x="110" y="40" fontSize="12" fontWeight="800" fill={INK}>
        얄미워…
      </text>
    </Frame>
  ),
  "fan-fire": () => (
    <Frame bg="#FFF6E6">
      <path d="M40 70 l40 -32 l40 32 v60 h-80Z" fill="#E8D3B0" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M60 60 q10 -30 20 -10 q10 -26 20 4 q-6 -6 -10 6 q-10 -10 -10 6 q-8 -8 -20 -6Z" fill={ORANGE} stroke={RED} strokeWidth="2" />
      <Kid x={180} y={96} s={0.85} hair={BROWN} mood="laugh" flip />
      <path d="M150 90 l-20 -20 a20 20 0 0 1 22 -6Z" fill={BLUE} stroke={INK} strokeWidth="2" />
      <path d="M126 80 q-8 -2 -14 2 M128 92 q-10 0 -16 4" stroke={INK} strokeWidth="2" fill="none" />
      <text x="140" y="40" fontSize="12" fontWeight="800" fill={RED}>
        그러면 안 돼요!
      </text>
    </Frame>
  ),
  boatmen: () => (
    <Frame bg="#E4F4FA">
      <path d="M140 110 L190 40 L240 110Z" fill="#6FC28A" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M0 120 q20 -6 40 0 t40 0 t40 0 V132 a18 18 0 0 1 -18 18 H0Z" fill="#5BB5F0" />
      <path d="M100 90 h70 l-10 20 h-50Z" fill={BROWN} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" transform="rotate(-25 135 100)" />
      {[110, 130, 150].map((x, i) => (
        <circle key={x} cx={x} cy={84 - i * 9} r="7" fill={SKIN} stroke={INK} strokeWidth="1.5" />
      ))}
      <text x="16" y="40" fontSize="12" fontWeight="800" fill={INK}>
        이쪽! 저쪽! 아니 산으로?
      </text>
    </Frame>
  ),
  "people-money": () => (
    <Frame bg="#EDF7E6">
      <Kid x={70} y={90} s={1.05} hair={BROWN} mood="laugh" />
      <Heart x={70} y={40} s={1.2} />
      <text x="110" y="96" fontSize="22" fontWeight="800" fill={INK}>
        &gt;
      </text>
      {[0, 1, 2].map((i) => (
        <circle key={i} cx="180" cy={110 - i * 10} r="16" fill={YELLOW} stroke={INK} strokeWidth="2" />
      ))}
      <text x="174" y="95" fontSize="12" fontWeight="800" fill={INK}>
        ₩
      </text>
    </Frame>
  ),
  equal: () => (
    <Frame bg="#F3EEFA">
      <path d="M20 120 H220" stroke="#9AA3B2" strokeWidth="4" />
      <Kid x={50} y={96} s={0.75} hair={INK} mood="smile" />
      <Kid x={95} y={96} s={0.75} hair={BROWN} mood="laugh" />
      <Kid x={140} y={96} s={0.75} hair={ORANGE} mood="smile" />
      <Kid x={185} y={96} s={0.75} hair={YELLOW} mood="laugh" />
      <text x="56" y="40" fontSize="12" fontWeight="800" fill={PURPLE}>
        모두 똑같이 소중해요
      </text>
    </Frame>
  ),
  "kid-fight": () => (
    <Frame bg="#FFF6E6">
      <Kid x={80} y={110} s={0.6} hair={BROWN} mood="angry" />
      <Kid x={160} y={110} s={0.6} hair={ORANGE} mood="angry" flip />
      <Kid x={50} y={60} s={0.9} hair={INK} mood="angry" />
      <Kid x={190} y={60} s={0.9} hair={BROWN} mood="angry" flip />
      <Zig x={120} y={100} s={1} color={RED} />
      <Zig x={120} y={52} s={1.4} color={RED} />
    </Frame>
  ),
  jade: () => (
    <Frame bg="#EAF2FC">
      <ellipse cx="120" cy="80" rx="56" ry="44" fill="#6FC28A" stroke={INK} strokeWidth="2.5" />
      <ellipse cx="100" cy="64" rx="14" ry="8" fill="#BFEBCB" />
      <circle cx="148" cy="98" r="3" fill={INK} />
      <path d="M156 106 a14 14 0 1 0 -16 -16" stroke={RED} strokeWidth="2" fill="none" strokeDasharray="3 3" />
      <text x="20" y="140" fontSize="12" fontWeight="800" fill={INK}>
        아주 작은 흠 하나
      </text>
    </Frame>
  ),
  "log-bridge": () => (
    <Frame bg="#E4F4FA">
      <path d="M0 120 q30 -8 60 0 t60 0 t60 0 t60 0 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#5BB5F0" />
      <rect x="20" y="96" width="200" height="12" rx="6" fill={BROWN} stroke={INK} strokeWidth="2.5" />
      <Kid x={80} y={70} s={0.8} hair={BROWN} mood="frown" />
      <Kid x={160} y={70} s={0.8} hair={INK} mood="frown" flip />
      <text x="96" y="30" fontSize="14" fontWeight="800" fill={RED}>
        헉!
      </text>
    </Frame>
  ),
  neighbor: () => (
    <Frame bg="#FFF6E6">
      <path d="M20 70 l40 -30 l40 30 v60 h-80Z" fill="#BFE7FF" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M140 70 l40 -30 l40 30 v60 h-80Z" fill="#9FD6A9" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <Kid x={96} y={104} s={0.7} hair={BROWN} mood="laugh" />
      <Kid x={146} y={98} s={0.85} hair={INK} mood="smile" flip />
      <ellipse cx="122" cy="110" rx="12" ry="5" fill="#fff" stroke={INK} strokeWidth="1.5" />
      <Heart x={120} y={64} s={1} />
    </Frame>
  ),
  "puppy-tiger": () => (
    <Frame bg="#EDF7E6">
      <g transform="translate(170 90)">
        <ellipse rx="40" ry="28" fill={ORANGE} stroke={INK} strokeWidth="2.5" />
        <path d="M-20 -26 v14 M0 -28 v16 M20 -26 v14" stroke={INK} strokeWidth="3" />
        <circle cx="-14" cy="-2" r="3.5" fill={INK} />
        <circle cx="14" cy="-2" r="3.5" fill={INK} />
        <path d="M-10 12 q10 8 20 0" stroke={INK} strokeWidth="2.5" fill="none" />
      </g>
      <g transform="translate(64 112) scale(1.6)">
        <ellipse rx="16" ry="10" fill="#F4E7C8" stroke={INK} strokeWidth="2" />
        <circle cx="14" cy="-8" r="9" fill="#F4E7C8" stroke={INK} strokeWidth="2" />
        <ellipse cx="10" cy="-16" rx="3" ry="6" fill="#C98A4B" stroke={INK} strokeWidth="1.5" />
        <circle cx="17" cy="-9" r="1.6" fill={INK} />
      </g>
      <text x="30" y="50" fontSize="13" fontWeight="800" fill={INK}>
        멍! 덤벼!
      </text>
    </Frame>
  ),
  // ── 날씨 ──
  "topic-nalssi": () => (
    <Frame bg="#E4F4FA">
      <Sun x={60} y={50} r={20} />
      <path d="M110 50 q12 -16 30 -6 q14 -10 26 4 q14 0 12 14 h-66 q-14 -4 -2 -12Z" fill="#fff" stroke={INK} strokeWidth="2" />
      <path d="M150 80 q12 -16 30 -6 q14 -10 26 4 q14 0 12 14 h-66 q-14 -4 -2 -12Z" fill="#9AA3B2" stroke={INK} strokeWidth="2" />
      <path d="M160 100 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M176 100 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M192 100 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M208 100 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M20 140 a40 40 0 0 1 80 0" stroke={RED} strokeWidth="5" fill="none" />
      <path d="M28 140 a32 32 0 0 1 64 0" stroke={YELLOW} strokeWidth="5" fill="none" />
      <path d="M36 140 a24 24 0 0 1 48 0" stroke={BLUE} strokeWidth="5" fill="none" />
    </Frame>
  ),
  cherry: () => (
    <Frame bg="#FFF0F3">
      <rect x="54" y="80" width="14" height="60" fill={BROWN} stroke={INK} strokeWidth="2.5" />
      <circle cx="61" cy="60" r="40" fill="#F9C6D6" stroke={INK} strokeWidth="2.5" />
      {[[40, 50], [70, 40], [80, 70], [50, 76]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="5" fill="#fff" stroke={PINK} strokeWidth="1.5" />
      ))}
      <path d="M130 140 v-30 M150 140 v-36 M170 140 v-30 M190 140 v-34" stroke="#E8C040" strokeWidth="4" />
      {[130, 150, 170, 190].map((x, i) => (
        <ellipse key={x} cx={x} cy={i % 2 ? 100 : 106} rx="6" ry="10" fill="#F4D35E" stroke={INK} strokeWidth="1.5" />
      ))}
      <text x="130" y="40" fontSize="12" fontWeight="800" fill={INK}>
        일찍 피었네!
      </text>
    </Frame>
  ),
  "spring-rain": () => (
    <Frame bg="#EDF7E6">
      <path d="M20 30 q12 -16 30 -6 q14 -10 26 4 q14 0 12 14 h-66 q-14 -4 -2 -12Z" fill="#C9D2DE" stroke={INK} strokeWidth="2" />
      <path d="M30 50 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M46 50 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M62 50 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M78 50 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <Kid x={170} y={90} s={0.95} hair={INK} mood="laugh" />
      <ellipse cx="170" cy="130" rx="40" ry="9" fill="#fff" stroke={INK} strokeWidth="2" />
      {[150, 166, 182].map((x) => (
        <circle key={x} cx={x} cy="124" r="8" fill="#F4C15E" stroke={INK} strokeWidth="1.5" />
      ))}
      <path d="M0 130 h100" stroke="#9FD6A9" strokeWidth="10" />
    </Frame>
  ),
  "rice-rain": () => (
    <Frame bg="#EAF2FC">
      <path d="M80 30 q12 -16 30 -6 q14 -10 26 4 q14 0 12 14 h-66 q-14 -4 -2 -12Z" fill="#C9D2DE" stroke={INK} strokeWidth="2" />
      <path d="M90 50 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M106 50 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M122 50 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M138 50 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M0 110 H240 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#7DC4E8" />
      {[30, 60, 90, 120, 150, 180, 210].map((x) => (
        <path key={x} d={`M${x} 120 v-20 M${x} 108 l-6 -8 M${x} 108 l6 -8`} stroke={GREEN} strokeWidth="2.5" strokeLinecap="round" />
      ))}
      <text x="160" y="40" fontSize="12" fontWeight="800" fill={INK}>
        쌀처럼 귀한 비
      </text>
    </Frame>
  ),
  "jar-crack": () => (
    <Frame bg="#EEF1FA">
      <path d="M90 60 q-30 10 -30 40 q0 30 30 36 h40 q30 -6 30 -36 q0 -30 -30 -40Z" fill="#8A6040" stroke={INK} strokeWidth="2.5" />
      <rect x="92" y="50" width="36" height="12" rx="4" fill="#6A4630" stroke={INK} strokeWidth="2" />
      <path d="M110 70 l-6 14 l8 8 l-6 16" stroke="#fff" strokeWidth="2.5" fill="none" />
      {[30, 190, 210, 40].map((x, i) => (
        <path key={i} d={`M${x} ${40 + i * 20} l6 6 M${x + 6} ${40 + i * 20} l-6 6 M${x + 3} ${38 + i * 20} v10`} stroke="#9FC3E6" strokeWidth="2" />
      ))}
      <text x="110" y="30" fontSize="12" fontWeight="800" fill={BLUE}>
        으슬으슬 꽃샘추위
      </text>
    </Frame>
  ),
  monsoon: () => (
    <Frame bg="#9AA3B2">
      <path d="M20 24 q12 -16 30 -6 q14 -10 26 4 q14 0 12 14 h-66 q-14 -4 -2 -12Z" fill="#5B5B66" stroke={INK} strokeWidth="2" />
      <path d="M130 30 q12 -16 30 -6 q14 -10 26 4 q14 0 12 14 h-66 q-14 -4 -2 -12Z" fill="#5B5B66" stroke={INK} strokeWidth="2" />
      <path d="M30 52 l-4 10" stroke="#BFE7FF" strokeWidth="3" strokeLinecap="round" />
      <path d="M50 52 l-4 10" stroke="#BFE7FF" strokeWidth="3" strokeLinecap="round" />
      <path d="M70 52 l-4 10" stroke="#BFE7FF" strokeWidth="3" strokeLinecap="round" />
      <path d="M90 52 l-4 10" stroke="#BFE7FF" strokeWidth="3" strokeLinecap="round" />
      <path d="M140 52 l-4 10" stroke="#BFE7FF" strokeWidth="3" strokeLinecap="round" />
      <path d="M160 52 l-4 10" stroke="#BFE7FF" strokeWidth="3" strokeLinecap="round" />
      <path d="M180 52 l-4 10" stroke="#BFE7FF" strokeWidth="3" strokeLinecap="round" />
      <path d="M200 52 l-4 10" stroke="#BFE7FF" strokeWidth="3" strokeLinecap="round" />
      <path d="M0 110 q30 -6 60 0 t60 0 t60 0 t60 0 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#5BB5F0" stroke={INK} strokeWidth="2" />
      <path d="M80 112 l20 -16 l20 16 v20 h-40Z" fill="#E8D3B0" stroke={INK} strokeWidth="2" />
    </Frame>
  ),
  shower: () => (
    <Frame bg="#EAF2FC">
      <Sun x={40} y={36} r={14} />
      <path d="M120 30 q12 -16 30 -6 q14 -10 26 4 q14 0 12 14 h-66 q-14 -4 -2 -12Z" fill="#7A8494" stroke={INK} strokeWidth="2" />
      <path d="M130 52 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M146 52 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M162 52 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M178 52 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M194 52 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M60 110 h80 v6 h-80Z" fill={RED} stroke={INK} strokeWidth="2" />
      <Kid x={80} y={124} s={0.55} hair={BROWN} mood="open" />
      <Kid x={116} y={124} s={0.55} hair={INK} mood="laugh" />
      <text x="20" y="80" fontSize="12" fontWeight="800" fill={INK}>
        갑자기 쏴아!
      </text>
    </Frame>
  ),
  radish: () => (
    <Frame bg="#FFF6E6">
      <g transform="translate(80 70) rotate(-10)">
        <path d="M-16 -20 q-14 -24 -4 -34 q6 14 10 26 M0 -22 q0 -26 10 -34 q4 16 -2 30 M14 -20 q14 -20 24 -22 q-4 16 -16 24" fill="#6FC28A" stroke={INK} strokeWidth="2" />
        <path d="M-18 -20 h36 q4 40 -10 70 q-8 40 -8 50 q-2 -10 -8 -50 q-14 -30 -10 -70Z" fill="#fff" stroke={INK} strokeWidth="2.5" />
      </g>
      <path d="M130 70 h30 l-6 -6 M160 70 l-6 6" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M180 40 l6 6 M186 40 l-6 6 M183 38 v10 M200 70 l6 6 M206 70 l-6 6 M203 68 v10" stroke="#9FC3E6" strokeWidth="2.5" />
      <text x="140" y="120" fontSize="12" fontWeight="800" fill={BLUE}>
        올겨울은 추워요
      </text>
    </Frame>
  ),
  "fall-rain": () => (
    <Frame bg="#FFF1E0">
      <path d="M20 30 q12 -16 30 -6 q14 -10 26 4 q14 0 12 14 h-66 q-14 -4 -2 -12Z" fill="#C9D2DE" stroke={INK} strokeWidth="2" />
      <path d="M30 52 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M50 52 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M70 52 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M140 60 h50 l10 14 h-8 v56 h-54 v-56 h-8Z" fill="#F4E7C8" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M150 90 h34 M150 104 h34" stroke="#E8C690" strokeWidth="2" />
      <path d="M110 120 q6 -6 12 0 M30 110 q8 -10 16 -2" stroke={ORANGE} strokeWidth="4" fill="none" strokeLinecap="round" />
      <text x="20" y="130" fontSize="12" fontWeight="800" fill={INK}>
        내복 꺼낼 때!
      </text>
    </Frame>
  ),
  broom: () => (
    <Frame bg="#FFF1E0">
      <path d="M130 24 q12 -16 30 -6 q14 -10 26 4 q14 0 12 14 h-66 q-14 -4 -2 -12Z" fill="#C9D2DE" stroke={INK} strokeWidth="2" />
      <path d="M150 48 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <path d="M170 48 l-4 10" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
      <Kid x={90} y={100} s={0.9} hair={BROWN} mood="laugh" />
      <path d="M60 72 L130 50" stroke={BROWN} strokeWidth="4" strokeLinecap="round" />
      <path d="M50 64 l14 -6 l6 22 q-14 4 -22 -4Z" fill="#E8C040" stroke={INK} strokeWidth="2" />
      <text x="140" y="120" fontSize="12" fontWeight="800" fill={INK}>
        이걸로도 충분!
      </text>
    </Frame>
  ),
  "fog-harvest": () => (
    <Frame bg="#FFF6E0">
      <Sun x={190} y={36} r={16} />
      <path d="M0 100 H240 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#E8C040" />
      {[20, 50, 80, 110, 140, 170, 200].map((x) => (
        <path key={x} d={`M${x} 130 v-24 q8 -2 10 -12`} stroke="#C99A20" strokeWidth="3" fill="none" strokeLinecap="round" />
      ))}
      <path d="M0 70 h150 M20 82 h120" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity="0.8" />
      <text x="20" y="40" fontSize="12" fontWeight="800" fill={INK}>
        안개 걷히면 쨍쨍
      </text>
    </Frame>
  ),
  "fall-weather": () => (
    <Frame bg="#EAF2FC">
      <Sun x={50} y={40} r={14} />
      <path d="M150 40 q12 -16 30 -6 q14 -10 26 4 q14 0 12 14 h-66 q-14 -4 -2 -12Z" fill="#9AA3B2" stroke={INK} strokeWidth="2" />
      <path d="M40 80 h50 l-6 -6 M90 80 l-6 6" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M110 80 q20 -6 30 4 q10 10 24 2" stroke="#9FC3E6" strokeWidth="3" fill="none" />
      <Kid x={180} y={110} s={0.8} hair={BROWN} mood="frown" />
      <text x="20" y="136" fontSize="12" fontWeight="800" fill={INK}>
        맑다가 금방 바뀌어요
      </text>
    </Frame>
  ),
  mosquito: () => (
    <Frame bg="#E9F6EE">
      <g transform="translate(110 76)">
        <ellipse rx="22" ry="8" fill="#5B5B66" stroke={INK} strokeWidth="2" />
        <circle cx="-24" cy="-2" r="8" fill="#5B5B66" stroke={INK} strokeWidth="2" />
        <path d="M-32 -2 q-14 4 -18 14" stroke={INK} strokeWidth="2" fill="none" />
        <ellipse cx="-4" cy="-16" rx="14" ry="7" fill="#fff" stroke={INK} strokeWidth="1.5" opacity="0.8" />
        <ellipse cx="10" cy="-14" rx="12" ry="6" fill="#fff" stroke={INK} strokeWidth="1.5" opacity="0.8" />
        <path d="M-10 6 l-6 16 M0 6 l0 18 M10 6 l6 16" stroke={INK} strokeWidth="1.5" />
        <circle cx="-26" cy="-4" r="1.8" fill="#fff" />
      </g>
      <path d="M150 30 q10 10 20 0 q10 10 20 0" stroke="#9FC3E6" strokeWidth="3" fill="none" />
      <text x="20" y="40" fontSize="12" fontWeight="800" fill={INK}>
        아이고, 힘 빠져…
      </text>
      <text x="150" y="130" fontSize="12" fontWeight="800" fill={GREEN}>
        선선한 바람
      </text>
    </Frame>
  ),
  "barley-snow": () => (
    <Frame bg="#EAF2FC">
      {[30, 70, 120, 170, 210, 50, 150].map((x, i) => (
        <circle key={i} cx={x} cy={20 + (i * 13) % 50} r="4" fill="#fff" stroke="#9FC3E6" strokeWidth="1.5" />
      ))}
      <path d="M0 100 q60 -14 120 0 t120 0 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#fff" stroke={INK} strokeWidth="2" />
      {[50, 100, 150, 200].map((x) => (
        <path key={x} d={`M${x} 98 v-12 M${x} 92 l-6 -6 M${x} 92 l6 -6`} stroke={GREEN} strokeWidth="2.5" strokeLinecap="round" />
      ))}
      <text x="70" y="130" fontSize="12" fontWeight="800" fill={BLUE}>
        눈 이불 덮고 쿨쿨
      </text>
    </Frame>
  ),
  "fine-snow": () => (
    <Frame bg="#DDE8F5">
      {Array.from({ length: 24 }, (_, i) => (
        <circle key={i} cx={(i * 37) % 230 + 6} cy={(i * 23) % 80 + 10} r="1.8" fill="#fff" />
      ))}
      <Kid x={120} y={104} s={1} hair={BROWN} mood="frown" />
      <circle cx="96" cy="104" r="8" fill={RED} stroke={INK} strokeWidth="2" />
      <circle cx="144" cy="104" r="8" fill={RED} stroke={INK} strokeWidth="2" />
      <path d="M96 96 q24 -30 48 0" stroke={RED} strokeWidth="4" fill="none" />
      <text x="160" y="40" fontSize="12" fontWeight="800" fill={BLUE}>
        덜덜덜
      </text>
    </Frame>
  ),
  solstice: () => (
    <Frame bg="#26305A">
      <Moon x={200} y={30} />
      <Star x={40} y={30} />
      <Star x={120} y={20} s={1.2} />
      <ellipse cx="100" cy="116" rx="44" ry="14" fill="#fff" stroke={INK} strokeWidth="2" />
      <path d="M60 116 a40 22 0 0 0 80 0Z" fill="#fff" stroke={INK} strokeWidth="2" />
      <ellipse cx="100" cy="112" rx="34" ry="8" fill="#8E3A3A" />
      {[86, 100, 114].map((x) => (
        <circle key={x} cx={x} cy="110" r="4" fill="#fff" stroke={INK} strokeWidth="1" />
      ))}
      <text x="140" y="80" fontSize="12" fontWeight="800" fill="#FFE9A8">
        팥죽 먹는 날
      </text>
    </Frame>
  ),
  frost: () => (
    <Frame bg="#E4F4FA">
      <Sun x={200} y={34} r={14} />
      <path d="M0 110 H240 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#6FC28A" />
      {[20, 50, 80, 110, 140, 170, 200].map((x) => (
        <path key={x} d={`M${x} 112 l4 -16 l4 16`} fill="#fff" stroke="#9FC3E6" strokeWidth="1.5" />
      ))}
      <text x="20" y="40" fontSize="12" fontWeight="800" fill={INK}>
        하얀 서리, 맑은 하늘
      </text>
    </Frame>
  ),
  "fish-breath": () => (
    <Frame bg="#EAF2FC">
      <path d="M150 20 q12 -16 30 -6 q14 -10 26 4 q14 0 12 14 h-66 q-14 -4 -2 -12Z" fill="#9AA3B2" stroke={INK} strokeWidth="2" />
      <path d="M0 80 q20 -6 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#5BB5F0" stroke={INK} strokeWidth="2" />
      {[70, 130].map((x) => (
        <g key={x} transform={`translate(${x} 94) rotate(-70)`}>
          <ellipse rx="16" ry="9" fill={ORANGE} stroke={INK} strokeWidth="2" />
          <path d="M-14 0 l-10 -7 v14Z" fill={ORANGE} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="8" cy="-3" r="1.8" fill={INK} />
          <circle cx="16" cy="0" r="3" fill="none" stroke={INK} strokeWidth="1.5" />
        </g>
      ))}
      <text x="20" y="40" fontSize="12" fontWeight="800" fill={INK}>
        뻐끔뻐끔
      </text>
    </Frame>
  ),
  "sun-halo": () => (
    <Frame bg="#EAF2FC">
      <circle cx="120" cy="64" r="44" fill="none" stroke="#F4D35E" strokeWidth="5" opacity="0.8" />
      <circle cx="120" cy="64" r="50" fill="none" stroke="#9FC3E6" strokeWidth="3" opacity="0.7" />
      <Sun x={120} y={64} r={16} />
      <path d="M160 120 q12 -16 30 -6 q14 -10 26 4 q14 0 12 14 h-66 q-14 -4 -2 -12Z" fill="#9AA3B2" stroke={INK} strokeWidth="2" />
      <text x="16" y="136" fontSize="12" fontWeight="800" fill={INK}>
        해에 동그란 테가!
      </text>
    </Frame>
  ),
  "sound-far": () => (
    <Frame bg="#EEF1FA">
      <rect x="20" y="96" width="70" height="26" rx="6" fill={RED} stroke={INK} strokeWidth="2.5" />
      <circle cx="36" cy="124" r="6" fill={INK} />
      <circle cx="74" cy="124" r="6" fill={INK} />
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${100 + i * 14} 90 q8 18 0 36`} stroke={INK} strokeWidth="2.5" fill="none" />
      ))}
      <Kid x={190} y={100} s={0.9} hair={BROWN} mood="open" flip />
      <path d="M168 98 q-6 4 0 10" stroke={INK} strokeWidth="2" fill="none" />
      <text x="120" y="40" fontSize="12" fontWeight="800" fill={INK}>
        칙칙폭폭, 크게 들려!
      </text>
    </Frame>
  ),
  swallow: () => (
    <Frame bg="#DDE3EC">
      <path d="M140 20 q12 -16 30 -6 q14 -10 26 4 q14 0 12 14 h-66 q-14 -4 -2 -12Z" fill="#7A8494" stroke={INK} strokeWidth="2" />
      <path d="M0 126 H240" stroke="#9FD6A9" strokeWidth="10" />
      {[70, 150].map((x, i) => (
        <g key={x} transform={`translate(${x} ${104 + i * 6})`}>
          <path d="M-18 -4 q10 -6 18 2 q8 -8 18 -2 l-14 6 l12 10 l-16 -4 l-8 4 l-8 -4 l-16 4 l12 -10Z" fill="#26305A" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="0" cy="0" r="2" fill="#fff" />
        </g>
      ))}
      <text x="16" y="40" fontSize="12" fontWeight="800" fill={INK}>
        낮게 쌩쌩
      </text>
    </Frame>
  ),
  spider: () => (
    <Frame bg="#E4F4FA">
      <Sun x={200} y={32} r={14} />
      <g transform="translate(90 80)">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <path key={i} d={`M0 0 L${Math.cos((i * Math.PI) / 4) * 56} ${Math.sin((i * Math.PI) / 4) * 56}`} stroke="#9AA3B2" strokeWidth="1.2" />
        ))}
        {[14, 28, 42, 56].map((r) => (
          <circle key={r} r={r} fill="none" stroke="#9AA3B2" strokeWidth="1.2" />
        ))}
        <circle r="7" fill={INK} />
        <circle cx="0" cy="-8" r="5" fill={INK} />
        <path d="M-6 -2 l-10 -6 M6 -2 l10 -6 M-6 3 l-10 6 M6 3 l10 6" stroke={INK} strokeWidth="2" />
      </g>
      <text x="150" y="130" fontSize="12" fontWeight="800" fill={INK}>
        오늘은 맑음!
      </text>
    </Frame>
  ),
  // ── 추가 속담 (기존 주제 보충 + 쉽고 어려운 일 + 마음과 태도) ──
  "topic-il": () => (
    <Frame bg="#FFF6E6">
      <circle cx="120" cy="76" r="50" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <circle cx="120" cy="76" r="34" fill={RED} stroke={INK} strokeWidth="2" />
      <circle cx="120" cy="76" r="18" fill="#fff" stroke={INK} strokeWidth="2" />
      <circle cx="120" cy="76" r="6" fill={RED} />
      <path d="M200 30 L124 74" stroke={BROWN} strokeWidth="4" strokeLinecap="round" />
      <path d="M200 30 l10 -6 l-2 12Z" fill={BLUE} stroke={INK} strokeWidth="1.5" />
      <Star x={44} y={34} s={1.4} />
      <text x="20" y="140" fontSize="12" fontWeight="800" fill={INK}>
        쉬운 일? 어려운 일?
      </text>
    </Frame>
  ),
  "topic-maeum": () => (
    <Frame bg="#F3EEFA">
      <Kid x={70} y={90} s={1} hair={BROWN} mood="open" />
      <Kid x={170} y={90} s={1} hair={INK} mood="smile" flip />
      <Heart x={120} y={60} s={1.6} />
      <text x="54" y="44" fontSize="18" fontWeight="800" fill={RED}>!</text>
      <text x="130" y="140" fontSize="12" fontWeight="800" fill={PURPLE}>
        마음과 몸가짐
      </text>
    </Frame>
  ),
  "chimney": () => (
    <Frame bg="#EAF2FC">
      <path d="M40 80 l50 -36 l50 36 v50 h-100Z" fill="#E8D3B0" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="110" y="40" width="16" height="30" fill="#B5543C" stroke={INK} strokeWidth="2" />
      <path d="M118 36 q-10 -10 0 -18 q10 -8 2 -16 M130 34 q14 -8 8 -20" stroke="#9AA3B2" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M70 130 v-24 h20 v24" fill={ORANGE} stroke={INK} strokeWidth="2" />
      <text x="156" y="90" fontSize="12" fontWeight="800" fill={INK}>
        이유가 있겠지?
      </text>
    </Frame>
  ),
  "honey-quiet": () => (
    <Frame bg="#FFF6E0">
      <Kid x={100} y={84} s={1.1} hair={BROWN} mood="shh" />
      <path d="M150 110 h34 v-8 q0 -24 -17 -24 q-17 0 -17 24Z" fill="#F4C15E" stroke={INK} strokeWidth="2.5" />
      <text x="155" y="104" fontSize="11" fontWeight="800" fill={INK}>꿀</text>
      <text x="40" y="40" fontSize="16" fontWeight="800" fill={INK}>…</text>
      <text x="130" y="40" fontSize="12" fontWeight="800" fill={INK}>
        아무 말도 못 해요
      </text>
    </Frame>
  ),
  "sweet-bitter": () => (
    <Frame bg="#FFF0F3">
      <Kid x={120} y={90} s={1} hair={BROWN} mood="frown" />
      <g transform="translate(46 80)"><circle r="16" fill={PINK} stroke={INK} strokeWidth="2" /><path d="M-16 0 l-10 -8 v16Z M16 0 l10 -8 v16Z" fill={PINK} stroke={INK} strokeWidth="2" /></g>
      <g transform="translate(196 84)"><ellipse rx="12" ry="18" fill="#6FC28A" stroke={INK} strokeWidth="2" /><path d="M-6 -6 v10 M4 -10 v14" stroke={INK} strokeWidth="1.5" /></g>
      <text x="26" y="40" fontSize="12" fontWeight="800" fill={RED}>
        달콤 냠!
      </text>
      <text x="170" y="40" fontSize="12" fontWeight="800" fill={GREEN}>
        퉤!
      </text>
    </Frame>
  ),
  "sprout": () => (
    <Frame bg="#EDF7E6">
      <path d="M0 120 H240 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#B98A5E" />
      <path d="M70 120 v-30" stroke={GREEN} strokeWidth="4" />
      <path d="M70 96 q-22 -2 -24 -18 q20 0 24 18Z M70 92 q22 -6 26 -22 q-22 2 -26 22Z" fill="#6FC28A" stroke={INK} strokeWidth="2" />
      <Star x={100} y={70} s={1.2} />
      <path d="M120 80 h24 l-6 -6 M144 80 l-6 6" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      <rect x="182" y="70" width="12" height="50" fill={BROWN} stroke={INK} strokeWidth="2" />
      <circle cx="188" cy="54" r="30" fill="#6FC28A" stroke={INK} strokeWidth="2.5" />
      <text x="14" y="36" fontSize="12" fontWeight="800" fill={INK}>
        어릴 때부터 쑥쑥!
      </text>
    </Frame>
  ),
  "lightning-beans": () => (
    <Frame bg="#26305A">
      <Zig x={70} y={50} s={3} color={YELLOW} />
      <path d="M110 110 h70 a8 8 0 0 1 -8 12 h-54 a8 8 0 0 1 -8 -12Z" fill="#5B5B66" stroke={INK} strokeWidth="2" />
      <path d="M180 112 h40" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      {[126, 140, 154, 168].map((x) => (<circle key={x} cx={x} cy="106" r="5" fill="#E8D27A" stroke={INK} strokeWidth="1.2" />))}
      <text x="124" y="60" fontSize="12" fontWeight="800" fill="#FFE9A8">
        빨리빨리!
      </text>
    </Frame>
  ),
  "frozen-foot": () => (
    <Frame bg="#DDE8F5">
      <path d="M90 60 v50 q0 14 14 14 h40 q8 0 8 -8 q0 -8 -10 -8 h-24 v-48Z" fill="#BFE7FF" stroke={INK} strokeWidth="2.5" />
      {[100, 112, 124].map((x, i) => (<path key={x} d={`M${x} ${70 + i * 12} l6 6 M${x + 6} ${70 + i * 12} l-6 6`} stroke="#fff" strokeWidth="2" />))}
      <text x="150" y="60" fontSize="12" fontWeight="800" fill={BLUE}>
        잠깐은 따뜻…
      </text>
      <text x="150" y="80" fontSize="12" fontWeight="800" fill={RED}>
        금방 더 꽁꽁!
      </text>
    </Frame>
  ),
  "cat-fish": () => (
    <Frame bg="#FFF6E6">
      <g transform="translate(80 100) scale(1)">
        <ellipse rx="26" ry="16" fill="#F7B267" stroke={INK} strokeWidth="2.5" />
        <circle cx="-24" cy="-12" r="14" fill="#F7B267" stroke={INK} strokeWidth="2.5" />
        <path d="M-34 -22 l-2 -12 l9 7 M-18 -24 l5 -10 l2 11" fill="#F7B267" stroke={INK} strokeWidth="2" />
        <circle cx="-29" cy="-13" r="1.8" fill={INK} />
        <circle cx="-20" cy="-13" r="1.8" fill={INK} />
        <path d="M24 -4 q16 -4 14 -20" stroke={INK} strokeWidth="2.5" fill="none" />
      </g>
      <g transform="translate(170 110)"><ellipse rx="22" ry="9" fill="#9FC3E6" stroke={INK} strokeWidth="2" /><path d="M20 0 l12 -8 v16Z" fill="#9FC3E6" stroke={INK} strokeWidth="2" /><circle cx="-12" cy="-2" r="1.8" fill={INK} /></g>
      <text x="120" y="50" fontSize="12" fontWeight="800" fill={INK}>
        지켜 줄게~ 냠냠?
      </text>
    </Frame>
  ),
  "calm-tiger": () => (
    <Frame bg="#EDF7E6">
      <g transform="translate(70 90)">
        <ellipse rx="34" ry="26" fill={ORANGE} stroke={INK} strokeWidth="2.5" />
        <path d="M-18 -24 v12 M0 -26 v14 M18 -24 v12" stroke={INK} strokeWidth="3" />
        <circle cx="-12" cy="-2" r="3" fill={INK} /><circle cx="12" cy="-2" r="3" fill={INK} />
        <path d="M-10 12 q10 -6 20 0" stroke={INK} strokeWidth="2.5" fill="none" />
      </g>
      <Kid x={180} y={96} s={0.9} hair={BROWN} mood="smile" />
      <text x="96" y="40" fontSize="12" fontWeight="800" fill={INK}>
        침착하게, 정신 차리자!
      </text>
    </Frame>
  ),
  "pine-worm": () => (
    <Frame bg="#EDF7E6">
      <rect x="40" y="70" width="14" height="70" fill={BROWN} stroke={INK} strokeWidth="2.5" />
      {[0, 1, 2].map((i) => (<path key={i} d={`M${10 + i * 6} ${70 - i * 18} L47 ${30 - i * 18} L${84 - i * 6} ${70 - i * 18}Z`} fill="#3E8E5A" stroke={INK} strokeWidth="2" strokeLinejoin="round" />))}
      <g transform="translate(150 100)">{[0, 1, 2, 3, 4].map((i) => (<circle key={i} cx={i * 12} cy={Math.sin(i) * 3} r="8" fill="#9FD06A" stroke={INK} strokeWidth="1.5" />))}<circle cx="50" cy="0" r="1.6" fill={INK} /></g>
      <text x="130" y="60" fontSize="12" fontWeight="800" fill={INK}>
        나는 솔잎이 좋아!
      </text>
    </Frame>
  ),
  "small-big-bird": () => (
    <Frame bg="#E4F4FA">
      <path d="M0 132 H240" stroke="#9FD6A9" strokeWidth="8" />
      <g transform="translate(160 60)"><ellipse rx="22" ry="14" fill="#fff" stroke={INK} strokeWidth="2.5" /><circle cx="20" cy="-14" r="9" fill="#fff" stroke={INK} strokeWidth="2.5" /><path d="M28 -14 l20 4 l-20 2" fill={ORANGE} stroke={INK} strokeWidth="1.5" /><path d="M-6 14 l-10 56 M6 14 l14 56" stroke={ORANGE} strokeWidth="3" /></g>
      <g transform="translate(60 116) scale(0.6)">
        <ellipse rx="18" ry="13" fill="#C9A36A" stroke={INK} strokeWidth="2.5" />
        <circle cx="14" cy="-12" r="9" fill="#C9A36A" stroke={INK} strokeWidth="2.5" />
        <path d="M22 -12 l8 2 l-8 3" fill={ORANGE} stroke={INK} strokeWidth="1.5" />
        <circle cx="16" cy="-14" r="1.8" fill={INK} />
        <path d="M-4 13 v10 M6 13 v10" stroke={ORANGE} strokeWidth="3" />
      </g>
      <path d="M52 128 l-10 4 M62 128 l10 4" stroke={ORANGE} strokeWidth="2.5" />
      <text x="16" y="60" fontSize="12" fontWeight="800" fill={INK}>
        따라가기 힘들어…
      </text>
    </Frame>
  ),
  "loach": () => (
    <Frame bg="#EDF7E6">
      <ellipse cx="120" cy="104" rx="100" ry="34" fill="#8A7A5A" stroke={INK} strokeWidth="2.5" />
      <ellipse cx="80" cy="96" rx="30" ry="10" fill="#A8946A" />
      <path d="M100 108 q20 -14 40 0 t40 0" stroke="#5B5B66" strokeWidth="8" fill="none" strokeLinecap="round" />
      <circle cx="182" cy="106" r="1.8" fill="#fff" />
      <g transform="translate(60 112)"><ellipse rx="10" ry="5" fill={ORANGE} stroke={INK} strokeWidth="1.5" /><path d="M-10 0 l-6 -4 v8Z" fill={ORANGE} /></g>
      <text x="20" y="40" fontSize="12" fontWeight="800" fill={INK}>
        물이 흐려졌어요
      </text>
    </Frame>
  ),
  "whale-shrimp": () => (
    <Frame bg="#E4F4FA">
      <path d="M0 70 q20 -6 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#5BB5F0" />
      <g transform="translate(60 100)"><ellipse rx="44" ry="22" fill="#4A6FA5" stroke={INK} strokeWidth="2.5" /><circle cx="26" cy="-4" r="2.5" fill="#fff" /></g>
      <g transform="translate(180 100) scale(-1 1)"><ellipse rx="44" ry="22" fill="#6A8FC5" stroke={INK} strokeWidth="2.5" /><circle cx="26" cy="-4" r="2.5" fill="#fff" /></g>
      <path d="M112 124 q8 -10 16 0 q-8 6 -16 0Z" fill="#F7B267" stroke={INK} strokeWidth="1.5" />
      <Zig x={120} y={80} s={1.2} color={RED} />
      <text x="90" y="40" fontSize="12" fontWeight="800" fill={INK}>
        아야, 난 왜…
      </text>
    </Frame>
  ),
  "rolling-rocks": () => (
    <Frame bg="#FFF6E6">
      <path d="M0 120 H240" stroke="#B98A5E" strokeWidth="14" />
      <ellipse cx="150" cy="110" rx="24" ry="16" fill="#9AA3B2" stroke={INK} strokeWidth="2.5" />
      <circle cx="80" cy="96" r="20" fill="#C9D2DE" stroke={INK} strokeWidth="2.5" />
      <path d="M44 90 q-8 -4 -14 0 M46 100 q-10 0 -16 4" stroke={INK} strokeWidth="2" fill="none" />
      <path d="M100 96 l20 6" stroke={INK} strokeWidth="2.5" />
      <text x="130" y="60" fontSize="12" fontWeight="800" fill={INK}>
        원래 내 자리인데…
      </text>
    </Frame>
  ),
  "worm": () => (
    <Frame bg="#EDF7E6">
      <path d="M0 120 H240 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#B98A5E" />
      <path d="M60 112 q20 -24 40 0 t40 0" stroke="#E88A9A" strokeWidth="10" fill="none" strokeLinecap="round" />
      <circle cx="140" cy="110" r="1.8" fill={INK} />
      <path d="M150 60 l4 -10 M162 64 l8 -8 M168 76 l10 -2" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      <text x="150" y="100" fontSize="14" fontWeight="800" fill={RED}>
        그만해!
      </text>
    </Frame>
  ),
  "duck-foot": () => (
    <Frame bg="#FFF6E6">
      <Kid x={80} y={80} s={1} hair={BROWN} mood="smile" />
      <circle cx="74" cy="96" r="2" fill="#E8C690" /><circle cx="86" cy="98" r="2" fill="#E8C690" />
      <path d="M140 96 l20 -4 l-4 10 l12 -2 l-4 10 l12 0 l-26 12Z" fill={ORANGE} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <text x="120" y="40" fontSize="12" fontWeight="800" fill={INK}>
        난 안 먹었어~
      </text>
    </Frame>
  ),
  "quiet-cat": () => (
    <Frame bg="#FFF0F3">
      <rect x="110" y="90" width="120" height="40" fill="#C9B48E" stroke={INK} strokeWidth="2.5" />
      <ellipse cx="170" cy="86" rx="30" ry="8" fill="#5B5B66" stroke={INK} strokeWidth="2" />
      <g transform="translate(140 78) scale(0.8)">
        <ellipse rx="26" ry="16" fill="#E8E8EE" stroke={INK} strokeWidth="2.5" />
        <circle cx="-24" cy="-12" r="14" fill="#E8E8EE" stroke={INK} strokeWidth="2.5" />
        <path d="M-34 -22 l-2 -12 l9 7 M-18 -24 l5 -10 l2 11" fill="#E8E8EE" stroke={INK} strokeWidth="2" />
        <circle cx="-29" cy="-13" r="1.8" fill={INK} />
        <circle cx="-20" cy="-13" r="1.8" fill={INK} />
        <path d="M24 -4 q16 -4 14 -20" stroke={INK} strokeWidth="2.5" fill="none" />
      </g>
      <text x="16" y="40" fontSize="12" fontWeight="800" fill={INK}>
        얌전한 척, 먼저 쏙!
      </text>
    </Frame>
  ),
  "pheasant-egg": () => (
    <Frame bg="#EDF7E6">
      <g transform="translate(90 90) scale(1.3)">
        <ellipse rx="18" ry="13" fill="#C9733A" stroke={INK} strokeWidth="2.5" />
        <circle cx="14" cy="-12" r="9" fill="#C9733A" stroke={INK} strokeWidth="2.5" />
        <path d="M22 -12 l8 2 l-8 3" fill={ORANGE} stroke={INK} strokeWidth="1.5" />
        <circle cx="16" cy="-14" r="1.8" fill={INK} />
        <path d="M-4 13 v10 M6 13 v10" stroke={ORANGE} strokeWidth="3" />
      </g>
      <path d="M60 86 q-30 -6 -40 -20" stroke="#8A6040" strokeWidth="5" fill="none" />
      <path d="M140 128 q30 -14 60 0Z" fill="#9FD6A9" stroke={INK} strokeWidth="2" />
      <ellipse cx="156" cy="118" rx="9" ry="12" fill="#FFF8E8" stroke={INK} strokeWidth="2" />      <ellipse cx="176" cy="116" rx="9" ry="12" fill="#FFF8E8" stroke={INK} strokeWidth="2" />
      <text x="120" y="40" fontSize="12" fontWeight="800" fill={INK}>
        두 개나 얻었다!
      </text>
    </Frame>
  ),
  "pheasant-hen": () => (
    <Frame bg="#FFF6E6">
      <g transform="translate(70 96) scale(1.1)">
        <ellipse rx="18" ry="13" fill="#C9733A" stroke={INK} strokeWidth="2.5" />
        <circle cx="14" cy="-12" r="9" fill="#C9733A" stroke={INK} strokeWidth="2.5" />
        <path d="M22 -12 l8 2 l-8 3" fill={ORANGE} stroke={INK} strokeWidth="1.5" />
        <circle cx="16" cy="-14" r="1.8" fill={INK} />
        <path d="M-4 13 v10 M6 13 v10" stroke={ORANGE} strokeWidth="3" />
      </g>
      <path d="M40 60 l60 60 M100 60 l-60 60" stroke={RED} strokeWidth="4" opacity="0.7" />
      <path d="M120 90 h24 l-6 -6 M144 90 l-6 6" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      <g transform="translate(190 96) scale(1.1)">
        <ellipse rx="18" ry="13" fill="#fff" stroke={INK} strokeWidth="2.5" />
        <circle cx="14" cy="-12" r="9" fill="#fff" stroke={INK} strokeWidth="2.5" />
        <path d="M22 -12 l8 2 l-8 3" fill={ORANGE} stroke={INK} strokeWidth="1.5" />
        <circle cx="16" cy="-14" r="1.8" fill={INK} />
        <path d="M-4 13 v10 M6 13 v10" stroke={ORANGE} strokeWidth="3" />
      </g>
      <path d="M198 76 q4 -10 10 -2 q4 -8 8 0" fill={RED} stroke={INK} strokeWidth="1.5" />
      <text x="150" y="40" fontSize="12" fontWeight="800" fill={INK}>
        이걸로 대신!
      </text>
    </Frame>
  ),
  "cow-mouse": () => (
    <Frame bg="#EDF7E6">
      <g transform="translate(110 90)"><ellipse rx="44" ry="26" fill="#fff" stroke={INK} strokeWidth="2.5" /><ellipse cx="-8" cy="-6" rx="12" ry="9" fill={INK} /><circle cx="-46" cy="-14" r="16" fill="#fff" stroke={INK} strokeWidth="2.5" /><circle cx="-50" cy="-16" r="2" fill={INK} /><path d="M-30 24 v18 M-10 24 v18 M14 24 v18 M32 24 v18" stroke={INK} strokeWidth="4" strokeLinecap="round" /></g>
      <Mouse x={176} y={128} />
      <path d="M160 80 h-20 l6 -6 M140 80 l6 6" stroke={INK} strokeWidth="2.5" fill="none" transform="rotate(180 150 80)" />
      <text x="150" y="40" fontSize="12" fontWeight="800" fill={INK}>
        어? 잡았다!
      </text>
    </Frame>
  ),
  "pumpkin": () => (
    <Frame bg="#FFF6E6">
      <path d="M0 40 q40 30 80 20 t80 30" stroke={GREEN} strokeWidth="4" fill="none" />
      <path d="M50 50 q-14 -10 -6 -20 q10 4 6 20Z M120 70 q-12 -12 0 -20 q8 8 0 20Z" fill="#6FC28A" stroke={INK} strokeWidth="1.5" />
      <g transform="translate(150 106)"><ellipse rx="40" ry="28" fill={ORANGE} stroke={INK} strokeWidth="2.5" /><path d="M-14 -26 q-6 28 0 54 M14 -26 q6 28 0 54" stroke={INK} strokeWidth="2" fill="none" /><path d="M0 -28 v-10" stroke={GREEN} strokeWidth="5" /></g>
      <Kid x={50} y={110} s={0.75} hair={BROWN} mood="laugh" />
      <text x="110" y="40" fontSize="12" fontWeight="800" fill={RED}>
        우와, 대박!
      </text>
    </Frame>
  ),
  "tooth": () => (
    <Frame bg="#EAF2FC">
      <Kid x={80} y={90} s={1.1} hair={BROWN} mood="laugh" />
      <path d="M150 90 q0 -16 14 -16 q4 0 6 4 q2 -4 6 -4 q14 0 14 16 q0 10 -6 30 q-2 6 -6 0 l-4 -16 q-2 -4 -4 0 l-4 16 q-4 6 -6 0 q-6 -20 -10 -30Z" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <text x="130" y="40" fontSize="12" fontWeight="800" fill={GREEN}>
        아, 시원해!
      </text>
    </Frame>
  ),
  "easy-cake": () => (
    <Frame bg="#FFF0F3">
      <rect x="20" y="110" width="140" height="20" rx="8" fill="#9FC3E6" stroke={INK} strokeWidth="2" />
      <Kid x={60} y={96} s={0.85} hair={BROWN} mood="laugh" />
      <g transform="translate(130 92) scale(0.9)">
        <ellipse rx="26" ry="8" fill="#fff" stroke={INK} strokeWidth="2" />
        <rect x="-18" y="-16" width="14" height="11" rx="3" fill={PINK} stroke={INK} strokeWidth="1.5" />
        <rect x="-2" y="-16" width="14" height="11" rx="3" fill="#9FD6A9" stroke={INK} strokeWidth="1.5" />
        <rect x="-10" y="-26" width="14" height="11" rx="3" fill="#FFF8E8" stroke={INK} strokeWidth="1.5" />
      </g>
      <text x="140" y="40" fontSize="12" fontWeight="800" fill={INK}>
        이 정도는 쉽지~
      </text>
    </Frame>
  ),
  "sky-star": () => (
    <Frame bg="#26305A">
      <Star x={190} y={30} s={2.4} />
      <Star x={60} y={30} />
      <Star x={120} y={50} />
      <path d="M0 132 H240" stroke="#3B4A7A" strokeWidth="10" />
      <Kid x={70} y={110} s={0.75} hair={BROWN} mood="open" />
      <path d="M90 100 L130 60" stroke={BROWN} strokeWidth="3" />
      <circle cx="134" cy="56" r="8" fill="none" stroke="#fff" strokeWidth="2" />
      <text x="130" y="110" fontSize="12" fontWeight="800" fill="#FFE9A8">
        너무 멀어요
      </text>
    </Frame>
  ),
  "egg-rock": () => (
    <Frame bg="#EDF7E6">
      <path d="M130 130 q-6 -70 40 -80 q50 -4 56 50 q2 30 -10 30Z" fill="#9AA3B2" stroke={INK} strokeWidth="2.5" />
      <circle cx="170" cy="90" r="3" fill={INK} /><circle cx="196" cy="88" r="3" fill={INK} />
      <path d="M100 100 q-2 -14 10 -18 q12 4 10 18 q-2 12 -10 12 q-8 0 -10 -12Z" fill="#FFF8E8" stroke={INK} strokeWidth="2" />
      <path d="M104 92 l6 6 l4 -6" stroke={INK} strokeWidth="1.5" fill="none" />
      <path d="M60 96 h24 l-6 -6 M84 96 l-6 6" stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <text x="20" y="40" fontSize="12" fontWeight="800" fill={INK}>
        이길 수 없어요…
      </text>
    </Frame>
  ),
  "picture-cake": () => (
    <Frame bg="#FFF6E6">
      <rect x="70" y="20" width="100" height="74" fill="#fff" stroke={BROWN} strokeWidth="6" />
      <g transform="translate(120 74) scale(0.9)">
        <ellipse rx="26" ry="8" fill="#fff" stroke={INK} strokeWidth="2" />
        <rect x="-18" y="-16" width="14" height="11" rx="3" fill={PINK} stroke={INK} strokeWidth="1.5" />
        <rect x="-2" y="-16" width="14" height="11" rx="3" fill="#9FD6A9" stroke={INK} strokeWidth="1.5" />
        <rect x="-10" y="-26" width="14" height="11" rx="3" fill="#FFF8E8" stroke={INK} strokeWidth="1.5" />
      </g>
      <Kid x={120} y={120} s={0.6} hair={BROWN} mood="frown" />
      <text x="176" y="60" fontSize="12" fontWeight="800" fill={INK}>
        먹고 싶다…
      </text>
    </Frame>
  ),
  "bird-foot": () => (
    <Frame bg="#EAF2FC">
      <path d="M100 30 v60 M100 90 l-20 30 M100 90 l0 34 M100 90 l20 30" stroke={ORANGE} strokeWidth="5" strokeLinecap="round" fill="none" />
      <circle cx="104" cy="100" r="3" fill={RED} />
      <path d="M150 90 h24 l-6 -6 M174 90 l-6 6" stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <text x="130" y="50" fontSize="12" fontWeight="800" fill={RED}>
        요만큼!
      </text>
      <text x="20" y="140" fontSize="12" fontWeight="800" fill={INK}>
        아주아주 조금
      </text>
    </Frame>
  ),
  "flea": () => (
    <Frame bg="#FFF6E6">
      <path d="M0 126 H240" stroke="#C9B48E" strokeWidth="4" />
      <g transform="translate(60 116) scale(1.4)">
        <ellipse rx="10" ry="8" fill="#8A6040" stroke={INK} strokeWidth="2" />
        <circle cx="9" cy="-4" r="4" fill="#8A6040" stroke={INK} strokeWidth="1.5" />
        <path d="M-6 6 l-6 8 M0 7 l-2 9 M6 6 l8 8" stroke={INK} strokeWidth="1.8" />
        <circle cx="10" cy="-5" r="1.2" fill="#fff" />
      </g>
      <path d="M70 100 q20 -40 40 0" stroke={INK} strokeWidth="2" fill="none" strokeDasharray="4 4" />
      <Kid x={180} y={96} s={0.9} hair={BROWN} mood="laugh" />
      <text x="20" y="40" fontSize="12" fontWeight="800" fill={INK}>
        폴짝! 그래도 요기…
      </text>
    </Frame>
  ),
  "dog-roof": () => (
    <Frame bg="#EAF2FC">
      <path d="M100 70 l50 -36 l50 36 v60 h-100Z" fill="#E8D3B0" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M92 74 l58 -44 l58 44" stroke={RED} strokeWidth="6" fill="none" strokeLinejoin="round" />
      <g transform="translate(150 22) scale(0.8)">
        <ellipse rx="18" ry="13" fill="#fff" stroke={INK} strokeWidth="2.5" />
        <circle cx="14" cy="-12" r="9" fill="#fff" stroke={INK} strokeWidth="2.5" />
        <path d="M22 -12 l8 2 l-8 3" fill={ORANGE} stroke={INK} strokeWidth="1.5" />
        <circle cx="16" cy="-14" r="1.8" fill={INK} />
        <path d="M-4 13 v10 M6 13 v10" stroke={ORANGE} strokeWidth="3" />
      </g>
      <g transform="translate(60 112)"><ellipse rx="22" ry="12" fill="#C98A4B" stroke={INK} strokeWidth="2" /><circle cx="18" cy="-16" r="11" fill="#C98A4B" stroke={INK} strokeWidth="2" /><circle cx="22" cy="-20" r="1.8" fill={INK} /><path d="M12 -26 l-2 -8 l6 4" fill="#8A6040" stroke={INK} strokeWidth="1.5" /></g>
      <text x="14" y="40" fontSize="12" fontWeight="800" fill={INK}>
        멍…
      </text>
    </Frame>
  ),
  "bean-liver": () => (
    <Frame bg="#26305A">
      <Kid x={80} y={90} s={1.05} hair={BROWN} mood="open" />
      <path d="M150 50 v80" stroke="#5B5B66" strokeWidth="6" />
      <rect x="150" y="50" width="60" height="80" fill="#3B4A7A" stroke={INK} strokeWidth="2.5" />
      <ellipse cx="80" cy="130" rx="8" ry="6" fill="#B5543C" stroke={INK} strokeWidth="1.5" />
      <text x="150" y="40" fontSize="16" fontWeight="800" fill="#FFE9A8">
        쾅!
      </text>
    </Frame>
  ),
  "turtle-lid": () => (
    <Frame bg="#FFF6E6">
      <g transform="translate(70 100)"><ellipse rx="30" ry="18" fill="#6F8F5A" stroke={INK} strokeWidth="2.5" /><circle cx="32" cy="-4" r="8" fill="#9FC38A" stroke={INK} strokeWidth="2" /><path d="M-20 14 l-6 8 M20 14 l6 8" stroke={INK} strokeWidth="3" /></g>
      <ellipse cx="170" cy="110" rx="34" ry="12" fill="#3B3B44" stroke={INK} strokeWidth="2.5" />
      <rect x="164" y="92" width="12" height="8" rx="3" fill="#3B3B44" stroke={INK} strokeWidth="2" />
      <text x="150" y="70" fontSize="22" fontWeight="800" fill={RED}>?!</text>
      <text x="20" y="40" fontSize="12" fontWeight="800" fill={INK}>
        비슷해서 또 깜짝!
      </text>
    </Frame>
  ),
  "bean-eyes": () => (
    <Frame bg="#EDF7E6">
      <Kid x={120} y={86} s={1.3} hair={BROWN} mood="smile" />
      <ellipse cx="108" cy="80" rx="9" ry="5" fill="#9FD06A" stroke={INK} strokeWidth="1.5" />
      <ellipse cx="132" cy="80" rx="9" ry="5" fill="#9FD06A" stroke={INK} strokeWidth="1.5" />
      <Heart x={60} y={50} s={1} /><Heart x={180} y={50} s={1} />
      <text x="60" y="140" fontSize="12" fontWeight="800" fill={INK}>
        아무것도 안 보여요~
      </text>
    </Frame>
  ),
  "runny-nose": () => (
    <Frame bg="#EAF2FC">
      <Kid x={90} y={70} s={1.1} hair={BROWN} mood="frown" />
      <path d="M88 82 q-4 30 2 60" stroke="#BFE7FF" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M150 60 h24 M150 70 h18" stroke={INK} strokeWidth="2" />
      <text x="130" y="110" fontSize="12" fontWeight="800" fill={INK}>
        나도 급해요!
      </text>
    </Frame>
  ),
  "mountain-meal": () => (
    <Frame bg="#E4F4FA">
      <path d="M110 120 L160 40 L210 120Z" fill="#6FA0D0" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M150 56 l10 -16 l10 16 l-6 -2 l-4 6 l-4 -6Z" fill="#fff" />
      <path d="M20 120 h80 a40 26 0 0 1 -80 0Z" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <path d="M30 120 q30 -22 60 0Z" fill="#fff" stroke={INK} strokeWidth="2" />
      <text x="16" y="40" fontSize="12" fontWeight="800" fill={INK}>
        밥부터 먹고 구경!
      </text>
    </Frame>
  ),
  "frog-tadpole": () => (
    <Frame bg="#E4F4FA">
      <path d="M0 110 q30 -6 60 0 t60 0 t60 0 t60 0 V132 a18 18 0 0 1 -18 18 H18 a18 18 0 0 1 -18 -18Z" fill="#5BB5F0" />
      <ellipse cx="80" cy="104" rx="44" ry="10" fill="#6FC28A" stroke={INK} strokeWidth="2" />
      <g transform="translate(80 84)"><ellipse rx="22" ry="16" fill="#9FD06A" stroke={INK} strokeWidth="2.5" /><circle cx="-10" cy="-14" r="6" fill="#fff" stroke={INK} strokeWidth="2" /><circle cx="10" cy="-14" r="6" fill="#fff" stroke={INK} strokeWidth="2" /><circle cx="-10" cy="-14" r="2" fill={INK} /><circle cx="10" cy="-14" r="2" fill={INK} /><path d="M-8 4 q8 -4 16 0" stroke={INK} strokeWidth="2" fill="none" /></g>
      <g transform="translate(180 130)"><circle r="6" fill="#3B3B44" /><path d="M6 0 q10 -6 16 2" stroke="#3B3B44" strokeWidth="3" fill="none" /></g>
      <text x="120" y="40" fontSize="12" fontWeight="800" fill={INK}>
        흥, 너는 그것도 못 해?
      </text>
    </Frame>
  ),
  "rice-bow": () => (
    <Frame bg="#FFF6E0">
      <path d="M0 126 H240" stroke="#C99A20" strokeWidth="8" />
      {[50, 100, 150, 200].map((x) => (<g key={x}><path d={`M${x} 126 v-50 q0 -20 18 -26`} stroke="#C99A20" strokeWidth="3" fill="none" />{[0, 1, 2, 3].map((k) => (<ellipse key={k} cx={x + 6 + k * 4} cy={56 - k * 1 + k * 6} rx="4" ry="6" fill="#F4D35E" stroke={INK} strokeWidth="1" />))}</g>))}
      <text x="20" y="30" fontSize="12" fontWeight="800" fill={INK}>
        익을수록 고개 숙여요
      </text>
    </Frame>
  ),
  "flea-face": () => (
    <Frame bg="#FFF0F3">
      <g transform="translate(80 90) scale(2.4)">
        <ellipse rx="10" ry="8" fill="#8A6040" stroke={INK} strokeWidth="2" />
        <circle cx="9" cy="-4" r="4" fill="#8A6040" stroke={INK} strokeWidth="1.5" />
        <path d="M-6 6 l-6 8 M0 7 l-2 9 M6 6 l8 8" stroke={INK} strokeWidth="1.8" />
        <circle cx="10" cy="-5" r="1.2" fill="#fff" />
      </g>
      <path d="M100 70 q6 4 12 0" stroke={RED} strokeWidth="2" fill="none" />
      <circle cx="98" cy="80" r="4" fill={PINK} opacity="0.7" />
      <text x="130" y="60" fontSize="12" fontWeight="800" fill={INK}>
        부끄러운 줄 알아요
      </text>
    </Frame>
  ),
  "lamp": () => (
    <Frame bg="#3B3B44">
      <path d="M80 120 h80 l-10 -10 h-60Z" fill="#8A6040" stroke={INK} strokeWidth="2" />
      <rect x="112" y="60" width="16" height="50" fill="#C9A36A" stroke={INK} strokeWidth="2" />
      <path d="M104 60 h32 l-4 -8 h-24Z" fill="#C9A36A" stroke={INK} strokeWidth="2" />
      <path d="M120 50 q-8 -12 0 -24 q8 12 0 24Z" fill={YELLOW} stroke={ORANGE} strokeWidth="2" />
      <path d="M60 50 L120 40 L180 50 L200 120 H40Z" fill={YELLOW} opacity="0.15" />
      <rect x="100" y="112" width="40" height="8" fill="#000" opacity="0.6" />
      <g transform="translate(120 116)"><circle cx="-6" r="3" fill="none" stroke="#fff" strokeWidth="1.5" /><circle cx="6" r="3" fill="none" stroke="#fff" strokeWidth="1.5" /></g>
      <text x="20" y="140" fontSize="12" fontWeight="800" fill="#FFE9A8">
        바로 밑은 깜깜!
      </text>
    </Frame>
  ),
  "snake-wall": () => (
    <Frame bg="#EDF7E6">
      <rect x="80" y="70" width="80" height="60" fill="#C9B48E" stroke={INK} strokeWidth="2.5" />
      {[90, 110, 130, 150].map((x) => (<path key={x} d={`M${x - 10} 90 h20 M${x} 110 h20`} stroke={INK} strokeWidth="1.5" />))}
      <path d="M30 130 q10 -60 60 -62 q40 -2 70 10 q30 14 40 52" stroke="#6F8F5A" strokeWidth="12" fill="none" strokeLinecap="round" />
      <circle cx="198" cy="126" r="2" fill={INK} />
      <text x="20" y="40" fontSize="12" fontWeight="800" fill={INK}>
        스르륵~ 슬쩍
      </text>
    </Frame>
  ),
  "pretty-cake": () => (
    <Frame bg="#FFF0F3">
      <g transform="translate(70 100) scale(1.3)">
        <ellipse rx="26" ry="8" fill="#fff" stroke={INK} strokeWidth="2" />
        <rect x="-18" y="-16" width="14" height="11" rx="3" fill={PINK} stroke={INK} strokeWidth="1.5" />
        <rect x="-2" y="-16" width="14" height="11" rx="3" fill="#9FD6A9" stroke={INK} strokeWidth="1.5" />
        <rect x="-10" y="-26" width="14" height="11" rx="3" fill="#FFF8E8" stroke={INK} strokeWidth="1.5" />
      </g>
      <g transform="translate(180 104)"><ellipse rx="34" ry="10" fill="#fff" stroke={INK} strokeWidth="2" /><path d="M-24 -4 q10 -12 20 -2 q10 -14 22 0 q6 -6 6 4Z" fill="#E8D3B0" stroke={INK} strokeWidth="1.5" /></g>
      <Star x={40} y={50} /><Star x={100} y={44} s={1.2} />
      <text x="96" y="40" fontSize="12" fontWeight="800" fill={INK}>
        어느 쪽이 맛있어 보여?
      </text>
    </Frame>
  ),
  "pig-pearl": () => (
    <Frame bg="#FFF0F3">
      <g transform="translate(110 90)">
        <ellipse rx="52" ry="36" fill={PINK} stroke={INK} strokeWidth="2.5" />
        <ellipse cx="-44" cy="4" rx="12" ry="10" fill="#F6B6CC" stroke={INK} strokeWidth="2.5" />
        <circle cx="-48" cy="4" r="2" fill={INK} /><circle cx="-40" cy="4" r="2" fill={INK} />
        <circle cx="-26" cy="-12" r="3" fill={INK} />
        {[-30, -22, -14, -6, 2].map((x, i) => (<circle key={x} cx={x} cy={16 + Math.abs(i - 2) * -2} r="4" fill="#fff" stroke={INK} strokeWidth="1.2" />))}
        <path d="M-30 32 v12 M30 32 v12" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      </g>
      <text x="136" y="40" fontSize="12" fontWeight="800" fill={INK}>
        이게 뭐야? 꿀꿀
      </text>
    </Frame>
  ),
};

export function SokdamArt({ name }: { name: string }) {
  const draw = ARTS[name];
  if (!draw) return <Frame bg="#EEF1FA">{null}</Frame>;
  return <>{draw()}</>;
}
