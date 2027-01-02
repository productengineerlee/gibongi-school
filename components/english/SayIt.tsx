"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { EnglishWord } from "@/content/english/words";
import { logSay } from "@/lib/english/activity";
import { judgeSentence, judgeWord } from "@/lib/english/judge";
import { canRecord, canRecordWhileListening, startRecording, type Recording } from "@/lib/english/record";
import { isRead } from "@/lib/english/plan";
import { playClip, stopEnglish } from "@/lib/english/speech";
import { canListen, listenShort } from "@/lib/ox/listen";
import { playCorrect } from "@/lib/sound";
import { MAIN_BUTTON, SUB_BUTTON } from "./EnglishParts";

/** 말하기 칸 안의 작은 버튼. 좁은 휴대폰에서도 한 줄에 들어간다 */
const SMALL = `w-full break-keep !px-2 ${SUB_BUTTON}`;

const TRIES = 2;
/** 따로 녹음할 때 저절로 멈추는 시간 */
const RECORD_MS = { word: 4000, sentence: 7000 };
/** 마이크를 거절했거나 쓸 수 없으면 화면을 새로 열 때까지 다시 켜지 않는다. */
let micBlocked = false;
/** 그중 마이크 권한을 거절한 경우: 녹음도 할 수 없다. */
let micDenied = false;

/**
 * 따라 말하기. 마이크를 쓰지 않거나 못 쓰면 스스로 말하고 넘어간다.
 * 말한 것은 녹음해서 바로 들어 볼 수 있다. PC에서는 말할 때 함께, 휴대폰에서는 버튼을 따로 눌러 녹음한다 (lib/english/record.ts).
 * 두 번 해도 안 되면 칭찬하고 넘어간다. 알아들은 글자는 보여 주지 않는다 (엉뚱한 말로 적힐 수 있다).
 */
