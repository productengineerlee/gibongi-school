"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { MAX_CHILDREN, parseChildForm } from "@/lib/tutor/children";
import { getParent, isUuid, listChildren } from "@/lib/tutor/server";

export type FormState = { error: string | null; saved?: boolean };

/** 저장 실패 안내. 2학년 선행 범위는 SQL 11을 실행해야 DB가 받아 준다 (check 제약 위반 23514) */
function saveError(error: { code?: string } | null, maxStage: number): string {
  if (error?.code === "23514" && maxStage > 2) return "2학년 선행 범위는 아직 저장할 수 없어요. supabase/tutor/11_stage9-2_grade2.sql을 실행해 주세요.";
  return "저장하지 못했어요. 잠시 뒤에 다시 해 주세요.";
}

/** 아이 프로필 만들기. 성공하면 그 아이의 자룡이 홈으로 간다. */
export async function createChild(_prev: FormState, form: FormData): Promise<FormState> {
  const gate = await getParent();
  if (!gate.ok) return { error: "로그인이 필요해요." };

  const parsed = parseChildForm(form);
  if (!parsed.ok) return { error: parsed.error };

  const { children, tableMissing } = await listChildren(gate);
  if (tableMissing) return { error: "아이 프로필 표가 아직 없어요. supabase/tutor/ 폴더의 SQL을 번호 순서대로 실행해 주세요." };
  if (children.length >= MAX_CHILDREN) return { error: `아이 프로필은 ${MAX_CHILDREN}개까지 만들 수 있어요.` };

  const { data, error } = await gate.supabase
    .from("tutor_children")
    .insert({ ...parsed.value, parent_email: gate.email })
    .select("id")
    .single();
  if (error || !data) return { error: saveError(error, parsed.value.max_stage) };

  revalidatePath("/tutor");
  redirect(`/tutor/${data.id}`);
}

/** 아이 설정 고치기 (부모 화면) */
export async function updateChild(_prev: FormState, form: FormData): Promise<FormState> {
  const gate = await getParent();
  if (!gate.ok) return { error: "로그인이 필요해요." };

  const id = String(form.get("id") ?? "");
  if (!isUuid(id)) return { error: "아이를 찾지 못했어요." };
  const parsed = parseChildForm(form);
  if (!parsed.ok) return { error: parsed.error };

  const { data, error } = await gate.supabase
    .from("tutor_children")
    .update({ ...parsed.value, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("parent_email", gate.email)
    .select("id");
  if (error) return { error: saveError(error, parsed.value.max_stage) };
  if (!data || data.length === 0) return { error: "아이를 찾지 못했어요." };

  revalidatePath("/tutor", "layout");
  return { error: null, saved: true };
}

/** 아이 프로필 지우기. 다음 단계에서 기록 표가 생기면 함께 지워지게(on delete cascade) 만든다. */
export async function deleteChild(_prev: FormState, form: FormData): Promise<FormState> {
  const gate = await getParent();
  if (!gate.ok) return { error: "로그인이 필요해요." };

  const id = String(form.get("id") ?? "");
  if (!isUuid(id)) return { error: "아이를 찾지 못했어요." };

  const { error } = await gate.supabase.from("tutor_children").delete().eq("id", id).eq("parent_email", gate.email);
  if (error) return { error: "지우지 못했어요. 잠시 뒤에 다시 해 주세요." };

  revalidatePath("/tutor", "layout");
  redirect("/tutor/parent");
}

/** 걱정 이야기를 부모가 확인했다고 표시한다 (그 아이의 아직 확인하지 않은 것 모두). RLS로 자기 아이 것만 바뀐다 */
export async function markFlagsSeen(_prev: FormState, form: FormData): Promise<FormState> {
  const gate = await getParent();
  if (!gate.ok) return { error: "로그인이 필요해요." };
  const id = String(form.get("id") ?? "");
  if (!isUuid(id)) return { error: "아이를 찾지 못했어요." };

  const { error } = await gate.supabase.from("tutor_flags").update({ seen_at: new Date().toISOString() }).eq("child_id", id).is("seen_at", null);
  if (error) return { error: "저장하지 못했어요. 잠시 뒤에 다시 해 주세요." };

  revalidatePath("/tutor", "layout");
  return { error: null, saved: true };
}
