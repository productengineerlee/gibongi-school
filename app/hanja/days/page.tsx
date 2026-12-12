import { redirect } from "next/navigation";

/** 예전 날짜별 화면 주소는 학습 지도로 보낸다. */
export default function Page() {
  redirect("/hanja/map");
}
