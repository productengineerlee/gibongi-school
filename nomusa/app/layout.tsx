import type { Metadata } from "next";
import { IBM_Plex_Sans_KR } from "next/font/google";
import type { ReactNode } from "react";
import { CallBar, Footer, Header } from "@/components/Chrome";
import { DRAFT, OFFICE } from "@/lib/office";
import "./globals.css";

// 한글 글자 묶음은 미리 받기 대상이 아니라서 preload를 끈다.
const plex = IBM_Plex_Sans_KR({ weight: ["400", "600", "700"], preload: false, variable: "--font-plex" });

export const metadata: Metadata = {
  title: { default: `${OFFICE.name} | 춘천 노무 상담`, template: `%s | ${OFFICE.name}` },
  description: "춘천시 퇴계동의 공인노무사 사무소. 임금체불, 부당해고, 직장 내 괴롭힘, 산업안전, 산재보상 상담과 자문, 대리.",
  ...(DRAFT && { robots: { index: false, follow: false } }),
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={plex.variable}>
      <body className="flex min-h-dvh flex-col font-sans print:block">
        <Header />
        <main className="mx-auto w-full max-w-page grow px-5 pb-20 pt-10 sm:pt-14">{children}</main>
        <Footer />
        <CallBar />
      </body>
    </html>
  );
}
