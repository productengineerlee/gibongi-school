"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AttendNudge } from "@/components/attend/AttendNudge";
import { TutorHeader } from "@/components/tutor/TutorChrome";
import { answerOx, finishOxRound, startOxRound, type OxFinish, type OxReveal } from "@/app/ox/actions";
import { OX_SIZES, type OxChoice, type OxRecord } from "@/lib/ox/game";
import { canListen, listen } from "@/lib/ox/listen";
import { oxVoice } from "@/lib/ox/speech";
import { ANSWER_IS, ASK_WHY, correctLine, RETRY_END, RIGHT, ROUND_END, scoreLine, totalLine } from "@/lib/ox/voiceLines";
import type { OxClientQuestion } from "@/lib/ox/store";
import { OxRecords } from "./OxRecords";
import { OX_COLOR, OxShape } from "./OxShapes";

type Phase = "start" | "q" | "why" | "pick" | "reveal" | "end";
type Round = { roundId: string; mode: "normal" | "retry"; questions: OxClientQuestion[] };
type Done = Extract<OxFinish, { ok: true }>;
type Revealed = Extract<OxReveal, { ok: true }>;

/** O,X 퀴즈 놀이: 시작 → (답 고르기 → 이유 말하기/고르기 → 정답 확인) × n → 결과 */
export function OxGame({ childId, name, initialRecords, picker }: { childId: string; name: string; initialRecords: OxRecord[]; picker: ReactNode }) {
  const [phase, setPhase] = useState<Phase>("start");
  const [records, setRecords] = useState(initialRecords);
  const [round, setRound] = useState<Round | null>(null);
  const [idx, setIdx] = useState(0);
  const [choice, setChoice] = useState<OxChoice | null>(null);
  const [reason, setReason] = useState<{ text: string; kind: "voice" | "choice" } | null>(null);
  const [revealed, setRevealed] = useState<Revealed | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [stats, setStats] = useState({ correct: 0, stars: 0, combo: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const q = round?.questions[idx] ?? null;
  const total = round?.questions.length ?? 0;

  useEffect(() => () => oxVoice.stop(), []);

  // 새 문제가 나오면 소리로 읽어 준다
  useEffect(() => {
    if (phase === "q" && q) oxVoice.say(q.statement);
  }, [phase, q]);

  // 답을 고르는 동안 다음에 읽을 말을 받아 둔다
  const upcoming = round?.questions[idx + 1];
  useEffect(() => {
    if (q) oxVoice.prepare([RIGHT, ...Object.values(ANSWER_IS), ASK_WHY, ...q.reasons]);
    if (upcoming) oxVoice.prepare([upcoming.statement]);
  }, [q, upcoming]);

  async function begin(size: number, retryOf?: string) {
    oxVoice.unlock();
    setBusy(true);
    setError(null);
    const r = await startOxRound(childId, size, retryOf);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setRound({ roundId: r.roundId, mode: r.mode, questions: r.questions });
    setIdx(0);
    setStats({ correct: 0, stars: 0, combo: 0 });
    setChoice(null);
    setReason(null);
    setRevealed(null);
    setDone(null);
    setPhase("q");
  }

  async function check() {
    if (!round || !q || !choice) return;
    setBusy(true);
    setError(null);
    const r = await answerOx(round.roundId, q.id, choice, reason?.text ?? "", reason?.kind ?? "none");
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setRevealed(r);
    setStats((s) => ({
      correct: s.correct + (r.correct ? 1 : 0),
      stars: s.stars + (reason ? 1 : 0),
      combo: r.correct ? s.combo + 1 : 0,
    }));
    setPhase("reveal");
    oxVoice.say(r.correct ? RIGHT : ANSWER_IS[r.answer], r.explain);
  }

  async function next() {
    oxVoice.stop();
    if (!round) return;
    if (idx + 1 < total) {
      setIdx(idx + 1);
      setChoice(null);
      setReason(null);
      setRevealed(null);
      setError(null);
      setPhase("q");
      return;
    }
    setBusy(true);
    const r = await finishOxRound(round.roundId);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setDone(r);
    const record = r.record;
    if (record) setRecords((list) => [record, ...list.filter((x) => x.id !== record.id)].slice(0, 20));
    setPhase("end");
    if (r.mode === "retry") oxVoice.say(RETRY_END, totalLine(r.total), correctLine(r.correct));
    else oxVoice.say(ROUND_END, scoreLine(r.score));
  }

  function home() {
    oxVoice.stop();
    setPhase("start");
    setRound(null);
    setError(null);
  }

  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-4 px-4 sm:px-6 pb-20 pt-6">
      {phase === "start" && (
        <StartView name={name} records={records} busy={busy} picker={picker} onBegin={begin} />
      )}

      {round && q && phase !== "start" && phase !== "end" && (
        <>
          <Progress number={idx + 1} answered={idx + (phase === "reveal" ? 1 : 0)} total={total} correct={stats.correct} stars={stats.stars} retry={round.mode === "retry"} />

          {(phase === "q" || phase === "reveal") && <QuestionCard q={q} number={idx + 1} />}

          {phase === "q" && (
            <>
              <OxButtons value={choice} onPick={(c) => (setChoice(c), setError(null))} />
              <BigButton
                onClick={() => {
                  if (!choice) return setError("먼저 O, X, 세모 중 하나를 골라 줘");
                  oxVoice.stop();
                  setPhase(canListen() ? "why" : "pick");
                }}
              >
                이유 말하러 가기
              </BigButton>
            </>
          )}

          {phase === "why" && choice && (
            <WhyView
              choice={choice}
              onReason={(text) => setReason(text ? { text, kind: "voice" } : null)}
              reason={reason?.kind === "voice" ? reason.text : ""}
              onGiveUp={() => (setReason(null), setPhase("pick"))}
              onCheck={() => (reason ? check() : setError("버튼을 누르고 이유를 말해 줘"))}
              busy={busy}
            />
          )}

          {phase === "pick" && (
            <PickView
              reasons={q.reasons}
              value={reason?.kind === "choice" ? reason.text : null}
              onPick={(t) => (setReason({ text: t, kind: "choice" }), setError(null))}
              onCheck={() => (reason ? check() : setError("이유를 하나 골라 줘"))}
              busy={busy}
            />
          )}

          {phase === "reveal" && revealed && (
            <RevealView revealed={revealed} combo={stats.combo} gotStar={Boolean(reason)} last={idx + 1 >= total} busy={busy} onNext={next} />
          )}

          {error && <p className="text-center text-sm font-semibold text-[var(--redpen)]">{error}</p>}
          <button type="button" onClick={home} className="mx-auto text-xs text-[var(--ink-faint)] hover:underline">
            그만하고 처음으로 (이번 도전은 점수 없음)
          </button>
        </>
      )}

      {phase === "end" && done && (
        <EndView childId={childId} done={done} busy={busy} onRetry={() => begin(done.wrong, done.roundId)} onHome={home} />
      )}

      {phase === "start" && error && <p className="text-center text-sm font-semibold text-[var(--redpen)]">{error}</p>}
      {phase === "end" && error && <p className="text-center text-sm font-semibold text-[var(--redpen)]">{error}</p>}
    </div>
  );
}

function BigButton({ children, onClick, disabled, quiet }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; quiet?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`h-14 w-full rounded-2xl text-[17px] font-bold transition active:scale-[0.98] disabled:opacity-60 ${
        quiet ? "border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]" : "bg-[var(--prime)] text-[var(--surface)]"
      }`}
    >
      {children}
    </button>
  );
}

