import { dayNumber } from "@/lib/english/plan";
import { parseDays, weekStart, type RewardReply } from "@/lib/english/rewards";
import { loadDays } from "@/lib/english/store";
import { loadBalance } from "@/lib/ox/store";
import { getChild, getParent } from "@/lib/tutor/server";

/** 어린이 영어 출석과 점수: 기기의 하루 기록을 합치고, 이번 주 기록과 합친 점수(O,X 퀴즈 포함)를 돌려준다. */
const reply = (body: RewardReply) => Response.json(body, { headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  // JSON만 받는다 (다른 사이트의 폼이 로그인 쿠키로 보내지 못하게).
  if (!request.headers.get("content-type")?.startsWith("application/json")) return new Response(null, { status: 415 });
  let body: { child?: unknown; device?: unknown; days?: unknown };
  try {
    body = await request.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!body || typeof body !== "object") return new Response(null, { status: 400 });

  const gate = await getParent();
  if (!gate.ok) return reply({ state: gate.reason === "signed_out" ? "signed_out" : "not_ready" });
  const child = typeof body.child === "string" ? await getChild(gate, body.child) : null;
  if (!child) return reply({ state: "no_child" });

  const days = parseDays(body.days);
  if (days.length && typeof body.device === "string" && /^[a-z0-9]{4,20}$/.test(body.device)) {
    const { error } = await gate.supabase.rpc("english_log", { p_child: child.id, p_email: gate.email, p_device: body.device, p_days: days });
    if (error) {
      if (["PGRST202", "PGRST205", "42883", "42P01"].includes(error.code)) return reply({ state: "not_ready" });
      console.error("english_log", error.code, error.message);
      return new Response(null, { status: 503 });
    }
  }
  const [week, { balance }] = await Promise.all([loadDays(gate, child.id, weekStart(dayNumber())), loadBalance(gate, child.id)]);
  if (week === "missing") return reply({ state: "not_ready" });
  if (!week) return new Response(null, { status: 503 });
  return reply({ state: "ready", days: week, balance });
}
