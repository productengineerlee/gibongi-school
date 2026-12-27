import { dayNumber } from "@/lib/day";
import type { ParentGate } from "@/lib/tutor/server";
import { attendItem, dayStart, READY } from "./rules";

type Gate = Extract<ParentGate, { ok: true }>;

/**
 * 서버에서 끝나는 공부(AI 튜터, O,X 퀴즈)를 마친 아이의 오늘 출석. 이미 있으면(찍은 도장 포함) 그대로 둔다.
 * 저장하지 못해도 공부 결과에는 영향이 없다.
 */
export async function markAttendFor(gate: Gate, childId: string): Promise<void> {
  const day = dayNumber();
  try {
    const { error } = await gate.supabase
      .from("learn_progress")
      .upsert(
        { parent_email: gate.email, child_id: childId, item: attendItem(day), value: READY, changed_at: dayStart(day).toISOString() },
        { onConflict: "child_id,item", ignoreDuplicates: true },
      );
    if (error) console.error("attend", error.code, error.message);
  } catch (e) {
    console.error("attend", e);
  }
}
