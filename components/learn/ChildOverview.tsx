import { Fragment, type ReactNode } from "react";
import { OxRecords } from "@/components/ox/OxRecords";
import type { loadOverview } from "@/lib/learn/overview-store";

type Overview = Awaited<ReturnType<typeof loadOverview>>;

const SOFT = "break-keep text-sm leading-relaxed text-[var(--ink-soft)]";

function Card({ title, value, children }: { title: string; value?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-lg font-bold text-[var(--ink)]">{title}</h3>
        {value && <span className="text-sm font-bold text-[var(--prime)]">{value}</span>}
      </div>
      {children}
    </section>
  );
}

function Bar({ label, done, total }: { label: string; done: number; total: number }) {
  return (
    <div className="flex flex-col gap-1 text-sm text-[var(--ink-soft)]">
      <div className="flex justify-between gap-3">
        <span className="break-keep">{label}</span>
        <span className="font-mono-num shrink-0">
          {done}/{total}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-soft)]">
        <div className="h-full rounded-full bg-[var(--prime)]" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
      </div>
    </div>
  );
}

function More({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details>
      <summary className="cursor-pointer text-sm font-semibold text-[var(--ink-soft)]">{label}</summary>
      <div className="mt-3 flex flex-col gap-3">{children}</div>
    </details>
  );
}

const dayLabel = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("ko-KR", { timeZone: "UTC", month: "long", day: "numeric", weekday: "short" });

