"use client";

import { Suspense, useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { PageContainer, Hero } from "@/components/layout/PageChrome";
import { Card } from "@/components/diagram/primitives";
import { requestPasswordReset, signIn, signUp, type AuthState } from "./actions";

type Mode = "login" | "signup" | "forgot";

const INPUT =
  "w-full rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-4 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--prime)]";
const BUTTON = "rounded-lg bg-[var(--prime)] px-4 py-2.5 text-sm font-semibold text-[var(--surface)] disabled:opacity-60";

const COPY: Record<Mode, { title: string; lede: string; submit: string; busy: string }> = {
  login: { title: "로그인", lede: "이메일과 비밀번호로 로그인해요. 종합문제 점수와 AI 튜터 기록을 저장할 때 필요해요.", submit: "로그인", busy: "로그인 중…" },
  signup: { title: "회원가입", lede: "이메일과 비밀번호만 정하면 바로 시작해요. 이름이나 전화번호는 받지 않아요.", submit: "회원가입", busy: "가입 중…" },
  forgot: {
    title: "비밀번호 찾기",
    lede: "가입한 이메일로 새 비밀번호를 정하는 링크를 보내요. 예전에 메일 링크로만 로그인했다면 여기서 비밀번호를 처음 만들어요.",
    submit: "비밀번호 정하는 메일 받기",
    busy: "보내는 중…",
  },
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-semibold text-[var(--ink)]">
      {label}
      {children}
    </label>
  );
}

function AuthForm({ mode, redirect }: { mode: Mode; redirect: string }) {
  const action = mode === "signup" ? signUp : mode === "forgot" ? requestPasswordReset : signIn;
  const [state, formAction, pending] = useActionState<AuthState, FormData>(action, {});
  const copy = COPY[mode];
  const q = (m: Mode) => `/login?mode=${m}${redirect !== "/" ? `&redirect=${encodeURIComponent(redirect)}` : ""}`;

  if (state.success && mode !== "login") {
    return (
      <div className="flex flex-col gap-3 text-sm leading-relaxed text-[var(--ink-soft)]">
        <p className="break-keep">{state.success}</p>
        <p className="break-keep text-xs text-[var(--ink-faint)]">메일이 안 보이면 스팸함도 확인해 주세요.</p>
        <Link href={q("login")} className="w-fit font-semibold text-[var(--composite)] hover:underline">
          ← 로그인으로
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="redirect" value={redirect} />
      <Field label="이메일">
        <input name="email" type="email" required autoComplete="email" defaultValue={state.email} placeholder="you@example.com" className={INPUT} />
      </Field>
      {mode !== "forgot" && (
        <Field label="비밀번호">
          <input
            name="password"
            type="password"
            required
            minLength={mode === "signup" ? 8 : undefined}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            placeholder={mode === "signup" ? "8자 이상" : "비밀번호"}
            className={INPUT}
          />
        </Field>
      )}
      {mode === "signup" && (
        <Field label="비밀번호 확인">
          <input name="confirm" type="password" required minLength={8} autoComplete="new-password" placeholder="한 번 더 입력" className={INPUT} />
        </Field>
      )}
      <button type="submit" disabled={pending} className={BUTTON}>
        {pending ? copy.busy : copy.submit}
      </button>
      {state.error && (
        <p role="alert" className="break-keep text-xs text-[var(--redpen)]">
          {state.error}
        </p>
      )}
      <div className="flex flex-col items-center gap-1.5 pt-1 text-sm text-[var(--ink-soft)]">
        {mode === "login" && (
          <>
            <Link href={q("forgot")} className="hover:underline">
              비밀번호를 잊었나요?
            </Link>
            <span>
              아직 계정이 없나요?{" "}
              <Link href={q("signup")} className="font-semibold text-[var(--composite)] hover:underline">
                회원가입
              </Link>
            </span>
          </>
        )}
        {mode === "signup" && (
          <span>
            이미 계정이 있나요?{" "}
            <Link href={q("login")} className="font-semibold text-[var(--composite)] hover:underline">
              로그인
            </Link>
          </span>
        )}
        {mode === "forgot" && (
          <Link href={q("login")} className="hover:underline">
            ← 로그인으로
          </Link>
        )}
      </div>
    </form>
  );
}

function LoginBody() {
  const params = useSearchParams();
  const raw = params.get("redirect") ?? "/";
  const redirect = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
  const m = params.get("mode");
  const mode: Mode = m === "signup" || m === "forgot" ? m : "login";
  const linkFailed = params.get("error") === "link";
  const copy = COPY[mode];

  return (
    <PageContainer>
      <Hero eyebrow={copy.title} title={copy.title} lede={copy.lede} />
      <Card className="max-w-[420px]">
        {!isSupabaseConfigured() && <p className="mb-4 text-sm text-[var(--redpen)]">Supabase 연결이 아직 설정되지 않았어요 (.env.local 확인).</p>}
        {linkFailed && (
          <p className="mb-4 break-keep text-xs text-[var(--redpen)]">메일 링크로 들어오지 못했어요. 링크가 만료됐거나 이미 쓴 링크일 수 있어요. 다시 요청해 주세요.</p>
        )}
        {/* 모드가 바뀌면 입력과 결과를 새로 */}
        <AuthForm key={mode} mode={mode} redirect={redirect} />
      </Card>
    </PageContainer>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginBody />
    </Suspense>
  );
}
