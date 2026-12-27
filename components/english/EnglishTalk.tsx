"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BYE, HELLO, knownFirst, TALK_TOPICS, WORRY, type TalkOption, type TalkTopic } from "@/content/english/talks";
import { saveTalk, useEnglish } from "@/lib/english/progress";
import { sayEnglish, stopEnglish } from "@/lib/english/speech";
import type { TalkStartReply, TalkStatusReply, TalkTurnReply } from "@/lib/english/talk";
import { useActiveChild, useSyncStatus } from "@/lib/learn/sync";
import { canListen, listenShort } from "@/lib/ox/listen";
import { CARD, MAIN_BUTTON, SUB_BUTTON } from "./EnglishParts";

/** 시간이 다 된 뒤에도 하던 말을 마칠 수 있게 기다리는 초 */
const GRACE = 20;
/** 이보다 적게 남았으면 새 대화를 시작하지 않는다 */
const MIN_START = 20;
const HINTS = ["💡 그림으로 도와줘요", "💡 첫 단어 보기", "💡 문장 보기", "💡 뜻 보기"];

async function call<T>(body: object, keepalive = false): Promise<T> {
  const res = await fetch("/api/english/talk", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive });
  if (!res.ok) throw new Error(String(res.status));
  return res.status === 204 ? (null as T) : ((await res.json()) as T);
}

function Note({ children }: { children: React.ReactNode }) {
  return <div className={`flex flex-col gap-4 break-keep leading-relaxed text-[var(--ink-soft)] ${CARD}`}>{children}</div>;
}

function NeedLogin() {
  return (
    <Note>
      <p>영어 친구는 부모님이 로그인하고 아이를 고르면 만날 수 있어요.</p>
      <Link href="/login?mode=login&redirect=/english/talk" className={`text-center ${MAIN_BUTTON}`}>부모님 로그인</Link>
    </Note>
  );
}

/** AI 영어 친구: 로그인하고 아이를 골랐을 때만 쓴다. */
export function EnglishTalk() {
  const child = useActiveChild();
  const { phase } = useSyncStatus();
  if (child) return <TalkRoom key={child.id} child={child.id} />;
  if (phase === "loading") return <Note>불러오고 있어요…</Note>;
  if (phase === "signed_out") return <NeedLogin />;
  if (phase === "no_child") {
    return (
      <Note>
        <p>아이 프로필을 만들면 영어 친구를 만날 수 있어요.</p>
        <Link href="/tutor" className={`text-center ${MAIN_BUTTON}`}>아이 프로필 만들기</Link>
      </Note>
    );
  }
  return <Note>{phase === "choose" ? "영어 홈에서 누가 공부하는지 먼저 골라 주세요." : "지금은 영어 친구를 만날 수 없어요. 잠시 뒤에 다시 와 주세요."}</Note>;
}

type Blocked = "signed_out" | "not_ready" | "error";
const blockedBy = (state: string): Blocked => (state === "signed_out" || state === "not_ready" ? state : "error");

type Room = { talk: string; topic: TalkTopic; left: number };

