import { devParentEmail } from "@/lib/tutor/server";

export const metadata = { title: "자룡이 산수 교실 · AI 튜터", robots: { index: false } };

export default function TutorLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {devParentEmail() && (
        <p className="bg-[var(--ochre,#b7791f)] px-4 py-1.5 text-center text-xs font-semibold text-white">
          개발 모드: 로그인 없이 .env.local의 TUTOR_DEV_EMAIL 계정으로 열려 있어요 (로컬에서만)
        </p>
      )}
      {children}
    </>
  );
}
