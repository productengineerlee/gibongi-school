import { OxGateNotice } from "@/components/ox/OxChrome";
import { OxPinForm, OxSensitiveForm } from "@/components/ox/OxSettingsForms";
import { OxShape } from "@/components/ox/OxShapes";
import { Panel, TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";
import { oxQuestions } from "@/content/ox-quiz/questions";
import { findReward } from "@/lib/ox/game";
import { answersForRounds, listCoupons, loadBalance, loadSettings, questionById, recentRounds } from "@/lib/ox/store";
import { getParent, listChildren } from "@/lib/tutor/server";

const fmt = (iso: string) => new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" });

/** O,X 퀴즈 부모 화면: 아이가 말한 이유, 점수와 쿠폰 기록, PIN, 무서운 주제 문제 켜기 */
export default async function OxParentPage() {
  const gate = await getParent();
  if (!gate.ok) return <OxGateNotice reason={gate.reason} redirect="/ox/parent" />;
  const { settings, tableMissing } = await loadSettings(gate);
  if (tableMissing) return <OxGateNotice reason="table_missing" redirect="/ox/parent" />;
  const { children } = await listChildren(gate);

  const perChild = await Promise.all(
    children.map(async (c) => {
      const [bal, coupons, rounds] = await Promise.all([loadBalance(gate, c.id), listCoupons(gate, c.id), recentRounds(gate, c.id, 15)]);
      const answers = await answersForRounds(gate, rounds.map((r) => r.id));
      return { child: c, bal, coupons, rounds, answers };
    }),
  );
  const sensitive = oxQuestions.filter((q) => q.sensitive).map((q) => `${q.id}. ${q.statement}`);

  return (
    <TutorPage>
      <TutorHeader eyebrow="O,X 퀴즈" title="부모님 화면" back={{ href: "/ox", label: "O,X 퀴즈" }} lede="아이가 말하거나 고른 이유를 문제별로 볼 수 있어요. 이유는 AI가 채점하지 않아요." />

      <Panel title="쿠폰 PIN">
        <OxPinForm hasPin={settings.hasPin} />
      </Panel>
      <Panel title="낼 문제">
        <OxSensitiveForm on={settings.showSensitive} titles={sensitive} />
      </Panel>

      {perChild.map(({ child, bal, coupons, rounds, answers }) => (
        <Panel key={child.id} title={`${child.nickname} · 지금 ${bal.balance}점`}>
          <p className="text-sm text-[var(--ink-soft)]">
            모은 점수 {bal.earned}점 (O,X 퀴즈 {bal.earned - bal.english}점 + 영어 {bal.english}점) · 쓴 쿠폰 {bal.spent}점
          </p>
          {coupons.length > 0 && (
            <div>
              <p className="text-sm font-semibold text-[var(--ink)]">쓴 쿠폰</p>
              <ul className="mt-1 text-sm text-[var(--ink-soft)]">
                {coupons.map((c, i) => (
                  <li key={i}>
                    {fmt(c.used_at)} · {findReward(c.reward)?.label ?? c.reward} (−{c.cost}점)
                  </li>
                ))}
              </ul>
            </div>
          )}
          {rounds.length === 0 ? (
            <p className="text-sm text-[var(--ink-faint)]">아직 끝낸 도전이 없어요.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {rounds.map((r) => {
                const rows = answers.filter((a) => a.round_id === r.id);
                return (
                  <details key={r.id} className="rounded-xl border border-[var(--border)] px-4 py-3">
                    <summary className="cursor-pointer text-sm font-semibold text-[var(--ink)]">
                      {fmt(r.started_at)} · {r.mode === "retry" ? "다시 풀기" : `${r.size}문제`} · {r.correct}/{r.question_ids.length} 맞힘
                      {r.mode === "normal" && ` · ${r.score}점 (+${r.added_points})`}
                    </summary>
                    <ul className="mt-3 flex flex-col gap-3">
                      {rows.map((a) => {
                        const q = questionById(a.question_id);
                        return (
                          <li key={a.question_id} className="flex gap-3 text-sm">
                            <span className="shrink-0 pt-0.5">
                              <OxShape kind={a.choice} size={22} />
                            </span>
                            <span className="flex flex-col">
                              <span className="text-[var(--ink)]">
                                {q?.statement ?? `문제 ${a.question_id}`}{" "}
                                <span className={a.correct ? "font-semibold text-[var(--prime)]" : "font-semibold text-[var(--redpen)]"}>{a.correct ? "맞음" : `틀림 (정답 ${q?.answer ?? "?"})`}</span>
                              </span>
                              <span className="text-[var(--ink-soft)]">
                                {a.reason_kind === "voice" ? "🎤 말한 이유: " : a.reason_kind === "choice" ? "☑ 고른 이유: " : "이유 없음"}
                                {a.reason_text && `“${a.reason_text}”`}
                              </span>
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                );
              })}
            </div>
          )}
        </Panel>
      ))}
    </TutorPage>
  );
}
