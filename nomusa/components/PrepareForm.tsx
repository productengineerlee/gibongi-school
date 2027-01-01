"use client";

import { useState, type ReactNode } from "react";
import { AREAS, findArea, WHO, type Who } from "@/lib/areas";
import { OFFICE, TEL_HREF } from "@/lib/office";
import { dismissalNotice, sheetRows, SIZE, STAGE, STATUS, type Answers } from "@/lib/sheet";

/** 이 기기의 오늘 날짜 (YYYY-MM-DD) */
function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function Choices({ legend, name, options, value, onPick }: { legend: string; name: string; options: [string, string][]; value: string; onPick: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, label]) => (
          <label key={v} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-md border border-line bg-paper px-4 has-checked:border-lake has-checked:bg-mist has-checked:font-semibold">
            <input type="radio" name={name} value={v} checked={value === v} onChange={() => onPick(v)} className="size-4 accent-lake" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block font-semibold">
        {label}
        {hint && <span className="block text-[15px] font-normal text-soft">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

export function PrepareForm({ who, area }: { who: Who; area: string }) {
  const [a, setA] = useState<Answers>({ who, area, size: "", joined: "", status: "", happened: "", story: "", stage: "", papers: [], want: "" });
  const [copied, setCopied] = useState<"" | "ok" | "fail">("");
  const set = (next: Partial<Answers>) => {
    setA((old) => ({ ...old, ...next }));
    setCopied("");
  };

  const found = findArea(a.area);
  const rows = sheetRows(a);
  const notice = a.happened || a.size ? dismissalNotice(a, localToday()) : null;

  async function copy() {
    const text = [`[상담 준비] ${OFFICE.name}`, ...rows.map(([k, v]) => `${k}: ${v}`), ...(notice ? [`확인할 기한: ${notice.text}`] : [])].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="no-print">
        <h1 className="text-3xl font-bold leading-snug sm:text-4xl">상담 준비</h1>
        <p className="mt-2 max-w-[40em] text-lg text-soft">아는 것만 적으세요. 적은 내용은 저장되거나 사무소로 전송되지 않으며, 화면을 닫거나 새로 고치면 사라집니다.</p>
      </header>

      <div className="grid items-start gap-10 lg:grid-cols-[1fr_22rem] print:block">
        <form className="no-print flex flex-col gap-7" onSubmit={(e) => e.preventDefault()}>
          <Choices legend="누구의 상담인가요?" name="who" options={Object.entries(WHO).map(([k, v]) => [k, v.label])} value={a.who} onPick={(v) => set({ who: v as Who, papers: [] })} />
          <Choices legend="어떤 문제인가요?" name="area" options={AREAS.map((x) => [x.slug, x.name])} value={a.area} onPick={(v) => set({ area: v, papers: [] })} />
          <Choices legend="사업장에서 일하는 사람은 몇 명인가요?" name="size" options={Object.entries(SIZE)} value={a.size} onPick={(v) => set({ size: v as Answers["size"] })} />
          <div className="grid gap-7 sm:grid-cols-2">
            <Field label={a.who === "worker" ? "입사한 날" : "직원이 입사한 날"}>
              <input type="date" className="field" value={a.joined} onChange={(e) => set({ joined: e.target.value })} />
            </Field>
            <Field label={a.area === "dismissal" ? "해고된 날" : "일이 있었던 날"}>
              <input type="date" className="field" value={a.happened} onChange={(e) => set({ happened: e.target.value })} />
            </Field>
          </div>
          <Choices legend="지금 상태는요?" name="status" options={Object.entries(STATUS[a.who])} value={a.status} onPick={(v) => set({ status: v as Answers["status"] })} />
          <Field label="무슨 일이 있었나요?" hint="날짜 순서로 짧게 적으세요. 이름과 회사명은 쓰지 않아도 됩니다.">
            <textarea rows={6} maxLength={2000} className="field" value={a.story} onChange={(e) => set({ story: e.target.value })} />
          </Field>
          <Choices legend="지금까지 어떤 일을 하셨나요?" name="stage" options={Object.entries(STAGE)} value={a.stage} onPick={(v) => set({ stage: v as Answers["stage"] })} />
          {found && (
            <fieldset>
              <legend className="mb-2 font-semibold">가지고 있는 자료를 고르세요</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {found[a.who].papers.map((p) => (
                  <label key={p} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-line bg-paper px-4 has-checked:border-lake has-checked:bg-mist">
                    <input type="checkbox" className="size-4 accent-lake" checked={a.papers.includes(p)} onChange={(e) => set({ papers: e.target.checked ? [...a.papers, p] : a.papers.filter((x) => x !== p) })} />
                    {p}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <Field label="어떻게 되기를 바라시나요?">
            <textarea rows={3} maxLength={500} className="field" value={a.want} onChange={(e) => set({ want: e.target.value })} />
          </Field>
        </form>

        <section aria-label="상담 정리표" className="rounded-lg border border-line bg-paper p-6 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto print:static print:max-h-none print:overflow-visible print:border-0 print:p-0">
          <h2 className="text-xl font-bold">상담 정리표</h2>
          <p className="text-[15px] text-soft">
            {OFFICE.name} · {OFFICE.tel}
          </p>
          <dl className="mt-4 border-t-2 border-ink">
            {rows.map(([k, v]) => (
              <div key={k} className="border-b border-line py-2.5">
                <dt className="text-[15px] text-soft">{k}</dt>
                <dd className="whitespace-pre-wrap break-words font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <div aria-live="polite">{notice && <p className={`mt-4 border-l-4 pl-3 ${notice.urgent ? "border-due font-semibold text-due" : "border-lake"}`}>{notice.text}</p>}</div>
          <div className="no-print mt-5 grid grid-cols-2 gap-2">
            <button type="button" onClick={copy} className="btn bg-lake text-white hover:bg-lake-deep">
              복사하기
            </button>
            <button type="button" onClick={() => window.print()} className="btn border border-lake text-lake hover:bg-mist">
              인쇄하기
            </button>
            <a href={TEL_HREF} className="btn col-span-2 border border-lake text-lake hover:bg-mist">
              전화로 상담하기
            </a>
          </div>
          <p role="status" className="no-print mt-2 min-h-7 text-[15px] text-soft">
            {copied === "ok" && "복사했습니다. 문자나 메모에 붙여 넣으세요."}
            {copied === "fail" && "복사하지 못했습니다. 정리표를 직접 선택해 복사하거나 인쇄하세요."}
          </p>
        </section>
      </div>
    </div>
  );
}
