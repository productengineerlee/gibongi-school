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
};

export function SokdamArt({ name }: { name: string }) {
  const draw = ARTS[name];
  if (!draw) return <Frame bg="#EEF1FA">{null}</Frame>;
  return <>{draw()}</>;
}