function TalkRoom({ child }: { child: string }) {
  const state = useEnglish();
  /** 오늘 남은 초. null이면 아직 모름 */
  const [left, setLeft] = useState<number | null>(null);
  const [blocked, setBlocked] = useState<Blocked | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [starting, setStarting] = useState(false);

  const refresh = useCallback(() => {
    call<TalkStatusReply>({ action: "status", child }).then(
      (r) => {
        if (r.state === "ready") {
          setBlocked(null);
          setLeft(r.left);
        } else setBlocked(blockedBy(r.state));
      },
      () => setBlocked("error"),
    );
  }, [child]);
  useEffect(refresh, [refresh]);

  if (blocked === "signed_out") return <NeedLogin />;
  if (blocked) {
    return (
      <Note>
        <p>{blocked === "not_ready" ? "영어 친구는 준비하고 있어요. 곧 만나요!" : "지금은 영어 친구를 부르지 못했어요."}</p>
        {blocked === "error" && <button type="button" onClick={refresh} className={MAIN_BUTTON}>다시 불러 보기</button>}
      </Note>
    );
  }
  if (left === null) return <Note>영어 친구를 부르고 있어요…</Note>;
  if (room) {
    return (
      <Talk
        key={room.talk}
        child={child}
        room={room}
        mic={state.mic === 1}
        known={(w) => Boolean(state.words[w])}
        onClose={() => {
          setRoom(null);
          setLeft(null);
          refresh();
        }}
      />
    );
  }
  if (state.talk !== 1) {
    return (
      <Note>
        <h2 className="font-display text-xl font-bold text-[var(--ink)]">부모님께 여쭤봐요 🦊</h2>
        <p>영어 친구는 사람이 아니라 AI예요. 정해 둔 주제로 짧은 영어를 묻고, 아이가 대답하면 맞장구를 쳐요. 하루 5분까지 쓸 수 있어요.</p>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-[15px]">
          <li>아이가 한 말은 글자로만 AI 회사(Anthropic)에 보내 답을 만들어요. 목소리와 별명은 보내지 않아요.</li>
          <li>이름, 학교, 사는 곳은 묻지 않아요. 아이가 말해도 찾아서 가리지만, 모두 찾지는 못할 수 있어요.</li>
          <li>기본기 학교는 대화 내용을 저장하지 않아요. 아프거나 무섭다는 이야기로 보이면 그 말만 저장해서 부모님 화면에 알려 드려요.</li>
        </ul>
        <button type="button" onClick={() => saveTalk(true)} className={MAIN_BUTTON}>부모님이 동의해요 · 영어 친구 켜기</button>
        <Link href="/english" className={`text-center ${SUB_BUTTON}`}>다음에 할게요</Link>
      </Note>
    );
  }
  if (left < MIN_START) {
    return (
      <Note>
        <p className="text-center text-6xl" aria-hidden="true">🌙</p>
        <p className="text-center text-lg font-bold text-[var(--ink)]">오늘은 영어 친구와 충분히 이야기했어요. 내일 또 만나요!</p>
        <Link href="/english" className={`text-center ${MAIN_BUTTON}`}>영어 홈으로</Link>
      </Note>
    );
  }

  const start = async (topic: TalkTopic) => {
    setStarting(true);
    // 소리는 화면을 누른 때 바로 시작해야 막히지 않는다.
    sayEnglish(`${HELLO} ${topic.steps[0].q}`);
    try {
      const r = await call<TalkStartReply>({ action: "start", child, topic: topic.id });
      if (r.state !== "ready") setBlocked(blockedBy(r.state));
      else if (r.talk) setRoom({ talk: r.talk, topic, left: r.left });
      else setLeft(0);
    } catch {
      setBlocked("error");
    }
    setStarting(false);
  };
  return (
    <section className={`flex flex-col gap-4 ${CARD}`}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-xl font-bold text-[var(--ink)]">무슨 이야기를 할까요?</h2>
        <TimeLeft seconds={left} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {TALK_TOPICS.map((t) => (
          <button key={t.id} type="button" disabled={starting} onClick={() => void start(t)} className="flex flex-col items-center gap-1 rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] p-4 hover:border-[var(--prime)] disabled:opacity-50">
            <span className="text-4xl" aria-hidden="true">{t.emoji}</span>
            <span className="text-lg font-bold text-[var(--ink)]">{t.title}</span>
          </button>
        ))}
      </div>
      {state.mic !== 1 && <p className="break-keep text-[15px] text-[var(--ink-soft)]">지금은 그림을 골라서 대답해요. 말로 대답하려면 부모님이 영어 홈에서 ‘마이크로 따라 말하기’를 켜 주세요.</p>}
      <button type="button" onClick={() => saveTalk(false)} className="w-fit text-sm text-[var(--ink-soft)] underline underline-offset-2">
        영어 친구 끄기 (부모님)
      </button>
    </section>
  );
}

function TimeLeft({ seconds }: { seconds: number }) {
  return <span className="shrink-0 text-sm font-semibold text-[var(--ink-soft)]">⏳ {seconds >= 60 ? `${Math.ceil(seconds / 60)}분 남음` : "곧 끝나요"}</span>;
}

type Phase = "ask" | "listening" | "thinking" | "bye" | "worry";

