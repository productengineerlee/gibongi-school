import type { Metadata } from "next";
import { AREAS } from "@/lib/areas";
import { OFFICE, TEL_HREF } from "@/lib/office";

export const metadata: Metadata = { title: "소개·오시는 길", description: `${OFFICE.address}. 전화 ${OFFICE.tel}` };

const q = encodeURIComponent(OFFICE.mapQuery);

export default function About() {
  return (
    <div className="flex flex-col gap-14">
      <section className="flex max-w-[44rem] flex-col gap-5">
        <h1 className="text-3xl font-bold leading-snug sm:text-4xl">공인노무사 {OFFICE.person}</h1>
        <p className="text-lg">같은 임금 문제나 인사 갈등도 일터의 분위기, 업종의 특성, 노사 관계에 따라 답이 달라집니다. 대표가 직접 책임지고 한 건씩 살펴, 원칙은 분명히 지키면서 춘천과 강원의 현장에서 쓸 수 있는 해법을 찾겠습니다.</p>
        <div>
          <h2 className="mb-2 text-xl font-bold">경력</h2>
          <ul className="flex flex-col gap-1">
            {OFFICE.career.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-2 text-xl font-bold">하는 일</h2>
          <p>{AREAS.map((a) => a.name).join(", ")} 분야의 상담과 자문, 대리</p>
        </div>
        <a href={OFFICE.blog} target="_blank" rel="noreferrer" className="self-start text-lake underline">
          네이버 블로그 보기
        </a>
      </section>

      <section id="map" className="rounded-lg bg-mist p-6 sm:p-8">
        <h2 className="text-2xl font-bold">오시는 길</h2>
        <address className="mt-3 text-lg not-italic">
          {OFFICE.address}
          <span className="block text-soft">{OFFICE.building}</span>
        </address>
        <dl className="mt-4 grid grid-cols-[4rem_1fr] gap-y-1">
          <dt className="text-soft">전화</dt>
          <dd>
            <a href={TEL_HREF} className="font-semibold text-lake underline">{OFFICE.tel}</a>
          </dd>
          <dt className="text-soft">팩스</dt>
          <dd>{OFFICE.fax}</dd>
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={`https://map.naver.com/p/search/${q}`} target="_blank" rel="noreferrer" className="btn bg-lake text-white hover:bg-lake-deep">
            네이버 지도로 보기
          </a>
          <a href={`https://map.kakao.com/link/search/${q}`} target="_blank" rel="noreferrer" className="btn border border-lake text-lake hover:bg-paper">
            카카오맵으로 보기
          </a>
        </div>
      </section>
    </div>
  );
}
