"use client";

/** 효과음. 소리 파일 없이 브라우저에서 바로 만든다. */
let ctx: AudioContext | null = null;

/** 실로폰처럼 한 음을 친다: 바로 커졌다가 서서히 사라진다. */
function strike(ac: AudioContext, freq: number, at: number, length: number) {
  // 배음을 조금 섞어야 종소리처럼 들린다.
  for (const [ratio, volume] of [[1, 0.3], [4, 0.06]]) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.value = freq * ratio;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length / Math.sqrt(ratio));
    osc.connect(gain).connect(ac.destination);
    osc.start(at);
    osc.stop(at + length);
  }
}

/** 딩(솔)·동(시)·댕(레). 정답을 누른 그 순간에 부른다 (브라우저는 화면을 누른 뒤에만 소리를 낸다). */
export function playCorrect() {
  try {
    ctx ??= new AudioContext();
    void ctx.resume().catch(() => {});
    const t = ctx.currentTime + 0.02;
    strike(ctx, 783.99, t, 0.5);
    strike(ctx, 987.77, t + 0.17, 0.5);
    strike(ctx, 1174.66, t + 0.34, 0.9);
  } catch {
    // 소리를 낼 수 없으면 글과 표정만 보여 준다.
  }
}
