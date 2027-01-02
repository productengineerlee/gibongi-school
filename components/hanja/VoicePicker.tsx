"use client";

import { preloadVoiceFiles } from "@/lib/hanja/speech";
import { VOICES, useVoice } from "@/lib/hanja/voice";

const SAMPLE = "오호, 대단한데!";

/** 퀴즈에서 들을 자룡이 목소리를 고른다. 누르면 그 목소리로 한마디 들려준다. */
export function VoicePicker({ say }: { say: (text: string, mood: "happy") => void }) {
  const [voice, setVoice] = useVoice();
  return (
    <div className="flex flex-wrap items-center gap-2 pl-2 text-sm text-[var(--ink-soft)]" role="group" aria-label="퀴즈 목소리">
      퀴즈 목소리
      {VOICES.map((v) => (
        <button
          key={v.id}
          type="button"
          aria-pressed={voice === v.id}
          onClick={() => {
            setVoice(v.id);
            preloadVoiceFiles([SAMPLE]);
            say(SAMPLE, "happy");
          }}
          className={`rounded-full border px-3 py-1.5 ${voice === v.id ? "border-[#E2B53A] bg-[#FFF5D6] font-bold text-[#5B4A1A]" : "border-[var(--border)] text-[var(--ink-soft)]"}`}
        >
          🔊 {v.name}
        </button>
      ))}
    </div>
  );
}
