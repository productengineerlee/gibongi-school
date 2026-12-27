"use client";

/**
 * 아이 목소리 녹음. 화면의 메모리에만 두고 저장하거나 보내지 않는다.
 * 카드를 넘기거나 화면을 닫으면 사라진다.
 */
export type Recording = {
  /** 녹음을 마치고 소리를 돌려준다. 담긴 것이 없으면 null */
  stop: () => Promise<Blob | null>;
  /** 녹음을 버린다 */
  cancel: () => void;
};

export function canRecord(): boolean {
  return typeof window !== "undefined" && typeof MediaRecorder !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);
}

/**
 * 음성 인식과 녹음을 동시에 해도 되는지. 휴대폰과 사파리는 둘이 마이크를 두고 부딪쳐
 * 인식이 안 되거나 빈 소리가 녹음될 수 있어, PC의 크롬·엣지에서만 함께 한다.
 */
export function canRecordWhileListening(): boolean {
  if (!canRecord()) return false;
  const ua = navigator.userAgent;
  return /Chrome\//.test(ua) && !/Android|Mobile|iPhone|iPad/.test(ua);
}

export async function startRecording(): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const release = () => stream.getTracks().forEach((t) => t.stop());
  try {
    const recorder = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    const ended = new Promise<void>((resolve) => {
      recorder.onstop = () => {
        release();
        resolve();
      };
    });
    recorder.start();
    const finish = () => {
      if (recorder.state !== "inactive") recorder.stop();
    };
    return {
      stop: async () => {
        finish();
        await ended;
        return chunks.length ? new Blob(chunks, { type: recorder.mimeType }) : null;
      },
      cancel: finish,
    };
  } catch (e) {
    release();
    throw e;
  }
}
