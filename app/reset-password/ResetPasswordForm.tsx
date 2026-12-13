"use client";

import { useActionState } from "react";
import Link from "next/link";
import { updatePassword, type AuthState } from "@/app/login/actions";

const INPUT =
  "w-full rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-4 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--prime)]";

export function ResetPasswordForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(updatePassword, {});
  if (state.success) {
    return (
      <div className="flex flex-col gap-3 text-sm text-[var(--ink-soft)]">
        <p className="break-keep">{state.success}</p>
        <Link href="/" className="w-fit rounded-lg bg-[var(--prime)] px-4 py-2.5 font-semibold text-[var(--surface)]">
          첫 화면으로
        </Link>
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-4">
      <p className="text-sm text-[var(--ink-soft)]">{email}</p>
      {/* 비밀번호 관리자가 이 계정의 비밀번호로 저장하도록 */}
      <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
      <label className="flex flex-col gap-1.5 text-sm font-semibold text-[var(--ink)]">
        새 비밀번호
        <input name="password" type="password" required minLength={8} autoComplete="new-password" placeholder="8자 이상" className={INPUT} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-semibold text-[var(--ink)]">
        비밀번호 확인
        <input name="confirm" type="password" required minLength={8} autoComplete="new-password" placeholder="한 번 더 입력" className={INPUT} />
      </label>
      <button type="submit" disabled={pending} className="rounded-lg bg-[var(--prime)] px-4 py-2.5 text-sm font-semibold text-[var(--surface)] disabled:opacity-60">
        {pending ? "저장 중…" : "비밀번호 저장"}
      </button>
      {state.error && (
        <p role="alert" className="break-keep text-xs text-[var(--redpen)]">
          {state.error}
        </p>
      )}
    </form>
  );
}
