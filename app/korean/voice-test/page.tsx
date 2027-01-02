import { VoiceTest } from "@/components/korean/VoiceTest";
import { TutorHeader, TutorPage } from "@/components/tutor/TutorChrome";

// 초등국어를 만들기 전에 기기 음성을 들어 보는 화면. 메뉴에는 넣지 않는다.
export const metadata = { title: "음성 시험 · 초등국어 · 기본기 학교", robots: { index: false } };

export default function KoreanVoiceTestPage() {
  return (
    <TutorPage>
      <TutorHeader eyebrow="초등국어" back={{ href: "/", label: "첫 화면" }} title="음성 시험" lede="낱말 20개를 듣고, 이 기기의 목소리로 받아쓰기를 해도 될지 확인해요." />
      <VoiceTest />
    </TutorPage>
  );
}
