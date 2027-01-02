import { parseChanges, type SyncReply } from "@/lib/learn/items";
import { getParent, isUuid, listChildren } from "@/lib/tutor/server";

/**
 * 학습 기록 연동 (초등국어·초등수학·초등한자·속담·초등영어).
 * 기기에서 바뀐 것을 받아 합치고, 합친 기록과 이 계정의 아이 목록을 돌려준다.
 */
const reply = (body: SyncReply) => Response.json(body, { headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  // JSON만 받는다 (다른 사이트의 폼이 로그인 쿠키로 보내지 못하게).
  if (!request.headers.get("content-type")?.startsWith("application/json")) return new Response(null, { status: 415 });
  let body: { child?: unknown; changes?: unknown };
  try {
    body = await request.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!body || typeof body !== "object") return new Response(null, { status: 400 });

  const gate = await getParent();
  if (!gate.ok) return reply({ state: gate.reason === "signed_out" ? "signed_out" : "not_ready" });

  const [{ children, tableMissing }, probe] = await Promise.all([
    listChildren(gate),
    gate.supabase.from("learn_progress").select("item").limit(1),
  ]);
  if (tableMissing || probe.error) {
    // 표가 없을 때만 "준비 전". 잠깐의 오류면 기기가 나중에 다시 보낸다.
    const missing = ["PGRST205", "42P01"].includes(probe.error?.code ?? "");
    return missing ? reply({ state: "not_ready" }) : new Response(null, { status: 503 });
  }

  const list = children.map((c) => ({ id: c.id, nickname: c.nickname }));
  const child = typeof body.child === "string" && isUuid(body.child) ? list.find((c) => c.id === body.child) : undefined;
  if (!child) return reply({ state: "ready", children: list, items: null });

  const { data, error } = await gate.supabase.rpc("learn_sync", {
    p_child: child.id,
    p_email: gate.email,
    p_changes: parseChanges(body.changes),
  });
  if (error || !data) {
    console.error("learn_sync", error?.code, error?.message);
    return new Response(null, { status: 503 });
  }
  return reply({ state: "ready", children: list, items: data });
}
