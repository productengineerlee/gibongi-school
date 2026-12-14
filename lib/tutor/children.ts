/**
 * AI 튜터 아이 프로필: 선택지, 기본값, 입력 검사.
 * 화면과 서버가 함께 쓴다 (비밀 없음). DB 표는 supabase/tutor/01_stage3_children.sql의 tutor_children.
 */

export const GRADES = [
  { value: "preschool", label: "취학 전" },
  { value: "g1", label: "1학년" },
  { value: "g2", label: "2학년" },
] as const;

export const VOICE_MODES = [
  { value: "voice", label: "음성 중심", hint: "자룡이가 모든 말을 소리로 읽어 줘요. 글은 거의 보이지 않아요." },
  { value: "text", label: "짧은 글 + 음성", hint: "짧은 글을 함께 보여 주고, 소리로도 읽어 줘요." },
] as const;

export const DAILY_MINUTES = [10, 15, 20] as const;

export const MAX_STAGES = [
  { value: 1, label: "1학년 1학기까지" },
  { value: 2, label: "1학년 끝까지" },
  { value: 3, label: "2학년 1학기까지" },
  { value: 4, label: "2학년 끝까지" },
] as const;

export type Grade = (typeof GRADES)[number]["value"];
export type VoiceMode = (typeof VOICE_MODES)[number]["value"];

export type Child = {
  id: string;
  nickname: string;
  grade: Grade;
  voice_mode: VoiceMode;
  daily_minutes: number;
  max_stage: number;
};

export type ChildInput = Omit<Child, "id">;

export const CHILD_COLUMNS = "id, nickname, grade, voice_mode, daily_minutes, max_stage";

export const DEFAULT_CHILD: ChildInput = { nickname: "", grade: "preschool", voice_mode: "voice", daily_minutes: 15, max_stage: 2 };

/** 부모 한 명이 만들 수 있는 아이 프로필 수 */
export const MAX_CHILDREN = 5;

export const NICKNAME_MAX = 10;

export function gradeLabel(g: string) {
  return GRADES.find((x) => x.value === g)?.label ?? g;
}

/** 폼 값을 검사해 저장할 값으로 바꾼다. 문제가 있으면 아이 부모가 읽을 문장으로 돌려준다. */
export function parseChildForm(form: FormData): { ok: true; value: ChildInput } | { ok: false; error: string } {
  const nickname = String(form.get("nickname") ?? "").trim().replace(/\s+/g, " ");
  const grade = String(form.get("grade") ?? "");
  const voiceMode = String(form.get("voice_mode") ?? "");
  const minutes = Number(form.get("daily_minutes"));
  const maxStage = Number(form.get("max_stage"));

  if (!nickname) return { ok: false, error: "별명을 적어 주세요." };
  if (/[0-9]{3,}|@/.test(nickname)) return { ok: false, error: "별명에는 전화번호나 이메일 같은 정보를 넣지 말아 주세요." };
  if (nickname.length > NICKNAME_MAX) return { ok: false, error: `별명은 ${NICKNAME_MAX}자까지 쓸 수 있어요.` };
  if (!GRADES.some((g) => g.value === grade)) return { ok: false, error: "학년을 골라 주세요." };
  if (!VOICE_MODES.some((v) => v.value === voiceMode)) return { ok: false, error: "말·글 방식을 골라 주세요." };
  if (!(DAILY_MINUTES as readonly number[]).includes(minutes)) return { ok: false, error: "하루 수업 시간을 골라 주세요." };
  if (!MAX_STAGES.some((s) => s.value === maxStage)) return { ok: false, error: "선행 범위를 골라 주세요." };

  return { ok: true, value: { nickname, grade: grade as Grade, voice_mode: voiceMode as VoiceMode, daily_minutes: minutes, max_stage: maxStage } };
}

/** 이름 뒤 부르는 말: 받침이 있으면 "아", 없으면 "야" (로하야, 지민아) */
export function callName(name: string) {
  const code = name.trim().slice(-1).charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return name;
  return `${name}${code % 28 === 0 ? "야" : "아"}`;
}
