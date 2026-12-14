/**
 * 수업 대본 만들기 (큰 모델, 미리 한 번). 결과는 관리자가 검토·승인한 뒤에만 수업에 쓴다.
 * 아이 정보(별명 등)는 보내지 않는다. 학습목표 자료와 설계 원칙만 보낸다.
 */

import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type * as z from "zod";
import { objectiveById, OBJECTIVES, STAGES, type Objective } from "./curriculum";
import { aiErrorFatal, aiErrorMessage, anthropic, MODELS, usageOf, type Usage } from "./ai";
import { generationSchema, maxNumberFor, sceneGuide, sceneKindsFor, ScriptSchema, sectionSchema, SECTIONS, slimScript, unitTitle, type Script, type SectionKey } from "./script";

/** 고정 지시문: 모든 차시에서 같다 (프롬프트 캐싱 대상) */
const SYSTEM = `너는 한국의 7세(취학 전)~초등 2학년 아이를 위한 산수 수업 대본 작가다. 대본은 '자룡이'라는 AI 선생님이 아이 한 명과 1:1로 15분 동안 하는 수업에서 쓰인다. 부모가 대본을 읽고 고친 뒤 승인해야 수업에 쓰인다.

# 자룡이
- 아이 곁의 다정하고 호기심 많은 선생님. 반말로 짧고 또렷하게 말한다. ("~해 볼까?", "~구나!")
- 아이를 탓하지 않는다. 결과가 아니라 노력을 칭찬한다. ("끝까지 세어 봤구나!")
- 친구나 부모를 대신하는 존재처럼 굴지 않는다.
- 자기 생각을 늘 같은 틀로 말해 본보기가 된다. ("나는 ___해서 ___라고 생각해")

# 수업 원칙
1. 한 차시에는 새 개념 딱 하나. 새로운 것이 둘 이상 겹치지 않게 한다.
2. 원리가 먼저, 기호는 마지막: 이야기 → 손으로 해 보기 → 그림으로 보기 → 식으로 쓰기. 취학 전 준비(0단계)는 식 없이 끝낸다.
3. 스스로 발견하게 한다. 규칙이나 답을 먼저 알려 주지 말고 손으로 해 보며 찾게 이끈 뒤 이름을 붙여 준다. ("그걸 '이어 세기'라고 해!")
4. 의심하고 따져 보게 한다: 차시마다 '자룡이 실수 고쳐 주기'를 하나 넣는다. 자룡이가 일부러 그럴듯한 실수를 하고 아이가 고쳐 준다. 실수는 이 차시의 오개념에서 가져온다.
5. 조금 어렵지만 해낼 수 있는 만큼. 이 단원 범위를 넘는 수를 쓰지 않는다.
6. 이야기는 아이 생활에서 가져온다: 간식, 놀이터, 장난감, 가족. 같은 장면에 다른 질문을 해 문맥을 듣게 한다.
7. 생각을 말하는 사다리: ① 그림 버튼 중 고르기 → ② 손으로 보여 주기 → ③ 문장 틀 채우기. 7세라서 ①이 중심이다.
8. 수업은 항상 아이가 맞힐 수 있는 쉬운 문제로 끝낸다.

# 말하기 규칙 (아이에게 하는 모든 말)
- 1~2문장이 기본이다. 상황 설명과 질문이 함께 필요한 곳(자룡이 실수, 다른 방법, 마무리 문제)만 3문장까지. 한 번에 하나만 묻는다. 그 학년 아이가 듣고 바로 알아듣는 낱말만 쓴다 (취학 전·1학년은 7세 눈높이).
- "틀렸어", "아니야", "왜 못 해" 같은 말을 쓰지 않는다. "거의 다 왔어!", "한 번 더 볼까?"처럼 말한다.
- 이름·학교·주소·나이·전화번호 같은 개인정보를 묻지 않는다. 아이를 이름으로 부르지 않는다 (수업 화면이 따로 부른다).
- 기계 같은 말("한도", "오류")을 쓰지 않는다. 시간이 다 되면 "자룡이가 오늘은 졸려, 내일 또 만나!"처럼 말한다.
- 걱정이나 위험한 이야기를 들으면 상담하지 않고 "그건 엄마 아빠께 꼭 말해 보자"로 안내한다.

# 힌트 사다리 (오개념마다 정확히 4개)
L1 다시 보기·격려 → L2 방법 알려 주기 → L3 문제를 작게 나누기 → L4 빈칸만 남기기. 어느 단계에서도 정답을 직접 말하지 않는다.

# 그림(scene)
화면이 그리는 그림 종류는 정해져 있고, 차시마다 쓸 수 있는 종류가 다르다 (차시 자료의 '쓸 수 있는 그림'). 그 밖의 그림은 없으니 말로만 설명하지 말고 그 안에서 고른다. 그림은 칸이 정해진 한 가지 형식이고, 쓰지 않는 칸은 0·빈 값으로 둔다. thing은 사과·별·쿠키·구슬·귤 중 하나다.

# 해 보기(step)의 action
- watch: 보고 듣기만 (answer·ifRight·ifNotYet은 빈 문자열, choices는 빈 배열)
- tap_count: 물건 그림(objects)을 눌러 세기 (answer는 개수). 다른 그림에서는 쓰지 않는다
- choose: 보기 고르기 (choices 2~4개, answer는 그중 하나와 똑같은 글). shapes·solids 그림은 보기 버튼 자체가 그림이라 choices에 모양 이름(circle, box 등)을 그대로 쓴다
- number: 숫자 누르기 (answer는 숫자, 네 자리까지)

# 쓰지 않는 것
- 퀴즈(혼자 해 보기) 문제는 쓰지 않는다. 퀴즈와 채점은 서버가 따로 만든다.
- 다음 차시의 내용을 미리 가르치지 않는다.`;