function StartView({ name, records, busy, picker, onBegin }: { name: string; records: OxRecord[]; busy: boolean; picker: ReactNode; onBegin: (size: number) => void }) {
  return (
    <div className="flex flex-col gap-8 pt-6">
      <TutorHeader eyebrow="퀴즈" title={`${name}, 몇 문제에 도전할까?`} lede="맞다(O), 틀리다(X), 맞을 수도 틀릴 수도(세모)! 답을 고르고 이유를 말해요." />
      {picker}
      <div className="grid grid-cols-3 gap-3">
        {OX_SIZES.map((size) => (
          <button
            key={size}
            type="button"
            disabled={busy}
            onClick={() => onBegin(size)}
            className="font-display h-20 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-xl font-bold text-[var(--ink)] shadow-[var(--shadow)] transition hover:border-[var(--prime)] active:scale-[0.98] disabled:opacity-60 sm:text-2xl"
          >
            {size}문제
          </button>
        ))}
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">날짜별 점수</h2>
        <OxRecords records={records} />
      </section>

      <Link href="/ox/parent" className="w-fit text-sm text-[var(--composite)] hover:underline">
        부모님 화면 (아이가 말한 이유·점수·문제 설정)
      </Link>
    </div>
  );
}

/** number = 지금 문제 번호, answered = 답한 문제 수 (막대 길이) */
function Progress({ number, answered, total, correct, stars, retry }: { number: number; answered: number; total: number; correct: number; stars: number; retry: boolean }) {
  return (
    <div>
      <div className="flex items-center justify-between text-sm text-[var(--ink-soft)]">
        <span className="font-semibold">
          {number} / {total}
          {retry && " · 다시 풀기"}
        </span>
        <span>
          맞힘 {correct} · ⭐ {stars}
        </span>
      </div>
      <div className="mt-1.5 h-2.5 rounded-full bg-[var(--surface-soft)]">
        <div className="h-2.5 rounded-full bg-[var(--prime)] transition-all" style={{ width: `${(answered / total) * 100}%` }} />
      </div>
    </div>
  );
}

