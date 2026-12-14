import { updateChild } from "../actions";
import { ChildForm } from "@/components/tutor/ChildForm";
import { DeleteChildButton } from "@/components/tutor/DeleteChildButton";
import { GateNotice, Panel, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import Link from "next/link";
import { RediagnoseButton } from "@/components/tutor/RediagnoseButton";
import { listAssessments, postState } from "@/lib/tutor/diagnosis-store";
import { kstDay, learnedObjectives, loadMastery, recentFlags } from "@/lib/tutor/lesson-store";
import { PostBox } from "@/components/tutor/PostBox";
import { listResults } from "@/lib/tutor/result-store";
import { finishedStages, postSuggestion } from "@/lib/tutor/post";
import { FlagsSeenButton } from "@/components/tutor/FlagsSeenButton";
import { gradeLabel } from "@/lib/tutor/children";
import { loadWeekReport } from "@/lib/tutor/report-store";
import { templateSummary } from "@/lib/tutor/reports";
import { isAdmin } from "@/lib/tutor/script-store";
import { getParent, listChildren } from "@/lib/tutor/server";

const LINK = "rounded-full border border-[var(--border)] px-3 py-1.5 text-sm font-semibold text-[var(--composite)] hover:border-[var(--composite)]";

/** 부모님 화면: 아이마다 이번 주 요약과 보고서·진도 지도로 가는 길, 걱정 이야기, 설정. 관리자에게는 대본 검토·사용량. */
export default async function ParentPage() {
  const gate = await getParent();
  if (!gate.ok) return <GateNotice reason={gate.reason} redirect="/tutor/parent" />;

  const { children, tableMissing } = await listChildren(gate);
  if (tableMissing) return <GateNotice reason="table_missing" redirect="/tutor/parent" />;
  const today = kstDay();
  const [reports, flags, weeks, admin, posts] = await Promise.all([
    Promise.all(children.map(async (c) => (await listAssessments(gate, c.id)).filter((a) => a.status === "finished"))),
    Promise.all(children.map((c) => recentFlags(gate, c.id))),
    Promise.all(children.map((c) => loadWeekReport(gate, c, today))),
    isAdmin(gate),
    Promise.all(
      children.map(async (c) => {
        const [state, mastery, taught] = await Promise.all([postState(gate, c.id), loadMastery(gate, c.id), learnedObjectives(gate, c.id)]);
        const lastPost = state.phase === "ready" ? (state.finished[0]?.finished_at ?? null) : null;
        return { state, suggestion: postSuggestion(finishedStages(mastery.map, taught, c.max_stage), lastPost), results: await listResults(gate, c.id) };
      }),
    ),
  ]);
  const unseen = (i: number) => flags[i].filter((f) => !f.seen_at).length;
  const waiting = children.map((c, i) => ({ c, n: unseen(i) })).filter((x) => x.n > 0);
  const fmt = (iso: string) => new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric" });

  return (
    <TutorPage>
      <TutorHeader
        eyebrow="부모님 화면"
        back={{ href: "/tutor", label: "아이 고르기" }}
        title="부모님 화면"
        lede="아이마다 이번 주 요약을 보고, 주간 보고서·진도 지도·진단보고서로 들어가요. 단원 평가나 다시 재 보기를 마치면 결과보고서가 생겨요."
      />

      {waiting.length > 0 && (
        <div role="status" className="flex flex-col gap-1 rounded-2xl border-2 border-[var(--redpen)] bg-[var(--surface)] p-5">
          <p className="font-semibold text-[var(--redpen)]">확인하지 않은 걱정 이야기가 있어요</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {waiting.map(({ c, n }) => (
              <li key={c.id}>
                <a href={`#child-${c.id}`} className="text-[var(--composite)] hover:underline">
                  {c.nickname} · {n}개 →
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {children.length === 0 && (
        <Panel>
          <p className="text-sm text-[var(--ink-soft)]">아직 아이 프로필이 없어요. 아이 고르기 화면에서 먼저 만들어 주세요.</p>
        </Panel>
      )}

      {children.map((c, i) => {
        const week = weeks[i];
        const summary = week ? templateSummary(week) : null;
        const latest = reports[i][0];
        return (
          <div key={c.id} id={`child-${c.id}`} className="scroll-mt-20">
            <Panel title={c.nickname}>
              <p className="-mt-2 text-xs text-[var(--ink-faint)]">
                {gradeLabel(c.grade)} · 하루 {c.daily_minutes}분 · {c.voice_mode === "voice" ? "음성 중심" : "짧은 글 + 음성"}
              </p>

              <div className="flex flex-col gap-2 rounded-xl bg-[var(--surface-soft)] p-4">
                <h3 className="text-sm font-semibold text-[var(--ink)]">이번 주</h3>
                <p className="break-keep text-sm leading-relaxed text-[var(--ink-soft)]">
                  {summary ??
                    (latest ? "이번 주에는 아직 수업 기록이 없어요." : "아직 진단을 하지 않았어요. 아이가 자룡이 홈에서 ‘숫자 놀이 시작’을 누르면 시작돼요.")}
                </p>
              </div>

              <nav className="flex flex-wrap gap-2" aria-label={`${c.nickname} 보고서`}>
                <Link href={`/tutor/parent/week/${c.id}`} className={LINK}>
                  주간 보고서 →
                </Link>
                <Link href={`/tutor/parent/progress/${c.id}`} className={LINK}>
                  진도 지도 →
                </Link>
                {latest && (
                  <Link href={`/tutor/parent/report/${latest.id}`} className={LINK}>
                    진단보고서 →
                  </Link>
                )}
              </nav>

              {latest && <PostBox childId={c.id} state={posts[i].state} suggestion={posts[i].suggestion} admin={admin} />}

              {(posts[i].results.units.length > 0 || posts[i].results.terms.length > 0) && (
                <div className="flex flex-col gap-1.5 text-sm">
                  <h3 className="font-semibold text-[var(--ink)]">결과보고서</h3>
                  {posts[i].results.terms.map((t) => (
                    <Link key={t.id} href={`/tutor/parent/result/term/${t.id}`} className="text-[var(--composite)] hover:underline">
                      처음과 지금 비교 · {new Date(t.finishedAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" })} →
                    </Link>
                  ))}
                  {posts[i].results.units.map((u) => (
                    <Link key={u.unit} href={`/tutor/parent/result/unit/${c.id}/${u.unit}`} className="text-[var(--composite)] hover:underline">
                      단원 결과 · {u.title}{u.passedNow ? "" : " (다시 배우는 중)"} →
                    </Link>
                  ))}
                </div>
              )}

              {flags[i].length > 0 && (
                <div className={`flex flex-col gap-2 rounded-xl border-2 p-4 ${unseen(i) ? "border-[var(--redpen)]" : "border-[var(--border)]"}`}>
                  <h3 className={`text-sm font-semibold ${unseen(i) ? "text-[var(--redpen)]" : "text-[var(--ink-soft)]"}`}>
                    걱정 이야기 {unseen(i) ? `· 새로 ${unseen(i)}개` : "· 모두 확인함"}
                  </h3>
                  <p className="break-keep text-xs text-[var(--ink-soft)]">
                    수업 중에 아이가 자룡이에게 쓴 말이에요. 자룡이는 상담하지 않고 &ldquo;엄마 아빠께 꼭 말해 보자&rdquo;라고만 답했어요. 아이와 이야기해 주세요.
                  </p>
                  <ul className="flex flex-col gap-1 text-sm text-[var(--ink)]">
                    {flags[i].map((f) => (
                      <li key={f.id} className={`break-keep ${f.seen_at ? "text-[var(--ink-faint)]" : ""}`}>
                        <span className="text-xs text-[var(--ink-faint)]">{fmt(f.created_at)}</span> {f.excerpt}
                        {f.seen_at ? <span className="ml-1 text-xs">(확인함)</span> : <b className="ml-1 text-xs text-[var(--redpen)]">새로</b>}
                      </li>
                    ))}
                  </ul>
                  {unseen(i) > 0 && <FlagsSeenButton id={c.id} />}
                </div>
              )}

              {reports[i].length > 0 && (
                <details className="rounded-xl border border-[var(--border)] px-4 py-3">
                  <summary className="cursor-pointer text-sm font-semibold text-[var(--ink-soft)]">진단 기록 ({reports[i].length})</summary>
                  <ul className="mt-2 flex flex-col gap-1">
                    {reports[i].map((a) => (
                      <li key={a.id}>
                        <Link href={`/tutor/parent/report/${a.id}`} className="text-sm text-[var(--composite)] hover:underline">
                          {fmt(a.finished_at ?? a.started_at)} 진단보고서 →
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-2">
                    <RediagnoseButton id={c.id} />
                  </div>
                </details>
              )}

              <details className="rounded-xl border border-[var(--border)] px-4 py-3">
                <summary className="cursor-pointer text-sm font-semibold text-[var(--ink-soft)]">설정 바꾸기 (별명·학년·말·글 방식·하루 시간·선행 범위)</summary>
                <div className="mt-4 flex flex-col gap-4">
                  <ChildForm action={updateChild} child={c} submitLabel="저장" />
                  <div className="border-t border-[var(--border)] pt-4">
                    <DeleteChildButton id={c.id} nickname={c.nickname} />
                  </div>
                </div>
              </details>
            </Panel>
          </div>
        );
      })}

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[var(--ink-soft)]">자룡이 수업에 쓰는 차시별 대본을 읽고{admin ? ", 고치고, 승인해요." : " 확인해요."}</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/tutor/parent/scripts" className={LINK}>
              수업 대본 →
            </Link>
            {admin && (
              <Link href="/tutor/parent/usage" className={LINK}>
                AI 사용량 (관리자) →
              </Link>
            )}
          </div>
        </div>
      </Panel>
    </TutorPage>
  );
}
