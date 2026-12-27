"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AttendNudge } from "@/components/attend/AttendNudge";
import { answerOx, finishOxRound, startOxRound, spendOxCoupon, type OxFinish, type OxReveal } from "@/app/ox/actions";
import { multLabel, nextReward, OX_REWARDS, OX_SIZES, type OxChoice } from "@/lib/ox/game";
import { canListen, listen } from "@/lib/ox/listen";
import { speak, stopSpeaking } from "@/lib/hanja/speech";
import type { OxClientQuestion } from "@/lib/ox/store";
import { OX_COLOR, OxShape } from "./OxShapes";

type Phase = "start" | "q" | "why" | "pick" | "reveal" | "end";
type Round = { roundId: string; mode: "normal" | "retry"; questions: OxClientQuestion[] };
type Done = Extract<OxFinish, { ok: true }>;
type Revealed = Extract<OxReveal, { ok: true }>;

const CHOICE_WORD: Record<OxChoice, string> = { O: "오", X: "엑스", T: "세모" };

/** O,X 퀴즈 놀이: 시작 → (답 고르기 → 이유 말하기/고르기 → 정답 확인) × n → 결과 */
export function OxGame({ childId, name, initialBalance, hasPin }: { childId: string; name: string; initialBalance: number; hasPin: boolean }) {
  const [phase, setPhase] = useState<Phase>("start");
  const [balance, setBalance] = useState(initialBalance);
  const [round, setRound] = useState<Round | null>(null);
  const [idx, setIdx] = useState(0);
  const [choice, setChoice] = useState<OxChoice | null>(null);
  const [reason, setReason] = useState<{ text: string; kind: "voice" | "choice" } | null>(null);
  const [revealed, setRevealed] = useState<Revealed | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [stats, setStats] = useState({ correct: 0, stars: 0, combo: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coupon, setCoupon] = useState<(typeof OX_REWARDS)[number] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const q = round?.questions[idx] ?? null;
  const total = round?.questions.length ?? 0;

  useEffect(() => () => stopSpeaking(), []);

  // 새 문제가 나오면 소리로 읽어 준다
  useEffect(() => {
    if (phase === "q" && q) speak(q.statement);
  }, [phase, q]);

  async function begin(size: number, retryOf?: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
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
    speak(`${r.correct ? "정답이야!" : `정답은 ${CHOICE_WORD[r.answer]}야.`} ${r.explain}`);
  }

  async function next() {
    stopSpeaking();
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
    setBalance(r.balance);
    setPhase("end");
    speak(r.mode === "retry" ? `다시 풀기 끝! ${r.total}문제 중에 ${r.correct}개 맞혔어.` : `도전 끝! ${r.score}점이야.`);
  }

  function home() {
    stopSpeaking();
    setPhase("start");
    setRound(null);
    setError(null);
  }

  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-4 px-4 sm:px-6 pb-20 pt-6">
      {phase === "start" && (
        <StartView name={name} balance={balance} busy={busy} notice={notice} onBegin={(n) => begin(n)} onCoupon={(r) => setCoupon(r)} />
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
                  stopSpeaking();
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
        <EndView childId={childId} done={done} busy={busy} onRetry={() => begin(done.wrong, done.roundId)} onHome={home} onCoupon={(key) => setCoupon(OX_REWARDS.find((r) => r.key === key) ?? null)} />
      )}

      {phase === "start" && error && <p className="text-center text-sm font-semibold text-[var(--redpen)]">{error}</p>}
      {phase === "end" && error && <p className="text-center text-sm font-semibold text-[var(--redpen)]">{error}</p>}

      {coupon && (
        <CouponPad
          reward={coupon}
          hasPin={hasPin}
          balance={balance}
          onClose={() => setCoupon(null)}
          onUse={async (pin) => {
            const r = await spendOxCoupon(childId, coupon.key, pin);
            if (!r.ok) return r.error;
            setBalance(r.balance);
            setCoupon(null);
            setNotice(`쿠폰을 썼어요: ${r.label}`);
            setPhase("start");
            return null;
          }}
        />
      )}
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

/** 초등영어의 보상 링크(#rewards)로 들어왔는지 */
function subscribeHash(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}
const atRewards = () => window.location.hash === "#rewards";

function StartView({
  name,
  balance,
  busy,
  notice,
  onBegin,
  onCoupon,
}: {
  name: string;
  balance: number;
  busy: boolean;
  notice: string | null;
  onBegin: (size: number) => void;
  onCoupon: (r: (typeof OX_REWARDS)[number]) => void;
}) {
  // 보상을 보러 왔으면 보상 지도를 문제 고르기보다 먼저 보여 준다.
  const rewardsFirst = useSyncExternalStore(subscribeHash, atRewards, () => false);
  const goal = nextReward(balance);
  const ready = OX_REWARDS.filter((r) => r.cost <= balance);
  const rewards = (
    <section id="rewards" className="scroll-mt-28 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
      <p className="text-sm font-bold text-[var(--ink)]">보상 지도 · 지금 {balance}점</p>
      <RewardMap balance={balance} />
      <p className="mt-3 text-sm text-[var(--ink-soft)]">
        {goal ? `${goal.label}까지 ${goal.cost - balance}점 남았어!` : "모든 보상을 받을 수 있어! 아껴 둘 수도 있어."}
      </p>
      {ready.length > 0 && (
        <div className="mt-4 flex flex-col gap-2">
          {ready.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => onCoupon(r)}
              className="flex items-center justify-between rounded-xl bg-[rgba(232,147,12,0.14)] px-4 py-3 text-left text-sm font-semibold text-[#9a5a00] dark:text-[#f3b14a]"
            >
              <span>🎟 {r.label}</span>
              <span>{r.cost}점 쓰기</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );

  return (
    <>
      <div>
        <h1 className="font-display text-[26px] font-bold text-[var(--ink)]">O,X 퀴즈 도전!</h1>
        <p className="text-sm text-[var(--ink-soft)]">{name}, 몇 문제에 도전할까?</p>
      </div>
      {notice && <p className="rounded-xl bg-[var(--prime-tint)] px-4 py-3 text-sm font-semibold text-[var(--prime)]">{notice}</p>}
      {rewardsFirst && rewards}
      <div className="flex flex-col gap-2.5">
        {OX_SIZES.map((s) => (
          <button
            key={s.size}
            type="button"
            disabled={busy}
            onClick={() => onBegin(s.size)}
            className="flex h-16 items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 shadow-[var(--shadow)] transition hover:border-[var(--prime)] active:scale-[0.98] disabled:opacity-60"
          >
            <span className="font-display text-xl font-bold text-[var(--ink)]">{s.size}문제</span>
            <span className="rounded-full bg-[var(--prime-tint)] px-3 py-1 text-sm font-semibold text-[var(--prime)]">보너스 {multLabel(s.mult)}</span>
          </button>
        ))}
      </div>

      {!rewardsFirst && rewards}
      <p className="text-center text-xs text-[var(--ink-faint)]">1문제 1점, 100점 만점으로 바꾼 뒤 보너스를 곱해 쌓여요</p>
    </>
  );
}

function RewardMap({ balance }: { balance: number }) {
  const max = OX_REWARDS[OX_REWARDS.length - 1].cost;
  const pct = (v: number) => Math.min(100, Math.max(0, (v / max) * 100));
  return (
    <div className="relative mx-3 mt-4 h-16">
      <div className="absolute left-0 right-0 top-7 h-2.5 rounded-full bg-[var(--surface-soft)]" />
      <div className="absolute left-0 top-7 h-2.5 rounded-full bg-[var(--prime)]" style={{ width: `${pct(balance)}%` }} />
      {OX_REWARDS.map((r) => (
        <div key={r.key} className="absolute top-3.5 flex -translate-x-1/2 flex-col items-center" style={{ left: `${pct(r.cost)}%` }}>
          <span className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg ${balance >= r.cost ? "bg-[rgba(232,147,12,0.3)]" : "bg-[rgba(232,147,12,0.12)]"}`}>🎁</span>
          <span className="mt-0.5 text-[11px] font-semibold text-[var(--ink-faint)]">{r.cost}</span>
        </div>
      ))}
      <span className="absolute -top-1 -translate-x-1/2 text-xl" style={{ left: `${pct(balance)}%` }} aria-hidden="true">
        🐾
      </span>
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
      {q.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={q.image} alt="" className="mx-auto w-full max-w-[480px] rounded-2xl" />
      ) : (
        <div className="flex h-36 items-center justify-center rounded-2xl bg-[rgba(232,147,12,0.12)]">
          <span className="font-display text-5xl font-bold text-[#c27a06]">Q{number}</span>
        </div>
      )}
      <p className="mt-4 font-display text-[21px] font-bold leading-snug text-[var(--ink)]">{q.statement}</p>
      <button type="button" onClick={() => speak(q.statement)} className="mt-2 rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm text-[var(--ink-soft)]">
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
    speak("왜 그렇게 생각했어? 버튼을 누르고 말해 줘.");
  }, []);

  function start() {
    stopSpeaking();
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
          onClick={() => (onPick(t), speak(t))}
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
        <button type="button" onClick={() => speak(revealed.explain)} className="mt-3 rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm text-[var(--ink-soft)]">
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

function EndView({ childId, done, busy, onRetry, onHome, onCoupon }: { childId: string; done: Done; busy: boolean; onRetry: () => void; onHome: () => void; onCoupon: (key: string) => void }) {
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
        <p className="rounded-2xl bg-[var(--surface-soft)] p-4 text-center text-sm text-[var(--ink-soft)]">다시 풀기는 연습이라 점수는 쌓이지 않아요. 지금 {done.balance}점이에요.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[var(--surface-soft)] p-4">
            <p className="text-xs text-[var(--ink-soft)]">이번 점수</p>
            <p className="font-display text-3xl font-bold text-[var(--ink)]">{done.score}점</p>
          </div>
          <div className="rounded-2xl bg-[var(--surface-soft)] p-4">
            <p className="text-xs text-[var(--ink-soft)]">누적 (+{done.added})</p>
            <p className="font-display text-3xl font-bold text-[var(--ink)]">{done.balance}점</p>
          </div>
        </div>
      )}
      {done.reached.map((r) => (
        <button key={r.key} type="button" onClick={() => onCoupon(r.key)} className="rounded-2xl bg-[rgba(232,147,12,0.16)] p-4 text-center text-[#7a4700] dark:text-[#f3b14a]">
          <span className="text-3xl">🎟</span>
          <p className="font-bold">쿠폰 받았다! {r.label}</p>
          <p className="text-xs">쓸 때는 부모님 확인이 필요해 · {r.cost}점</p>
        </button>
      ))}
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

function CouponPad({
  reward,
  hasPin,
  balance,
  onClose,
  onUse,
}: {
  reward: (typeof OX_REWARDS)[number];
  hasPin: boolean;
  balance: number;
  onClose: () => void;
  onUse: (pin: string) => Promise<string | null>;
}) {
  const [pin, setPin] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function press(d: string) {
    if (busy) return;
    const p = (pin + d).slice(0, 4);
    setPin(p);
    setErr(null);
    if (p.length === 4) {
      setBusy(true);
      const e = await onUse(p);
      setBusy(false);
      if (e) {
        setErr(e);
        setPin("");
      }
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true" aria-label="쿠폰 쓰기">
      <div className="w-full max-w-[340px] rounded-3xl bg-[var(--surface)] p-6 shadow-[var(--shadow)]">
        <p className="text-center font-display text-lg font-bold text-[var(--ink)]">🎟 {reward.label}</p>
        <p className="mt-1 text-center text-sm text-[var(--ink-soft)]">
          {reward.cost}점을 써요 (남는 점수 {balance - reward.cost}점)
        </p>
        {hasPin ? (
          <>
            <p className="mt-4 text-center text-sm font-semibold text-[var(--ink)]">부모님 PIN 4자리</p>
            <div className="mt-2 flex justify-center gap-3" aria-live="polite">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={`h-4 w-4 rounded-full ${i < pin.length ? "bg-[var(--ink)]" : "bg-[var(--surface-soft)]"}`} />
              ))}
            </div>
            {err && <p className="mt-2 text-center text-sm font-semibold text-[var(--redpen)]">{err}</p>}
            <div className="mt-4 grid grid-cols-3 gap-2">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "←"].map((d, i) =>
                d === "" ? (
                  <span key={i} />
                ) : (
                  <button
                    key={i}
                    type="button"
                    disabled={busy}
                    onClick={() => (d === "←" ? setPin(pin.slice(0, -1)) : press(d))}
                    className="h-14 rounded-xl border border-[var(--border)] text-xl font-bold text-[var(--ink)] active:scale-95"
                  >
                    {d}
                  </button>
                ),
              )}
            </div>
          </>
        ) : (
          <p className="mt-4 rounded-xl bg-[var(--surface-soft)] p-3 text-sm text-[var(--ink-soft)]">
            부모님이 아직 PIN을 정하지 않았어요.{" "}
            <Link href="/ox/parent" className="font-semibold text-[var(--composite)] underline">
              부모님 화면
            </Link>
            에서 정해 주세요.
          </p>
        )}
        <button type="button" onClick={onClose} className="mt-4 w-full rounded-xl py-2 text-sm text-[var(--ink-faint)] hover:underline">
          닫기
        </button>
      </div>
    </div>
  );
}
