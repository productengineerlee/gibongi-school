export type Mood = "idle" | "talk" | "happy" | "oops";

const LINE = "#C8C8D4";
const GOLD = "#E2B53A";
const GOLD_DARK = "#C9971F";
const GEM = "#3FA77A";
const GEM_OFF = "#D9D9E0";

/**
 * 자룡이: 금빛 고리를 두른 하얀 아기 수호룡 (어린이 한자 튜터).
 * gems: 고리에 박힌 보석 중 빛나는 개수 (0~4). 오늘 배운 한자 수만큼 켜진다.
 */
export function Jaryong({ mood = "idle", gems = 0, size = 160 }: { mood?: Mood; gems?: number; size?: number }) {
  const gemPos = [
    [125, 97],
    [47, 175],
    [203, 175],
    [125, 253],
  ];
  const happy = mood === "happy";
  const oops = mood === "oops";

  return (
    <svg
      viewBox="35 72 182 222"
      width={size}
      height={(size * 222) / 182}
      role="img"
      aria-label="자룡이"
      className="jr-float select-none"
    >
      <g className={happy ? "jr-glow" : undefined} style={{ transformOrigin: "125px 175px" }}>
        <circle cx="125" cy="175" r="78" fill="none" stroke={GOLD} strokeWidth="7" />
        {gemPos.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="7" fill={i < gems ? GEM : GEM_OFF} stroke={GOLD_DARK} strokeWidth="2" />
        ))}
      </g>

      <path d="M160 255 C 195 250, 200 220, 185 205 C 195 225, 180 240, 158 238Z" fill="#fff" stroke={LINE} strokeWidth="1.5" className={happy ? "jr-wag" : undefined} />
      <ellipse cx="125" cy="235" rx="40" ry="36" fill="#fff" stroke={LINE} strokeWidth="1.5" />
      <ellipse cx="125" cy="243" rx="24" ry="24" fill="#F4EBCF" />
      <path d="M113 232 h24 M110 243 h30 M113 254 h24" stroke="#E2C77A" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="102" cy="270" rx="13" ry="8" fill="#fff" stroke={LINE} strokeWidth="1.5" />
      <ellipse cx="148" cy="270" rx="13" ry="8" fill="#fff" stroke={LINE} strokeWidth="1.5" />

      <path d="M98 140 C 88 110, 92 95, 80 82 C 100 90, 108 110, 108 132Z" fill={GOLD} stroke={GOLD_DARK} strokeWidth="1.5" />
      <path d="M152 140 C 162 110, 158 95, 170 82 C 150 90, 142 110, 142 132Z" fill={GOLD} stroke={GOLD_DARK} strokeWidth="1.5" />
      <circle cx="125" cy="172" r="46" fill="#fff" stroke={LINE} strokeWidth="1.5" />
      <path d="M125 128 L 119 142 L 125 139 L 131 142Z" fill={GOLD} />

      {happy ? (
        <>
          <path d="M98 174 Q 108 160 118 174" fill="none" stroke="#2F8F64" strokeWidth="4" strokeLinecap="round" />
          <path d="M132 174 Q 142 160 152 174" fill="none" stroke="#2F8F64" strokeWidth="4" strokeLinecap="round" />
        </>
      ) : (
        <g className={mood === "idle" ? "jr-blink" : undefined} style={{ transformOrigin: "125px 172px" }}>
          <ellipse cx="108" cy="172" rx={oops ? 7 : 9} ry={oops ? 9 : 12} fill="#2F8F64" />
          <ellipse cx="142" cy="172" rx={oops ? 7 : 9} ry={oops ? 9 : 12} fill="#2F8F64" />
          <circle cx="111" cy="167" r="3.5" fill="#fff" />
          <circle cx="145" cy="167" r="3.5" fill="#fff" />
        </g>
      )}
      {oops && (
        <>
          <path d="M98 154 L 116 158" stroke="#6B5B4B" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M152 154 L 134 158" stroke="#6B5B4B" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M166 140 C 160 152, 172 156, 172 148 C 172 144, 168 142, 166 140Z" fill="#8CC8F0" />
        </>
      )}

      <ellipse cx="96" cy="190" rx="7" ry="4" fill="#F7B8C4" />
      <ellipse cx="154" cy="190" rx="7" ry="4" fill="#F7B8C4" />

      {mood === "talk" && <ellipse cx="125" cy="197" rx="7" ry="6" fill="#B5524F" className="jr-talk" style={{ transformOrigin: "125px 197px" }} />}
      {mood === "idle" && <path d="M117 194 Q 125 201 133 194" fill="none" stroke="#6B5B4B" strokeWidth="2" strokeLinecap="round" />}
      {happy && <path d="M113 192 Q 125 192 137 192 Q 133 206 125 206 Q 117 206 113 192Z" fill="#B5524F" />}
      {oops && <path d="M116 199 Q 120 195 125 199 Q 130 203 134 199" fill="none" stroke="#6B5B4B" strokeWidth="2" strokeLinecap="round" />}
    </svg>
  );
}
