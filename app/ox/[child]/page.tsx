import { redirect } from "next/navigation";

/** 예전 주소. 아이 고르기와 놀이를 /ox 한 화면으로 합쳤다. */
export default function OxOldPage() {
  redirect("/ox");
}
