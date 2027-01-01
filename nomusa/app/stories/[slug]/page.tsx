import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WHO, type Who } from "@/lib/areas";
import { OFFICE, TEL_HREF } from "@/lib/office";
import { findStory, STORIES } from "@/lib/stories";

export const dynamicParams = false;
export const generateStaticParams = () => STORIES.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps<"/stories/[slug]">): Promise<Metadata> {
  const s = findStory((await params).slug);
  return s ? { title: s.title, description: s.summary } : {};
}

const ORDER: Who[] = ["employer", "worker"];

export default async function StoryPage({ params }: PageProps<"/stories/[slug]">) {
  const s = findStory((await params).slug);
  if (!s) notFound();
  return (
    <article className="flex max-w-[44rem] flex-col gap-10">
      <header className="flex flex-col gap-3">
        <Link href="/stories" className="self-start py-1 text-lake underline">
          노동법 이야기
        </Link>
        <h1 className="text-3xl font-bold leading-snug sm:text-4xl">{s.title}</h1>
        <p className="text-lg text-soft">{s.summary}</p>
      </header>
      <p className="border-y-2 border-due py-4 text-2xl font-bold text-due">{s.from}</p>
      {s.sections.map((x) => (
        <section key={x.heading} className="flex flex-col gap-3">
          <h2 className="text-2xl font-bold">{x.heading}</h2>
          {x.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </section>
      ))}
      <section className="grid gap-6 rounded-lg bg-mist p-6 sm:grid-cols-2">
        {ORDER.map((who) => (
          <div key={who}>
            <h2 className="mb-2 text-lg font-bold">{WHO[who].label}가 할 일</h2>
            <ul className="flex list-disc flex-col gap-1 pl-5">
              {s.todo[who].map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      <div className="text-[15px] text-soft">
        <p>
          근거:{" "}
          <a href={s.source.href} target="_blank" rel="noreferrer" className="underline">
            {s.source.label}
          </a>
        </p>
        <p>쓴 날: {s.written}. 이후 법령이 바뀔 수 있습니다.</p>
      </div>
      <a href={TEL_HREF} className="btn self-start bg-lake text-white hover:bg-lake-deep">
        우리 경우가 궁금하다면 {OFFICE.tel}
      </a>
    </article>
  );
}