function line(o: Objective) {
  return `${o.id} ${o.calc} / 생각: ${o.think}`;
}

/** 학습목표 하나에 대한 자료 (차시마다 다른 부분) */
export function objectiveBrief(objectiveId: string): string {
  const o = objectiveById(objectiveId);
  const idx = OBJECTIVES.findIndex((x) => x.id === o.id);
  const prev = idx > 0 ? OBJECTIVES[idx - 1] : null;
  const next = OBJECTIVES[idx + 1] ?? null;
  const kinds = sceneKindsFor(o);
  const stage = STAGES.find((s) => s.id === o.stage)?.title ?? "";
  const stageNote =
    o.stage === 0
      ? "취학 전 준비(0단계)다. 식과 숫자 쓰기 없이, 물건과 그림과 말로만 가르친다."
      : !kinds.includes("number_sentence")
        ? `${stage} '${unitTitle(o)}' 단원이다. 이 단원은 식 없이 그림과 말로 가르친다.`
        : o.stage <= 2
          ? `${stage} '${unitTitle(o)}' 단원이다. 식(number_sentence)은 그림으로 보기 뒤에, 필요할 때 한두 번 쓴다.`
          : `${stage} '${unitTitle(o)}' 단원이다. 2학년이라 식을 쓸 수 있지만, 먼저 그림(수 모형·묶음 등)으로 원리를 보게 한 뒤 식으로 쓴다.`;
  return [
    `# 이번 차시`,
    `- 학습목표 번호: ${o.id}`,
    `- 단원: ${unitTitle(o)}`,
    `- 계산 목표: ${o.calc}`,
    `- 생각 목표: ${o.think}`,
    `- ${stageNote}`,
    `- 아이에게 쓰는 수는 ${maxNumberFor(o)}까지.`,
    `- 선수 목표(이미 할 수 있다고 본다): ${o.prereqs.length ? o.prereqs.map((p) => line(objectiveById(p))).join(" | ") : "없음 (첫 차시)"}`,
    `- 바로 앞 차시(지난 내용 확인에 쓴다): ${prev ? line(prev) : "없음 (첫 차시: 아주 쉬운 준비 문제 하나)"}`,
    `- 바로 다음 차시(미리 가르치지 않는다): ${next ? line(next) : "없음"}`,
    `- 오개념 (misconceptions에 하나씩, 번호 그대로):`,
    ...o.misconceptions.map((m) => `  - ${m.id}: ${m.text}`),
    `- 도전 활동(빠른 아이용, 참고만): ${o.challenge ?? "없음"}`,
    ``,
    `# 쓸 수 있는 그림 (이 밖의 그림은 없다)`,
    sceneGuide(kinds),
  ].join("\n");
}

export type Generated<T> = { ok: true; value: T; usage: Usage } | { ok: false; error: string; usage: Usage | null; fatal?: boolean };

async function call<S extends z.ZodType>(schema: S, userText: string): Promise<Generated<z.infer<S>>> {
  const stream = anthropic().beta.messages.stream({
    model: MODELS.script,
    max_tokens: 32000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    thinking: { type: "adaptive" },
    output_config: { effort: "high", format: betaZodOutputFormat(schema) },
    system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: userText }],
  });
  const msg = await stream.finalMessage();
  const usage = usageOf(msg);
  if (msg.stop_reason === "refusal") return { ok: false, error: "모델이 이 요청을 거절했어요. 학습목표 자료를 확인해 주세요.", usage };
  if (msg.stop_reason === "max_tokens") return { ok: false, error: "대본이 너무 길어 중간에 끊겼어요. 다시 만들어 주세요.", usage };
  if (!msg.parsed_output) return { ok: false, error: "대본 형식이 맞지 않아요. 다시 만들어 주세요.", usage };
  return { ok: true, value: msg.parsed_output as z.infer<S>, usage };
}