export function SayIt({ word, sentence = false, mic, onNext }: { word: EnglishWord; sentence?: boolean; mic: boolean; onNext: () => void }) {
  const [useMic, setUseMic] = useState(() => mic && !micBlocked && canListen());
  const [listening, setListening] = useState(false);
  const [msg, setMsg] = useState("");
  const [misses, setMisses] = useState(0);
  const [over, setOver] = useState(false);
  const [canRec, setCanRec] = useState(() => mic && !micDenied && canRecord());
  const [together] = useState(canRecordWhileListening);
  const [recording, setRecording] = useState(false);
  const [clip, setClip] = useState<string | null>(null);
  const cancel = useRef<(() => void) | null>(null);
  const recorder = useRef<Recording | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** 말하기·녹음을 새로 시작하거나 카드를 떠나면 바뀐다. 늦게 온 결과를 버리는 데 쓴다. */
  const turn = useRef(0);

  /** 말하기 기록: 카드마다 한 번, 맞고 틀림과 관계없이 */
  const said = () => logSay(`${isRead(word) ? (sentence ? "t" : "r") : sentence ? "s" : "w"}:${word.id}`);

  const quit = useCallback(() => {
    turn.current++;
    clearTimeout(timer.current);
    cancel.current?.();
    recorder.current?.cancel();
    recorder.current = null;
  }, []);
  useEffect(() => quit, [quit]);
  useEffect(() => () => void (clip && URL.revokeObjectURL(clip)), [clip]);

  /** 녹음을 마치고 들을 수 있게 둔다. */
  const keepClip = async (play: boolean) => {
    const rec = recorder.current;
    if (!rec) return;
    recorder.current = null;
    clearTimeout(timer.current);
    const now = turn.current;
    const blob = await rec.stop();
    if (now !== turn.current) return;
    setRecording(false);
    if (!blob) return;
    said();
    const url = URL.createObjectURL(blob);
    setClip(url);
    if (play) playClip(url);
  };

  /** 휴대폰: 녹음만 따로 한다. 마치면 바로 들려준다. */
  const record = async () => {
    stopEnglish();
    quit();
    const now = turn.current;
    setClip(null);
    setRecording(true);
    try {
      const rec = await startRecording();
      if (now !== turn.current) return rec.cancel();
      recorder.current = rec;
      timer.current = setTimeout(() => void keepClip(true), sentence ? RECORD_MS.sentence : RECORD_MS.word);
    } catch (e) {
      if (now !== turn.current) return;
      setRecording(false);
      setCanRec(false);
      micDenied = e instanceof DOMException && e.name === "NotAllowedError";
      setMsg("녹음을 할 수 없어요. 듣고 큰 소리로 따라 말해요!");
    }
  };

  const start = async () => {
    stopEnglish();
    quit();
    const now = turn.current;
    setMsg("");
    setClip(null);
    setListening(true);
    if (together && canRec) {
      // 녹음을 못 해도 말하기는 그대로 한다.
      const rec = await startRecording().catch(() => null);
      if (now !== turn.current) return rec?.cancel();
      recorder.current = rec;
    }
    cancel.current = listenShort(
      "en-US",
      (heard) => {
        setListening(false);
        said();
        void keepClip(false);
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
        recorder.current?.cancel();
        recorder.current = null;
        micBlocked = true;
        if (why === "denied") {
          micDenied = true;
          setCanRec(false);
        }
        setUseMic(false);
        setMsg(why === "denied" ? "마이크를 쓸 수 없어요. 듣고 큰 소리로 따라 말해요!" : "지금은 말을 알아듣지 못해요. 듣고 큰 소리로 따라 말해요!");
      },
    );
  };
  const next = () => {
    quit();
    stopEnglish();
    onNext();
  };

  const status = recording ? "녹음하고 있어요…" : listening ? "듣고 있어요…" : msg || (useMic ? "버튼을 누르고 따라 말해요" : "듣고 큰 소리로 따라 말해요");
  const hasClip = clip !== null && !listening && !recording;
  const canRecordAlone = canRec && !listening && !(together && useMic);
  const again = useMic && over;
  /** 다시 해 보는 버튼이 두 개 이상이면 두 칸으로 나란히 놓는다. */
  const pair = [hasClip, canRecordAlone, again].filter(Boolean).length > 1;

  return (
    <div className="mx-auto flex w-full max-w-[360px] flex-col items-center gap-3">
      <div className={`flex w-full flex-col items-center gap-3 rounded-2xl p-4 ${again ? "bg-[var(--prime-tint)]" : "bg-[var(--surface-soft)]"}`}>
        <p role="status" className={`min-h-7 break-keep text-center font-bold text-[var(--ink)] ${again ? "text-xl" : "text-lg"}`}>
          {status}
        </p>
        {useMic && !over && (
          <button
            type="button"
            disabled={listening || recording}
            onClick={start}
            aria-label="마이크 켜고 말하기"
            className={`flex size-20 items-center justify-center rounded-full text-4xl text-white shadow-[var(--shadow)] ${listening ? "animate-pulse bg-[#E0483F]" : "bg-[var(--prime)]"}`}
          >
            🎤
          </button>
        )}
        <div className={`grid w-full gap-2 empty:hidden ${pair ? "grid-cols-2 [&>:last-child:nth-child(odd)]:col-span-2" : ""}`}>
          {hasClip && (
            <button type="button" onClick={() => playClip(clip)} className={SMALL}>
              ▶️ 내 목소리
            </button>
          )}
          {canRecordAlone && (
            <button type="button" onClick={() => void (recording ? keepClip(true) : record())} className={`${SMALL} ${recording ? "animate-pulse" : ""}`}>
              {recording ? "⏹️ 다 말했어요" : clip ? "⏺️ 다시 녹음" : "⏺️ 녹음하기"}
            </button>
          )}
          {again && (
            <button type="button" onClick={() => (setOver(false), setMisses(0), setMsg(""))} className={SMALL}>
              🎤 또 말하기
            </button>
          )}
        </div>
      </div>
      {useMic && !over ? (
        <button type="button" onClick={next} className="min-h-11 px-4 text-[15px] font-semibold text-[var(--ink-soft)] underline underline-offset-4">
          넘어가기
        </button>
      ) : (
        <button
          type="button"
          onClick={() => {
            if (!useMic) said();
            next();
          }}
          className={`w-full ${MAIN_BUTTON}`}
        >
          {useMic ? "다음 →" : "말했어요 →"}
        </button>
      )}
    </div>
  );
}
