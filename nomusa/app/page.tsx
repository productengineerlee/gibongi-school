import Link from "next/link";
import { StoryList } from "@/components/StoryList";
import { AREAS } from "@/lib/areas";
import { OFFICE, TEL_HREF } from "@/lib/office";
import { STORIES } from "@/lib/stories";

/** 사무소가 주력으로 다루는 세 가지 */
const DOORS = [
  { href: "/for/employer", title: "사업주입니다", text: "사업주와 인사 담당자가 실무에서 바로 챙겨야 할 노무 관리 기준" },
  { href: "/for/worker", title: "근로자입니다", text: "억울한 일을 겪었을 때 먼저 확인해야 할 권리와 절차" },
  { href: "/stories", title: "노동법 이야기", text: "변화하는 노동법과 행정 해석을 쉽게 풀어낸 이야기" },
];

export default function Home() {
  return (
    <div className="flex flex-col gap-16">
      <section className="flex flex-col gap-8">
        <div className="flex flex-col gap-4">
          <h1 className="text-[clamp(28px,5.4vw,50px)] font-bold leading-[1.3] tracking-tight">
            <span className="block">춘천의 일터에서 생긴</span> <span className="block">노동 문제, 함께 풀어 갑니다</span>
          </h1>
          <p className="max-w-[38em] text-lg text-soft">{OFFICE.tagline}, 고용노동부 출신 공인노무사 {OFFICE.person}입니다. 법과 행정의 원칙을 지키면서 현장에 맞는 답을 찾겠습니다.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {DOORS.map((d) => (
            <Link key={d.href} href={d.href} className="group flex flex-col gap-2 rounded-lg bg-lake p-6 text-white hover:bg-lake-deep">
              <span className="text-2xl font-bold group-hover:underline">{d.title}</span>
              <span className="text-white/90">{d.text}</span>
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

      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6">
          <h2 className="text-2xl font-bold">요즘 바뀌는 노동법</h2>
          <Link href="/stories" className="py-1 text-lake underline">
            이야기 모두 보기
          </Link>
        </div>
        <StoryList stories={STORIES.slice(0, 3)} as="h3" />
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
