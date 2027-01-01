import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 지금은 gibongi.vercel.app/nomusa 에서 보인다. 전용 주소로 옮기면 이 줄을 지운다.
  basePath: "/nomusa",
  // 지금은 다른 앱의 폴더 안에 있어서, 이 폴더만 앱의 뿌리로 못 박는다.
  turbopack: { root: path.resolve(__dirname) },
};

export default nextConfig;