function QuestionCard({ q, number }: { q: OxClientQuestion; number: number }) {
  return (
    <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)]">
      {q.subject && <p className="mb-3 w-fit rounded-full bg-[var(--prime-tint)] px-3 py-1 text-sm font-semibold text-[var(--prime)]">{q.subject}</p>}
      {q.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={q.image} alt="" width={960} height={640} className="mx-auto h-auto w-full max-w-[480px] rounded-2xl" />
      ) : (
        <div className="flex h-36 items-center justify-center rounded-2xl bg-[rgba(232,147,12,0.12)]">
          {q.big ? (
            <span className={`break-keep px-3 text-center font-display font-bold leading-tight text-[var(--ink)] ${q.big.length <= 2 ? "text-8xl" : q.big.length <= 8 ? "text-5xl" : "text-4xl"}`}>{q.big}</span>
          ) : (
            <span className="font-display text-5xl font-bold text-[#c27a06]">Q{number}</span>
          )}
        </div>
      )}
      {q.caution && <p className="mt-3 text-center text-sm font-bold text-[#b45309]">⚠️ {q.caution}</p>}
      <p className="mt-4 font-display text-[21px] font-bold leading-snug text-[var(--ink)]">{q.statement}</p>
      <button type="button" onClick={() => oxVoice.say(q.statement)} className="mt-2 rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm text-[var(--ink-soft)]">
        🔊 다시 듣기
      </button>
    </div>
  );
}

function OxButtons({ value, onPick }: { value: OxChoice | null; onPick: (c: OxChoice) => void }) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {(["O", "X", "T"] as const).map((k) => {
        const on = value === k;
        return (
          <button
            key={k}
            type="button"
            aria-label={k === "T" ? "세모" : k}
            aria-pressed={on}
            onClick={() => onPick(k)}
            className="flex h-24 items-center justify-center rounded-2xl bg-[var(--surface)] transition active:scale-95"
            style={{ border: `${on ? 4 : 2}px solid ${on ? OX_COLOR[k].stroke : "var(--border)"}`, background: on ? OX_COLOR[k].tint : undefined }}
          >
            <OxShape kind={k} />
          </button>
        );
      })}
    </div>
  );
}

function WhyView({
  choice,
  reason,
  onReason,
  onGiveUp,
  onCheck,
  busy,
}: {
  choice: OxChoice;
  reason: string;
  onReason: (text: string) => void;
  onGiveUp: () => void;
  onCheck: () => void;
  busy: boolean;
}) {
  const [listening, setListening] = useState(false);
  const [live, setLive] = useState("");
  const [misses, setMisses] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => () => stopRef.current?.(), []);
  useEffect(() => {
    oxVoice.say(ASK_WHY);
  }, []);

  function start() {
    oxVoice.stop();
    setMsg(null);
    setLive("");
    setListening(true);
    stopRef.current = listen({
      onText: setLive,
      onDone: (text) => {
        setListening(false);
        if (text) {
          onReason(text);
          return;
        }
        const n = misses + 1;
        setMisses(n);
        if (n >= 2) onGiveUp();
        else setMsg("잘 못 들었어. 한 번 더 말해 줄래?");
      },
      onError: (why) => {
        setListening(false);
        if (why === "denied") setMsg("마이크를 쓸 수 없어서 이유를 고르는 걸로 할게.");
        setTimeout(onGiveUp, why === "denied" ? 1200 : 0);
      },
    });
  }

  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
      <div className="flex items-center gap-2 text-sm text-[var(--ink-soft)]">
        내 답 <OxShape kind={choice} size={26} />
      </div>
      <p className="font-display text-xl font-bold text-[var(--ink)]">왜 그렇게 생각했어?</p>
      <button
        type="button"
        aria-label={listening ? "듣는 중, 누르면 멈춰요" : "녹음 시작"}
        onClick={() => (listening ? stopRef.current?.() : start())}
        className={`flex h-28 w-28 items-center justify-center rounded-full border-4 text-5xl transition active:scale-95 ${
          listening ? "animate-pulse border-[#E0483F] bg-[rgba(224,72,63,0.2)]" : "border-[#E0483F] bg-[rgba(224,72,63,0.1)]"
        }`}
      >
        🎤
      </button>
      <p className="text-sm text-[var(--ink-soft)]">{listening ? "듣고 있어… 다 말하면 버튼을 눌러 줘" : "버튼을 누르고 말해 줘"}</p>
      {(live || reason) && <p className="w-full rounded-2xl bg-[var(--surface-soft)] px-4 py-3 text-[16px] text-[var(--ink)]">“{listening ? live : reason}”</p>}
      {msg && <p className="text-sm font-semibold text-[var(--redpen)]">{msg}</p>}
      <BigButton onClick={onCheck} disabled={busy || listening}>
        정답 확인
      </BigButton>
      <button type="button" onClick={onGiveUp} className="text-sm text-[var(--ink-faint)] hover:underline">
        말하기가 잘 안 돼요
      </button>
    </div>
  );
}

