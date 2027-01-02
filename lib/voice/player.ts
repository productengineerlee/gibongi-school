import { speak, stopSpeaking } from "@/lib/hanja/speech";
import { voiceFile } from "./file";

/** 소리 없는 아주 짧은 wav */
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";

/**
 * 미리 만든 선희 목소리 파일(public 아래 dir)을 차례로 튼다.
 * 파일이 없거나 틀 수 없으면 남은 말을 기기 음성으로 읽는다.
 */
export function voicePlayer(dir: string) {
  /** 말 → 받아 둔 소리의 주소 */
  const clips = new Map<string, string>();
  const loading = new Set<string>();
  let player: HTMLAudioElement | null = null;
  /** 마지막으로 시작한 말의 번호. 앞선 말이 뒤늦게 끼어들지 않게 한다. */
  let turn = 0;

  const url = (line: string) => `${dir}/${voiceFile(line)}`;

  /** 곧 읽을 말을 미리 받아 둔다. 그래야 누르자마자 소리가 난다. */
  function prepare(lines: string[]) {
    for (const line of lines) {
      if (clips.has(line) || loading.has(line)) continue;
      loading.add(line);
      fetch(url(line))
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error("no voice file"))))
        .then((b) => clips.set(line, URL.createObjectURL(b)))
        .catch(() => {})
        .finally(() => loading.delete(line));
    }
  }

  function stop() {
    turn++;
    player?.pause();
    stopSpeaking();
  }

  function say(...lines: string[]) {
    stop();
    const mine = turn;
    const audio = (player ??= new Audio());
    prepare(lines.slice(1));
    const play = (i: number) => {
      if (mine !== turn || i >= lines.length) return;
      let failed = false;
      const byDevice = () => {
        if (failed || mine !== turn) return;
        failed = true;
        speak(lines.slice(i).join(" "));
      };
      audio.onended = () => play(i + 1);
      audio.onerror = byDevice;
      audio.src = clips.get(lines[i]) ?? url(lines[i]);
      audio.play().catch(byDevice);
    };
    play(0);
  }

  /** 단추를 누른 순간에 부른다. 아이폰은 그래야 서버 답을 기다린 뒤에도 소리를 틀 수 있다. */
  function unlock() {
    stop();
    const audio = (player ??= new Audio());
    audio.onended = null;
    audio.onerror = null;
    audio.src = SILENCE;
    audio.play().catch(() => {});
  }

  return { prepare, say, stop, unlock };
}
