"use client";

import { useEffect, useRef, useState } from "react";
import { CARD, MAIN_BUTTON, SUB_BUTTON } from "@/components/english/EnglishParts";
import type { Ask } from "@/content/science/types";
import { canListen, listen } from "@/lib/ox/listen";
import { joinPick, THINK_MAX, tidy, UNSURE, type Thought } from "@/lib/science/think";

const BOX = "w-full rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-[17px] leading-relaxed text-[var(--ink)] focus:border-[var(--prime)] focus:outline-none";

/** 생각 말하기: 말하면 글자로 적히고 고칠 수 있다. 말하기 어려우면 보기를 고르고 내 말을 보탠다. 채점하지 않는다. */
export function ThinkStep({ ask, mic, onDone }: { ask: Ask; mic: boolean; onDone: (t: Thought) => void }) {
  const canTalk = mic && canListen();
  const [talking, setTalking] = useState(canTalk);
  const [listening, setListening] = useState(false);
  const [live, setLive] = useState("");
  const [said, setSaid] = useState("");
  const [misses, setMisses] = useState(0);
  const [msg, setMsg] = useState("");
  const [pick, setPick] = useState<string | null>(null);
  const [own, setOwn] = useState("");
  const stopRef = useRef<(() => void) | null>(null);
  /** 화면을 떠났거나 고르기로 바꾼 뒤에 늦게 온 말은 버린다 */
  const turn = useRef(0);

  useEffect(
    () => () => {
      turn.current++;
      stopRef.current?.();
    },
    [],
  );

  const toPick = (why = "") => {
    turn.current++;
    stopRef.current?.();
    setListening(false);
    setTalking(false);
    setMsg(why);
  };

  function start() {
    const mine = ++turn.current;
    const now = () => turn.current === mine;
    setMsg("");
    setLive("");
    setListening(true);
    stopRef.current = listen({
      onText: (t) => now() && setLive(t),
      onDone: (t) => {
        if (!now()) return;
        setListening(false);
        const text = tidy(t);
        if (text) {
          setMisses(0);
          return setSaid(text);
        }
        if (misses >= 1) return toPick("잘 안 들려서 고르기로 바꿨어요.");
        setMisses(misses + 1);
        setMsg("잘 못 들었어요. 한 번 더 말해 줄래요?");
      },
      onError: (why) => now() && toPick(why === "denied" ? "마이크를 쓸 수 없어서 고르기로 바꿨어요." : "말하기가 잘 안 돼서 고르기로 바꿨어요."),
    });
  }

  const thought: Thought | null = talking ? (tidy(said) ? { how: 1, text: tidy(said) } : null) : pick ? { how: 2, text: joinPick(pick, own) } : null;

  return (
    <div className={`flex flex-col gap-4 ${CARD}`}>
      {ask.scene && <p className="whitespace-pre-line break-keep rounded-2xl bg-[var(--surface-soft)] p-4 text-[17px] leading-relaxed text-[var(--ink)]">{ask.scene}</p>}
      <h2 className="font-display break-keep text-2xl font-bold leading-snug text-[var(--ink)]">{ask.ask}</h2>
      {msg && <p role="status" className="break-keep text-[15px] font-semibold text-[var(--ink-soft)]">{msg}</p>}

      {talking ? (
        <>
          <p className="break-keep text-[17px] leading-relaxed text-[var(--ink-soft)]">💬 이렇게 시작해 봐요: “{ask.starter}”</p>
          <button
            type="button"
            aria-label={listening ? "듣는 중이에요. 다 말했으면 눌러요" : "누르고 말하기"}
            onClick={() => (listening ? stopRef.current?.() : start())}
            className={`mx-auto flex h-28 w-28 items-center justify-center rounded-full border-4 border-[#E0483F] text-5xl active:scale-95 ${listening ? "animate-pulse bg-[rgba(224,72,63,0.2)]" : "bg-[rgba(224,72,63,0.1)]"}`}
          >
            🎤
          </button>
          <p className="text-center text-[15px] text-[var(--ink-soft)]">{listening ? "듣고 있어요… 다 말하면 눌러요" : said ? "누르면 처음부터 다시 말해요" : "누르고 말해 봐요"}</p>
          {listening
            ? live && <p className="break-keep rounded-2xl bg-[var(--surface-soft)] px-4 py-3 text-[17px] text-[var(--ink)]">“{live}”</p>
            : said && (
                <label className="flex flex-col gap-1.5 text-[15px] text-[var(--ink-soft)]">
                  잘못 적혔으면 고쳐도 돼요
                  <textarea value={said} maxLength={THINK_MAX} rows={3} onChange={(e) => setSaid(e.target.value)} className={BOX} />
                </label>
              )}
        </>
      ) : (
        <>
          <div role="group" aria-label="생각 고르기" className="flex flex-col gap-2">
            {[...ask.picks, UNSURE].map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={pick === t}
                onClick={() => setPick(t)}
                className={`min-h-12 break-keep rounded-xl border-2 px-4 py-3 text-left text-[17px] text-[var(--ink)] ${pick === t ? "border-[var(--prime)] bg-[var(--prime-tint)] font-semibold" : "border-[var(--border)]"}`}
              >
                {t}
              </button>
            ))}
          </div>
          {pick && (
            <label className="flex flex-col gap-1.5 text-[15px] text-[var(--ink-soft)]">
              내 말로 더 쓰고 싶으면 써요 (안 써도 돼요)
              <textarea value={own} maxLength={Math.max(0, THINK_MAX - [...pick].length - 2)} rows={2} placeholder={ask.starter} onChange={(e) => setOwn(e.target.value)} className={BOX} />
            </label>
          )}
        </>
      )}

      <button type="button" disabled={listening || !thought} onClick={() => thought && onDone(thought)} className={MAIN_BUTTON}>다음</button>
      {talking ? (
        <button type="button" onClick={() => toPick()} className={SUB_BUTTON}>말하기가 어려워요 · 고를래요</button>
      ) : (
        canTalk && (
          <button type="button" onClick={() => (setMsg(""), setMisses(0), setTalking(true))} className={SUB_BUTTON}>🎤 말로 할래요</button>
        )
      )}
    </div>
  );
}