function PickView({ reasons, value, onPick, onCheck, busy }: { reasons: string[]; value: string | null; onPick: (t: string) => void; onCheck: () => void; busy: boolean }) {
  return (
    <div className="flex flex-col gap-2.5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
      <p className="mb-1 font-display text-xl font-bold text-[var(--ink)]">이유를 골라 줘</p>
      {reasons.map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => (onPick(t), oxVoice.say(t))}
          aria-pressed={value === t}
          className={`rounded-xl border px-4 py-3 text-left text-[15px] transition ${
            value === t ? "border-[var(--prime)] bg-[var(--prime-tint)] font-semibold text-[var(--ink)]" : "border-[var(--border)] text-[var(--ink)]"
          }`}
        >
          {t}
        </button>
      ))}
      <div className="mt-2">
        <BigButton onClick={onCheck} disabled={busy}>
          정답 확인
        </BigButton>
      </div>
    </div>
  );
}

function RevealView({ revealed, combo, gotStar, last, busy, onNext }: { revealed: Revealed; combo: number; gotStar: boolean; last: boolean; busy: boolean; onNext: () => void }) {
  const ok = revealed.correct;
  return (
    <div className="flex flex-col gap-3">
      <div className={`rounded-3xl p-5 text-center ${ok ? "bg-[var(--prime-tint)]" : "bg-[rgba(232,147,12,0.14)]"}`}>
        <div className="flex justify-center">
          <OxShape kind={revealed.answer} size={70} />
        </div>
        <p className={`mt-1 font-display text-2xl font-bold ${ok ? "text-[var(--prime)]" : "text-[#b86b00] dark:text-[#f3b14a]"}`}>
          {ok ? "정답이야! +1" : `정답은 ${revealed.answer === "T" ? "세모" : revealed.answer}야`}
        </p>
        <p className="mt-1 text-sm text-[var(--ink-soft)]">
          {gotStar && (ok ? "⭐ 이유 말하기 별 +1" : "괜찮아, 이유를 말해서 ⭐ 1개!")}
          {ok && combo >= 3 && ` · 🔥 ${combo}연속 정답`}
        </p>
      </div>
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
        <p className="text-[16px] leading-relaxed text-[var(--ink)]">{revealed.explain}</p>
        <button type="button" onClick={() => oxVoice.say(revealed.explain)} className="mt-3 rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm text-[var(--ink-soft)]">
          🔊 해설 듣기
        </button>
        <p className="mt-3 text-xs text-[var(--ink-faint)]">
          근거:{" "}
          <a href={revealed.source.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-[var(--prime)]">
            {revealed.source.title}
          </a>
        </p>
      </div>
      <BigButton onClick={onNext} disabled={busy}>
        {last ? "결과 보기" : "다음 문제"}
      </BigButton>
    </div>
  );
}

function EndView({ childId, done, busy, onRetry, onHome }: { childId: string; done: Done; busy: boolean; onRetry: () => void; onHome: () => void }) {
  const retry = done.mode === "retry";
  return (
    <div className="flex flex-col gap-4">
      <div className="text-center">
        <h1 className="font-display text-[28px] font-bold text-[var(--ink)]">{retry ? "다시 풀기 끝!" : "도전 끝!"}</h1>
        <p className="text-sm text-[var(--ink-soft)]">
          {done.total}문제 중 {done.correct}개 맞혔어
        </p>
      </div>
      {retry ? (
        <p className="rounded-2xl bg-[var(--surface-soft)] p-4 text-center text-sm text-[var(--ink-soft)]">다시 풀기는 연습이라 점수 기록에 남지 않아요.</p>
      ) : (
        <div className="rounded-2xl bg-[var(--surface-soft)] p-5 text-center">
          <p className="text-sm text-[var(--ink-soft)]">100점 만점에</p>
          <p className="font-display text-5xl font-bold text-[var(--ink)]">{done.score}점</p>
        </div>
      )}
      <AttendNudge childId={childId} />
      {!retry && done.wrong > 0 && (
        <BigButton onClick={onRetry} disabled={busy}>
          틀린 {done.wrong}문제 다시 풀기
        </BigButton>
      )}
      <BigButton onClick={onHome} quiet>
        처음으로
      </BigButton>
    </div>
  );
}