/** '내 점수' 화면: 아이 한 명의 과목별 기록과 날짜별 기록 (서버 컴포넌트). 아이도 보니 부모 화면 링크는 두지 않는다. */
export function ChildOverview({ data }: { data: Overview }) {
  const { learn, ox, tutor, days } = data;
  return (
    <div className="flex flex-col gap-8">
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Card title="AI 튜터" value={tutor.progress ? `목표 ${tutor.progress.done}/${tutor.progress.total}` : undefined}>
          <p className={SOFT}>{tutor.summary ?? "이번 주에는 아직 수업 기록이 없어요."}</p>
        </Card>

        <Card title="O,X퀴즈" value={ox.length ? `최근 ${ox[0].score}점` : undefined}>
          <OxRecords records={ox} />
        </Card>

        {learn && (
          <>
            <Card title="초등국어" value={`배운 낱말 ${learn.korean.met}/${learn.korean.total}`}>
              {learn.korean.start && (
                <p className={SOFT}>
                  시작 단계 찾기 결과: {learn.korean.start.base ? `한글 기초 ${learn.korean.start.base}차시부터` : `낱말 ${learn.korean.start.step}단계부터`}
                </p>
              )}
              {learn.korean.bases > 0 && <p className={SOFT}>한글 기초는 {learn.korean.bases}/{learn.korean.basesTotal}차시를 해 봤어요.</p>}
              {([["한 줄 쓰기", learn.korean.lines], ["문단 쓰기", learn.korean.paras]] as const).map(([name, list]) => list.length > 0 && (
                <More key={name} label={`${name} ${list.length}편 보기`}>
                  {list.slice(0, 30).map((l) => (
                    <div key={l.day} className="break-keep break-words">
                      <p className={SOFT}>{dayLabel(l.day)} · {l.ask}</p>
                      <p className="font-semibold text-[var(--ink)]">{l.text || "📒 공책에 썼어요"}</p>
                    </div>
                  ))}
                </More>
              ))}
              {learn.korean.g34.met > 0 && <Bar label="3·4학년 낱말" done={learn.korean.g34.met} total={learn.korean.g34.total} />}
              {learn.korean.g34.reads > 0 && <Bar label="3·4학년 글" done={learn.korean.g34.reads} total={learn.korean.g34.readsTotal} />}
              {learn.korean.g34.sents > 0 && <Bar label="3·4학년 문장 공부" done={learn.korean.g34.sents} total={learn.korean.g34.sentsTotal} />}
              {learn.korean.met + learn.korean.reads + learn.korean.g34.met + learn.korean.g34.reads + learn.korean.g34.sents === 0 ? (
                <p className={SOFT}>아직 배운 낱말이 없어요.</p>
              ) : (
                <>
                  <p className={SOFT}>복습까지 끝내 익힌 낱말은 {learn.korean.mastered}개이고, 짧은 글은 {learn.korean.reads}/{learn.korean.readsTotal}편 읽었어요.</p>
                  <More label="단계별로 보기">
                    {learn.korean.steps.filter((s) => s.done > 0).map((s) => (
                      <Bar key={s.id} label={s.title} done={s.done} total={s.total} />
                    ))}
                  </More>
                </>
              )}
            </Card>

            <Card title="초등수학">
              {learn.math.length === 0 && <p className={SOFT}>아직 푼 차시가 없어요.</p>}
              {learn.math.map((g) => (
                <div key={g.grade} className="flex flex-col gap-3">
                  <Bar label={`${g.grade}학년 차시`} done={g.done} total={g.total} />
                  <More label={`${g.grade}학년 단원별로 보기`}>
                    {g.units.map((u) => (
                      <div key={u.id} className="flex flex-col gap-1">
                        <Bar label={u.title} done={u.done} total={u.total} />
                        <span className="text-xs text-[var(--ink-soft)]">
                          별 {u.stars}/{u.total * 3}
                          {u.test > 0 && ` · 단원 마무리 ${"⭐".repeat(u.test)}`}
                        </span>
                      </div>
                    ))}
                  </More>
                </div>
              ))}
            </Card>

            <Card title="초등과학" value={`해 본 차시 ${learn.science.done}/${learn.science.total}`}>
              {learn.science.done === 0 && learn.science.notes.length === 0 && <p className={SOFT}>아직 해 본 차시가 없어요.</p>}
              {learn.science.notes.length > 0 && (
                <More label={`생각 공책 ${learn.science.notes.length}개 보기`}>
                  {learn.science.notes.slice(0, 30).map((n) => (
                    <div key={n.key} className="break-keep break-words">
                      <p className={SOFT}>{dayLabel(n.day)} · {n.title}</p>
                      <p className="text-[var(--ink)]"><b>처음</b> {n.before.text}</p>
                      <p className="text-[var(--ink)]"><b>나중</b> {n.after.text}</p>
                    </div>
                  ))}
                </More>
              )}
            </Card>

            <Card title="초등한자" value={`배운 한자 ${learn.hanja.learned}자`}>
              {learn.hanja.grades
                .filter((g) => g.started)
                .map((g) => (
                  <Fragment key={g.name}>
                    <Bar label={`${g.name} 따라 쓰기`} done={g.learned} total={g.total} />
                    <Bar label={`${g.name} 퀴즈로 확인`} done={g.known} total={g.total} />
                  </Fragment>
                ))}
              {learn.hanja.missed.length > 0 && <p className={SOFT}>퀴즈에서 틀려 다시 볼 한자: {learn.hanja.missed.join(" ")}</p>}
              {learn.hanja.quizzes.length > 0 && (
                <More label="최근 퀴즈 점수">
                  <ul className={SOFT}>
                    {learn.hanja.quizzes.map((q, i) => (
                      <li key={i}>
                        <b className="text-[var(--ink)]">{q.total}점</b> {q.chars}
                      </li>
                    ))}
                  </ul>
                </More>
              )}
            </Card>

            <Card title="속담" value={`${learn.sokdam.done}/${learn.sokdam.total}개`}>
              {learn.sokdam.done === 0 ? (
                <p className={SOFT}>아직 배운 속담이 없어요.</p>
              ) : (
                <More label="주제별로 보기">
                  {learn.sokdam.topics.filter((t) => t.done > 0).map((t) => (
                    <Bar key={t.id} label={t.title} done={t.done} total={t.total} />
                  ))}
                </More>
              )}
            </Card>

            <Card title="초등영어" value={`배운 단어 ${learn.english.met}/${learn.english.total}`}>
              {learn.english.met === 0 ? (
                <p className={SOFT}>아직 배운 단어가 없어요.</p>
              ) : (
                <>
                  <p className={SOFT}>복습까지 끝내 익힌 단어는 {learn.english.mastered}개예요.{learn.english.reads > 0 && ` 소리를 이어 읽는 단어는 ${learn.english.reads}/${learn.english.readsTotal}개 배웠어요.`}</p>
                  <More label="주제별로 보기">
                    {learn.english.topics.filter((t) => t.done > 0).map((t) => (
                      <Bar key={t.id} label={t.title} done={t.done} total={t.total} />
                    ))}
                  </More>
                </>
              )}
            </Card>
          </>
        )}
      </div>

      {!learn && (
        <p role="status" className="break-keep rounded-2xl border border-[var(--redpen)] p-4 text-sm text-[var(--ink)]">
          초등국어·수학·과학·한자·속담·영어 기록을 지금은 불러오지 못했어요. 잠시 뒤에 다시 열어 주세요.
        </p>
      )}

      <section className="flex flex-col gap-3">
        <h3 className="font-display text-xl font-bold text-[var(--ink)]">날짜별 학습 기록</h3>
        {days.length === 0 ? (
          <p className={SOFT}>아직 날짜가 남은 기록이 없어요.</p>
        ) : (
          <ol className="flex flex-col gap-3">
            {days.map((d) => (
              <li key={d.day} className="flex flex-col gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:gap-5">
                <span className="shrink-0 text-sm font-bold text-[var(--ink)] sm:w-28">{dayLabel(d.day)}</span>
                <ul className="flex min-w-0 flex-col gap-1">
                  {d.entries.map((e) => (
                    <li key={e.subject} className={SOFT}>
                      <b className="text-[var(--ink)]">{e.subject}</b> {e.text}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        )}
        <p className="break-keep text-xs leading-relaxed text-[var(--ink-soft)]">
          최근에 공부한 14일까지 보여요. 초등수학·한자·속담·영어는 항목마다 마지막으로 바뀐 날만 남아서, 같은 것을 다시 한 날은 빠질 수 있어요. 로그인하지 않고 한 기록은 그 기기에만 있어요.
        </p>
      </section>
    </div>
  );
}
