import Link from "next/link";
import { AREAS, WHO, type Who } from "@/lib/areas";
import { OFFICE, TEL_HREF } from "@/lib/office";

const DOORS: [Who, string][] = [
  ["worker", "임금, 해고, 괴롭힘, 산재로 어려움을 겪고 있습니다"],
  ["employer", "직원 관리와 노동 분쟁을 미리 챙기고 싶습니다"],
];

export default function Home() {
  return (
    <div className="flex flex-col gap-16">
      <section className="flex flex-col gap-8">
        <div className="flex flex-col gap-4">
          <h1 className="text-[clamp(28px,5.4vw,50px)] font-bold leading-[1.3] tracking-tight">
            <span className="block">춘천의 일터에서 생긴</span> <span className="block">노동 문제, 함께 풀어 갑니다</span>
          </h1>
          <p className="max-w-[38em] text-lg text-soft">{OFFICE.tagline}, 공인노무사 {OFFICE.person}입니다. 법과 행정의 원칙을 지키면서 현장에 맞는 답을 찾겠습니다.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {DOORS.map(([who, text]) => (
            <Link key={who} href={`/for/${who}`} className="group flex flex-col gap-2 rounded-lg bg-lake p-6 text-white hover:bg-lake-deep sm:p-8">
              <span className="text-2xl font-bold group-hover:underline">{WHO[who].label}입니다</span>
              <span className="text-white/85">{text}</span>
            </Link>
          ))}
        </div>
        <p className="text-soft">
          바로 이야기하고 싶다면{" "}
          <a href={TEL_HREF} className="whitespace-nowrap font-semibold text-lake underline">
            {OFFICE.tel}
          </a>
          로 전화하세요.
        </p>
      </section>

      <section className="flex flex-col gap-5">
        <div>
          <h2 className="text-2xl font-bold">기한부터 확인하세요</h2>
          <p className="text-soft">근로자의 권리 가운데 때를 놓치면 되돌리기 어려운 것들입니다.</p>
        </div>
        <ul className="border-t-2 border-ink">
          {AREAS.filter((a) => /\d/.test(a.worker.limit.value)).map((a) => (
            <li key={a.slug} className="border-b border-line">
              <Link href={`/for/worker/${a.slug}`} className="group grid grid-cols-[6.5rem_1fr] items-baseline gap-x-4 py-5 sm:grid-cols-[9rem_10rem_1fr]">
                <span className="text-3xl font-bold text-due">{a.worker.limit.value}</span>
                <span className="text-lg font-semibold group-hover:underline">{a.name}</span>
                <span className="col-start-2 text-soft sm:col-start-3">{a.worker.limit.what}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col items-start gap-4 rounded-lg bg-mist p-6 sm:p-8">
        <h2 className="text-2xl font-bold">상담 전에 한 장으로 정리해 보세요</h2>
        <p className="max-w-[38em]">몇 가지 질문에 답하면 상담 때 쓸 정리표가 만들어집니다. 적은 내용은 저장되거나 사무소로 전송되지 않습니다.</p>
        <Link href="/prepare" className="btn bg-lake text-white hover:bg-lake-deep">
          상담 준비 시작하기
        </Link>
      </section>
    </div>
  );
}
