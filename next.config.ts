import type { NextConfig } from "next";

const NOMUSA = "https://nomusa-rouge.vercel.app";

const nextConfig: NextConfig = {
  // 따로 떼어 낼 노무사 사무소 앱(nomusa/, 별도 Vercel 프로젝트)을 /nomusa 주소에 잠시 이어 준다.
  async rewrites() {
    return [
      { source: "/nomusa", destination: `${NOMUSA}/nomusa` },
      { source: "/nomusa/:path+", destination: `${NOMUSA}/nomusa/:path+` },
    ];
  },
};

export default nextConfig;