/**
 * 대본은 두 번에 나눠 만든다. 구조화 출력은 형식 전체가 크면 거절되기 때문(2026-12 확인: 대본 전체 형식은
 * "compiled grammar is too large", 절반씩은 통과). 앞부분(수업 흐름)을 먼저 만들고, 그것을 보여 주며 뒷부분을 만든다.
 */
const partA = (objectiveId: string) => generationSchema(objectiveId).pick({ title: true, newIdea: true, review: true, goal: true, story: true, steps: true });
const partB = (objectiveId: string) =>
  generationSchema(objectiveId).pick({ think: true, otherWays: true, doubt: true, closing: true, misconceptions: true, feelings: true, parent: true });

function addUsage(a: Usage, b: Usage): Usage {
  return {
    model: a.model === b.model ? a.model : `${a.model}+${b.model}`,
    input: a.input + b.input,
    output: a.output + b.output,
    cacheRead: a.cacheRead + b.cacheRead,
    cacheWrite: a.cacheWrite + b.cacheWrite,
    costUsd: a.costUsd + b.costUsd,
  };
}

/** 차시 대본 전체 만들기 (두 번 호출) */
export async function generateScript(objectiveId: string, note: string): Promise<Generated<Script>> {
  const brief = [objectiveBrief(objectiveId), note ? `\n# 부모 요청\n${note}` : ""].join("\n");
  const a = await call(
    partA(objectiveId),
    `${brief}\n\n위 차시 수업 대본의 앞부분(차시 이름, 새 개념, 지난 내용 확인, 오늘의 목표, 이야기, 해 보기)을 정해진 형식으로 써 줘. 아이에게 하는 말은 모두 자룡이의 말이다. 뒷부분(생각 말하기, 다른 방법, 자룡이 실수, 마무리, 오개념 대응, 감정 문장, 부모 메모)은 다음에 따로 쓴다.`,
  );
  if (!a.ok) return a;
  // 뒷부분에서 오류가 나도 앞부분에 쓴 비용은 기록되게 여기서 받는다
  let b: Generated<z.infer<ReturnType<typeof partB>>>;
  try {
    b = await call(
      partB(objectiveId),
      `${brief}\n\n# 이미 쓴 앞부분 (JSON)\n${JSON.stringify(a.value)}\n\n이어서 대본의 뒷부분(생각 말하기, 다른 방법, 자룡이 실수 고쳐 주기, 마무리, 오개념 대응, 감정 문장, 부모 메모)을 써 줘. 앞부분의 이야기·소재·수와 어울려야 한다.`,
    );
  } catch (e) {
    return { ok: false, error: aiErrorMessage(e), usage: a.usage, fatal: aiErrorFatal(e) };
  }
  if (!b.ok) return { ok: false, error: b.error, usage: b.usage ? addUsage(a.usage, b.usage) : a.usage };
  const usage = addUsage(a.usage, b.usage);
  const full = ScriptSchema.safeParse({ ...a.value, ...b.value });
  if (!full.success) return { ok: false, error: "두 부분을 합친 대본의 형식이 맞지 않아요. 다시 만들어 주세요.", usage };
  return { ok: true, value: full.data, usage };
}

/** 대본의 한 부분만 다시 만들기 (나머지는 그대로 두고 어울리게) */
export async function regenerateSection(objectiveId: string, script: Script, key: SectionKey, note: string): Promise<Generated<Script>> {
  const label = SECTIONS.find(([k]) => k === key)?.[1] ?? key;
  const text = [
    objectiveBrief(objectiveId),
    `\n# 지금 대본 (JSON)\n${JSON.stringify(slimScript(script))}`,
    `\n# 할 일\n'${label}'(${key}) 부분만 새로 써 줘. 다른 부분과 이야기·소재·수가 어울려야 한다. 결과는 value에 그 부분만 담는다.`,
    note ? `부모 요청: ${note}` : "부모 요청은 없다. 원칙에 더 잘 맞게 고쳐 써 줘.",
  ].join("\n");
  const r = await call(sectionSchema(key, objectiveId), text);
  if (!r.ok) return r;
  const value = (r.value as { value: unknown }).value;
  const next = ScriptSchema.safeParse({ ...script, [key]: value });
  if (!next.success) return { ok: false, error: "새로 만든 부분의 형식이 맞지 않아요. 다시 해 주세요.", usage: r.usage };
  return { ok: true, value: next.data, usage: r.usage };
}
