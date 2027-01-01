import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WHO, type Who } from "@/lib/areas";
import { CASES, findCase } from "@/lib/cases";
import { DRAFT, OFFICE, TEL_HREF } from "@/lib/office";

export const dynamicParams = false;
export const generateStaticParams = () => CASES.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps<"/cases/[slug]">): Promise<Metadata> {
  const c = findCase((await params).slug);
  return c ? { title: c.title, description: c.summary } : {};
}

const ORDER: Who[] = ["worker", "employer"];

export default async function CasePage({ params }: PageProps<"/cases/[slug]">) {
  const c = findCase((await params).slug);
  if (!c) notFound();
  const parts = [
    { heading: "무슨 일이 있었나요?", body: c.facts },
    { heading: c.kind === "판례" ? "법원은 어떻게 보았나요?" : "어떻게 해석하나요?", body: c.ruling },
  ];
  return (
    <article className="flex max-w-[44rem] flex-col gap-10">
      <header className="flex flex-col gap-3">
        <Link href="/cases" className="self-start py-1 text-lake underline">
          판례·행정해석
        </Link>
        <h1 className="text-3xl font-bold leading-snug sm:text-4xl">{c.title}</h1>
        <p className="text-lg text-soft">{c.summary}</p>
        <p className="font-semibold text-lake">
          {c.kind} · {c.ref}
        </p>
        {!c.reviewed && <p className="self-start rounded-md border border-due px-3 py-1 text-[15px] font-semibold text-due">노무사 검토 전</p>}
      </header>

      {parts.map((x) => (
        <section key={x.heading} className="flex flex-col gap-3">
          <h2 className="text-2xl font-bold">{x.heading}</h2>
          {x.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </section>
      ))}

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-bold">주의할 점</h2>
        <p>{c.caution}</p>
      </section>

      <section className="grid gap-6 rounded-lg bg-mist p-6 sm:grid-cols-2">
        {ORDER.map((who) => (
          <div key={who}>
            <h2 className="mb-2 text-lg font-bold">{WHO[who].label}가 확인할 것</h2>
            <ul className="flex list-disc flex-col gap-1 pl-5">
              {c.todo[who].map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {(c.comment || DRAFT) && (
        <section className="flex flex-col gap-2 border-t-2 border-ink pt-6">
          <h2 className="text-2xl font-bold">{OFFICE.person} 노무사의 한마디</h2>
          {c.comment ? <p>{c.comment}</p> : <p className="text-soft">현장에서 본 의견을 노무사가 직접 쓰는 자리입니다.</p>}
        </section>
      )}

      <div className="text-[15px] text-soft">
        <p>원문</p>
        <ul className="flex list-disc flex-col pl-5">
          {c.sources.map((s) => (
            <li key={s.href}>
              <a href={s.href} target="_blank" rel="noreferrer" className="underline">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-2">쓴 날: {c.written}. 이후 법령이나 판례가 바뀔 수 있습니다.</p>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <a href={TEL_HREF} className="btn bg-lake text-white hover:bg-lake-deep">
          우리 경우가 궁금하다면 {OFFICE.tel}
        </a>
        <Link href={`/for/worker/${c.area}`} className="py-2 text-lake underline">
          관련 분야 안내 보기
        </Link>
      </div>
    </article>
  );
}
