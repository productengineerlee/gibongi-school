"use client";

import { useEffect, useRef, useState } from "react";
import type { EnglishWord } from "@/content/english/words";
import { judgeSentence, judgeWord } from "@/lib/english/judge";
import { stopEnglish } from "@/lib/english/speech";
import { canListen, listenShort } from "@/lib/ox/listen";
import { playCorrect } from "@/lib/sound";
import { MAIN_BUTTON, SUB_BUTTON } from "./EnglishParts";

const TRIES = 2;
/** 마이크를 거절했거나 쓸 수 없으면 화면을 새로 열 때까지 다시 켜지 않는다. */
let micBlocked = false;

/**
 * 따라 말하기. 마이크를 쓰지 않거나 못 쓰면 스스로 말하고 넘어간다.
 * 두 번 해도 안 되면 칭찬하고 넘어간다. 알아들은 글자는 보여 주지 않는다 (엉뚱한 말로 적힐 수 있다).
 */
export function SayIt({ word, sentence = false, mic, onNext }: { word: EnglishWord; sentence?: boolean; mic: boolean; onNext: () => void }) {
  const [useMic, setUseMic] = useState(() => mic && !micBlocked && canListen());
  const [listening, setListening] = useState(false);
  const [msg, setMsg] = useState("");
  const [misses, setMisses] = useState(0);
  const [over, setOver] = useState(false);
  const cancel = useRef<(() => void) | null>(null);

  useEffect(() => () => cancel.current?.(), []);

  const start = () => {
    stopEnglish();
    setMsg("");
    setListening(true);
    cancel.current = listenShort(
      "en-US",
      (heard) => {
        setListening(false);
        const result = sentence ? judgeSentence(heard, word) : judgeWord(heard, word);
        if (result === "good") {
          playCorrect();
          setMsg("잘했어요! 🎉");
          setOver(true);
          return;
        }
        const n = misses + 1;
        setMisses(n);
        if (n >= TRIES) {
          setMsg("열심히 말했어요! 👏");
          setOver(true);
        } else setMsg(result === "near" ? "거의 다 됐어요. 한 번 더 해 볼까요?" : "다시 들어 보고 한 번 더 말해 볼까요?");
      },
      (why) => {
        setListening(false);
        micBlocked = true;
        setUseMic(false);
        setMsg(why === "denied" ? "마이크를 쓸 수 없어요. 듣고 큰 소리로 따라 말해요!" : "지금은 말을 알아듣지 못해요. 듣고 큰 소리로 따라 말해요!");
      },
    );
  };
  const next = () => {
    cancel.current?.();
    stopEnglish();
    onNext();
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <p role="status" className="min-h-7 break-keep text-center text-lg font-bold text-[var(--ink)]">
        {listening ? "듣고 있어요…" : msg || (useMic ? "버튼을 누르고 따라 말해요" : "듣고 큰 소리로 따라 말해요")}
      </p>
      {useMic && !over && (
        <button
          type="button"
          disabled={listening}
          onClick={start}
          aria-label="마이크 켜고 말하기"
          className={`flex size-20 items-center justify-center rounded-full text-4xl text-white ${listening ? "animate-pulse bg-[#E0483F]" : "bg-[var(--prime)]"}`}
        >
          🎤
        </button>
      )}
      {useMic && !over ? (
        <button type="button" onClick={next} className="px-3 py-2 text-sm font-semibold text-[var(--ink-soft)] underline underline-offset-2">
          넘어가기
        </button>
      ) : (
        <div className="flex w-full gap-2">
          {useMic && (
            <button type="button" onClick={() => (setOver(false), setMisses(0), setMsg(""))} className={SUB_BUTTON}>
              또 말하기
            </button>
          )}
          <button type="button" onClick={next} className={`flex-1 ${MAIN_BUTTON}`}>
            {useMic ? "다음 →" : "말했어요 →"}
          </button>
        </div>
      )}
    </div>
  );
}
