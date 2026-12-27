import { findTopic } from "@/content/english/talks";
import { dayNumber } from "@/lib/english/plan";
import { isoDay, loadTalks } from "@/lib/english/store";
import { hasPrivate, maskTalk, TALK_AI_CALLS, TALK_SECONDS, worryInTalk, type TalkStartReply, type TalkStatusReply, type TalkTurnReply } from "@/lib/english/talk";
import { talkReact } from "@/lib/english/talk-ai";
import { getChild, getParent, isUuid, type ParentGate } from "@/lib/tutor/server";

/**
 * AI 영어 친구. action: status 남은 시간, start 대화 시작, turn 아이의 대답 하나, end 대화 닫기.
 * 시간은 DB가 잰다(english_talk). 아이의 말은 답을 만드는 데만 쓰고 저장하지 않는다 (걱정되는 이야기만 가려서 부모에게 표시).
 */
type Gate = Extract<ParentGate, { ok: true }>;
type Step = { talk: string | null; left_seconds: number; turns_today: number };

const reply = (body: TalkStatusReply | TalkStartReply | TalkTurnReply) => Response.json(body, { headers: { "Cache-Control": "no-store" } });
const bad = (status: number) => new Response(null, { status });

async function clock(gate: Gate, child: string, topic: string, talk: string | null, answer: boolean): Promise<Step | "missing" | null> {
  const { data, error } = await gate.supabase.rpc("english_talk", { p_child: child, p_email: gate.email, p_topic: topic, p_talk: talk, p_answer: answer });
  if (error) {
    if (["PGRST202", "PGRST205", "42883", "42P01"].includes(error.code)) return "missing";
    console.error("english_talk", error.code, error.message);
    return null;
  }
  return ((data ?? []) as Step[])[0] ?? null;
}

/** 배운 단어 (AI가 쉬운 말을 고르게). 읽지 못하면 빈 목록 */
async function knownWords(gate: Gate, child: string): Promise<string[]> {
  const { data } = await gate.supabase.from("learn_progress").select("item").eq("parent_email", gate.email).eq("child_id", child).or("item.like.eng/word/%,item.like.eng/read/%").limit(250);
  return [...new Set(((data ?? []) as { item: string }[]).map((r) => r.item.split("/")[2]).filter((w) => /^[a-z]{2,15}$/.test(w)))].sort();
}

export async function POST(request: Request) {
  // JSON만 받는다 (다른 사이트의 폼이 로그인 쿠키로 보내지 못하게).
  if (!request.headers.get("content-type")?.startsWith("application/json")) return bad(415);
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return bad(400);
  }
  if (!body || typeof body !== "object") return bad(400);

  const gate = await getParent();
  if (!gate.ok) return reply({ state: gate.reason === "signed_out" ? "signed_out" : "not_ready" });
  const child = typeof body.child === "string" ? await getChild(gate, body.child) : null;
  if (!child) return reply({ state: "no_child" });

  if (body.action === "status") {
    const today = dayNumber();
    const talks = await loadTalks(gate, child.id, today);
    if (talks === "missing") return reply({ state: "not_ready" });
    if (!talks) return bad(503);
    return reply({ state: "ready", left: Math.max(0, TALK_SECONDS - talks.filter((t) => t.day === isoDay(today)).reduce((n, t) => n + t.seconds, 0)) });
  }

  const topic = typeof body.topic === "string" ? findTopic(body.topic) : undefined;
  if (!topic) return bad(400);

  if (body.action === "start") {
    const s = await clock(gate, child.id, topic.id, null, false);
    if (s === "missing") return reply({ state: "not_ready" });
    return s ? reply({ state: "ready", talk: s.talk, left: s.talk ? s.left_seconds : 0 }) : bad(503);
  }

  const talk = typeof body.talk === "string" && isUuid(body.talk) ? body.talk : null;
  if (!talk) return bad(400);
  if (body.action === "end") {
    await clock(gate, child.id, topic.id, talk, false);
    return new Response(null, { status: 204 });
  }
  if (body.action !== "turn") return bad(400);

  const step = typeof body.step === "number" ? topic.steps[body.step] : undefined;
  const text = typeof body.text === "string" ? body.text.trim().slice(0, 200) : "";
  if (!step || !text) return bad(400);

  const s = await clock(gate, child.id, topic.id, talk, true);
  if (s === "missing") return reply({ state: "not_ready" });
  if (!s) return bad(503);
  // talk이 null이면 오래된 대화다. 남은 시간이 있어도 이어 하지 않고 인사로 끝낸다.
  const over = !s.talk || s.left_seconds <= 0;
  const done = (react: string, worry = false) => reply({ state: "ready", react, left: over ? 0 : s.left_seconds, over: over || worry, worry });

  // 보기에서 고른 대답은 우리가 쓴 문장이라 가리지 않는다.
  const chosen = step.options.some((o) => o.full === text);
  const masked = chosen ? text : maskTalk(text, [child.nickname]);
  const worry = async () => {
    await gate.supabase.from("tutor_flags").insert({ child_id: child.id, kind: "worry", excerpt: `[영어 친구] ${masked}`.slice(0, 200) });
    return done("", true);
  };
  // 가리면 걱정 낱말까지 가려질 수 있어 원래 말로 본다.
  if (!chosen && worryInTalk(text)) return worry();
  // 시간이 다 됐거나, 하루 횟수를 넘었거나, 개인정보가 섞였으면 AI를 부르지 않고 미리 써 둔 말로 답한다.
  if (over || s.turns_today > TALK_AI_CALLS || (!chosen && hasPrivate(masked))) return done(step.react);

  const r = await talkReact(gate, { childId: child.id, topic: topic.id, step, childText: masked, known: await knownWords(gate, child.id) });
  if (r?.worry) return worry();
  return done(r ? r.line : step.react);
}