/** 대화 한 번: 질문 → 아이의 대답 → 맞장구와 다음 질문. 연결이 끊겨도 미리 써 둔 말로 끝까지 간다. */
function Talk({ child, room, mic, known, onClose }: { child: string; room: Room; mic: boolean; known: (word: string) => boolean; onClose: () => void }) {
  const { topic, talk } = room;
  const [useMic, setUseMic] = useState(() => mic && canListen());
  const [step, setStep] = useState(0);
  const [react, setReact] = useState(HELLO);
  const [phase, setPhase] = useState<Phase>("ask");
  /** 0 없음, 1 그림, 2 첫 단어, 3 문장, 4 뜻. 마이크가 없으면 그림을 눌러 대답하므로 처음부터 보여 준다. */
  const [hint, setHint] = useState(useMic ? 0 : 1);
  const [ko, setKo] = useState(false);
  const [msg, setMsg] = useState("");
  const [left, setLeft] = useState(room.left);
  const cancel = useRef<(() => void) | null>(null);
  const closed = useRef(false);
  /** 화면을 떠난 뒤 늦게 온 결과를 버린다 */
  const alive = useRef(true);

  const q = topic.steps[step];
  const options = knownFirst(q.options, known);
  const over = phase === "bye" || phase === "worry";

  /** 쓴 시간을 서버에 남긴다. 한 번만 보낸다. */
  const close = useCallback(() => {
    if (closed.current) return;
    closed.current = true;
    call({ action: "end", child, topic: topic.id, talk }, true).catch(() => {});
  }, [child, topic.id, talk]);

  useEffect(() => {
    alive.current = true;
    // 개발 모드의 두 번 실행이 대화를 바로 닫지 않게, 정말 떠났는지 잠깐 뒤에 본다.
    return () => {
      alive.current = false;
      cancel.current?.();
      stopEnglish();
      setTimeout(() => {
        if (!alive.current) close();
      }, 0);
    };
  }, [close]);

  const bye = useCallback(
    (line: string) => {
      setReact(line);
      setPhase("bye");
      sayEnglish([line, BYE.en].filter(Boolean).join(" "));
      close();
    },
    [close],
  );

  // 남은 시간. 다 되어도 듣거나 답하는 중이면 기다리고, 조금 더 기다려도 대답이 없으면 인사한다.
  useEffect(() => {
    if (over) return;
    const t = setInterval(() => setLeft((n) => n - 1), 1000);
    return () => clearInterval(t);
  }, [over]);
  useEffect(() => {
    if (phase !== "ask" || left > -GRACE) return;
    const t = setTimeout(() => bye(""), 0);
    return () => clearTimeout(t);
  }, [phase, left, bye]);

  const ask = (line: string, n: number) => {
    setReact(line);
    setStep(n);
    setPhase("ask");
    setHint(useMic ? 0 : 1);
    setKo(false);
    setMsg("");
    sayEnglish(`${line} ${topic.steps[n].q}`);
  };

  const send = async (text: string) => {
    setPhase("thinking");
    setMsg("");
    let r: TalkTurnReply | null = null;
    try {
      r = await call<TalkTurnReply>({ action: "turn", child, topic: topic.id, talk, step, text });
    } catch {
      // 인터넷이 끊겨도 미리 써 둔 말로 이어 간다. 시간은 이 화면에서 센 것으로 끝낸다.
    }
    if (!alive.current) return;
    if (r?.state === "ready" && r.worry) {
      setPhase("worry");
      sayEnglish(WORRY.en);
      return close();
    }
    const line = r?.state === "ready" ? r.react : q.react;
    if (r?.state === "ready") setLeft(r.left);
    if ((r?.state === "ready" ? r.over : left <= 0) || step + 1 >= topic.steps.length) return bye(line);
    ask(line, step + 1);
  };

  const listen = () => {
    stopEnglish();
    setMsg("");
    setPhase("listening");
    cancel.current = listenShort(
      "en-US",
      (heard) => {
        cancel.current = null;
        if (heard[0]) return void send(heard[0]);
        setPhase("ask");
        setHint((h) => Math.min(4, h + 1));
        setMsg("잘 못 들었어요. 한 번 더 말해 볼까요?");
      },
      () => {
        cancel.current = null;
        setPhase("ask");
        setUseMic(false);
        setHint((h) => Math.max(1, h));
        setMsg("지금은 말을 알아듣지 못해요. 그림을 골라서 대답해요!");
      },
    );
  };
  const choose = (o: TalkOption) => {
    sayEnglish(o.full);
    void send(o.full);
  };

  if (phase === "worry") {
    return (
      <Note>
        <Bubble line={WORRY.en} />
        <p className="text-lg font-bold text-[var(--ink)]">{WORRY.ko}</p>
        <button type="button" onClick={onClose} className={MAIN_BUTTON}>알겠어요</button>
      </Note>
    );
  }
  if (phase === "bye") {
    return (
      <Note>
        <Bubble line={[react, BYE.en].filter(Boolean).join(" ")} />
        <p className="text-center text-lg font-bold text-[var(--ink)]">{BYE.ko}</p>
        <button type="button" onClick={onClose} className={MAIN_BUTTON}>다른 이야기 하기</button>
        <Link href="/english" className={`text-center ${SUB_BUTTON}`}>영어 홈으로</Link>
      </Note>
    );
  }

  const busy = phase !== "ask";
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between text-sm font-semibold text-[var(--ink-soft)]">
        <span>
          {topic.emoji} {topic.title} · {step + 1} / {topic.steps.length}
        </span>
        <TimeLeft seconds={left} />
      </div>
      <div className={`flex flex-col gap-4 ${CARD}`}>
        <Bubble line={react} question={q.q} />
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" disabled={busy} onClick={() => sayEnglish(`${react} ${q.q}`)} className={SUB_BUTTON}>🔊 다시 듣기</button>
          <button type="button" disabled={busy} onClick={() => sayEnglish(q.q, true)} className={SUB_BUTTON}>🐢 느리게</button>
          <button type="button" disabled={ko} onClick={() => setKo(true)} className={SUB_BUTTON}>질문 뜻 보기</button>
        </div>
        {ko && <p className="break-keep text-center text-[17px] text-[var(--ink-soft)]">{q.ko}</p>}
      </div>

      {hint > 0 && (
        <div className="grid gap-2.5" aria-label="이렇게 대답할 수 있어요">
          {options.map((o) => (
            <button key={o.full} type="button" disabled={busy} onClick={() => choose(o)} className="flex items-center gap-4 rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-left hover:border-[var(--prime)] disabled:opacity-60">
              <span className="text-4xl" role="img" aria-label={o.ko}>{o.pic}</span>
              <span className="flex flex-col">
                {hint >= 2 && (
                  <span lang="en" className="text-xl font-bold text-[var(--ink)]">
                    {hint >= 3 ? o.full : `${o.first} …`}
                  </span>
                )}
                {hint >= 4 && <span className="text-[15px] text-[var(--ink-soft)]">{o.ko}</span>}
              </span>
            </button>
          ))}
        </div>
      )}

      <p role="status" className="min-h-7 break-keep text-center text-lg font-bold text-[var(--ink)]">
        {phase === "listening" ? "듣고 있어요…" : phase === "thinking" ? "영어 친구가 생각하고 있어요…" : msg || (useMic ? "버튼을 누르고 영어로 대답해요" : "그림을 골라서 대답하고, 큰 소리로 따라 말해요")}
      </p>
      {useMic && (
        <button
          type="button"
          disabled={busy}
          onClick={listen}
          aria-label="마이크 켜고 대답하기"
          className={`mx-auto flex size-20 items-center justify-center rounded-full text-4xl text-white disabled:opacity-60 ${phase === "listening" ? "animate-pulse bg-[#E0483F]" : "bg-[var(--prime)]"}`}
        >
          🎤
        </button>
      )}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {hint < 4 && (
          <button type="button" disabled={busy} onClick={() => setHint(hint + 1)} className={SUB_BUTTON}>
            {HINTS[hint]}
          </button>
        )}
        <button type="button" disabled={busy} onClick={() => bye("")} className="px-3 py-2 text-sm font-semibold text-[var(--ink-soft)] underline underline-offset-2">
          그만하기
        </button>
      </div>
    </div>
  );
}

function Bubble({ line, question }: { line: string; question?: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="text-5xl" aria-hidden="true">🦊</span>
      <p lang="en" aria-live="polite" className="flex-1 rounded-2xl rounded-tl-sm bg-[var(--prime-tint)] p-4 text-xl leading-snug text-[var(--ink)]">
        {line} {question && <b className="mt-1 block text-2xl">{question}</b>}
      </p>
    </div>
  );
}
