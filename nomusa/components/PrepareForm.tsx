"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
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
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {options.map(([v, label]) => (
          <label key={v} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-md border border-line bg-paper px-3 leading-snug sm:px-4 has-checked:border-lake has-checked:bg-mist has-checked:font-semibold">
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

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-7 border-ink not-first:border-t-2 not-first:pt-6">
      <h2 className="text-2xl font-bold">
        <span className="text-lake">{n}.</span> {title}
      </h2>
      {children}
    </section>
  );
}

type Tab = "ask" | "sheet";
const TABS: [Tab, string][] = [
  ["ask", "질문에 답하기"],
  ["sheet", "상담 정리표"],
];

export function PrepareForm({ who, area }: { who: Who; area: string }) {
  const [a, setA] = useState<Answers>({ who, area, size: "", joined: "", status: "", happened: "", story: "", stage: "", papers: [], want: "" });
  const [copied, setCopied] = useState<"" | "ok" | "fail">("");
  const [tab, setTab] = useState<Tab>("ask");
  const top = useRef<HTMLDivElement>(null);
  const pushed = useRef(false);

  // 정리표에서 휴대전화의 뒤로 가기를 누르면 화면을 떠나지 않고 질문으로 돌아온다 (떠나면 답이 사라진다).
  useEffect(() => {
    const onPop = () => {
      const sheet = window.location.hash === "#sheet";
      pushed.current = sheet;
      setTab(sheet ? "sheet" : "ask");
      top.current?.scrollIntoView();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function go(next: Tab) {
    if (next === tab) return;
    if (next === "ask" && pushed.current) {
      window.history.back();
      return;
    }
    if (next === "sheet") {
      window.history.pushState(null, "", "#sheet");
      pushed.current = true;
    }
    setTab(next);
    top.current?.scrollIntoView();
  }

  function onTabKey(e: KeyboardEvent) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const next = tab === "ask" ? "sheet" : "ask";
    go(next);
    document.getElementById(`tab-${next}`)?.focus({ preventScroll: true });
  }

  const set = (next: Partial<Answers>) => {
    setA((old) => ({ ...old, ...next }));
    setCopied("");
  };

  const found = findArea(a.area);
  const rows = sheetRows(a);
  const notice = a.happened || a.size ? dismissalNotice(a, localToday()) : null;
  // 상담받는 사람과 분야는 처음부터 골라져 있을 수 있어 답으로 세지 않는다.
  const started = Boolean(a.size || a.joined || a.status || a.happened || a.story.trim() || a.stage || a.papers.length || a.want.trim());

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
    <div className="max-w-[44rem]">
      <header className="no-print">
        <h1 className="text-3xl font-bold leading-snug sm:text-4xl">상담 준비</h1>
        <p className="mt-2 text-lg text-soft">아는 것만 답하세요. 상담 때 보면서 말할 수 있게 한 장으로 정리해 드립니다.</p>
        <p className="mt-3 text-[15px] text-soft">적은 내용은 저장되거나 사무소로 전송되지 않습니다. 화면을 닫거나 새로 고치면 사라집니다.</p>
      </header>

      <div ref={top} className="mt-8 scroll-mt-0" />
      <div role="tablist" aria-label="상담 준비" onKeyDown={onTabKey} className="no-print sticky top-0 z-10 -mx-5 grid grid-cols-2 border-b border-line bg-page px-5 sm:mx-0 sm:px-0">
        {TABS.map(([t, label]) => (
          <button
            key={t}
            id={`tab-${t}`}
            type="button"
            role="tab"
            aria-selected={tab === t}
            aria-controls={`panel-${t}`}
            tabIndex={tab === t ? 0 : -1}
            onClick={() => go(t)}
            className="-mb-px min-h-14 border-b-4 border-transparent text-lg font-semibold text-soft hover:text-lake aria-selected:border-lake aria-selected:text-lake"
          >
            {label}
          </button>
        ))}
      </div>

      <form id="panel-ask" role="tabpanel" aria-labelledby="tab-ask" className={`no-print flex-col gap-12 pt-8 ${tab === "ask" ? "flex" : "hidden"}`} onSubmit={(e) => e.preventDefault()}>
        <Step n={1} title="어떤 상담인가요?">
          <Choices legend="누구의 상담인가요?" name="who" options={Object.entries(WHO).map(([k, v]) => [k, v.label])} value={a.who} onPick={(v) => set({ who: v as Who, papers: [] })} />
          <Choices legend="어떤 문제인가요?" name="area" options={AREAS.map((x) => [x.slug, x.name])} value={a.area} onPick={(v) => set({ area: v, papers: [] })} />
          <Choices legend="사업장에서 일하는 사람은 몇 명인가요?" name="size" options={Object.entries(SIZE)} value={a.size} onPick={(v) => set({ size: v as Answers["size"] })} />
        </Step>

        <Step n={2} title="무슨 일이 있었나요?">
          <div className="grid gap-7 sm:grid-cols-2">
            <Field label={a.who === "worker" ? "입사한 날" : "직원이 입사한 날"}>
              <input type="date" className="field" value={a.joined} onChange={(e) => set({ joined: e.target.value })} />
            </Field>
            <Field label={a.area === "dismissal" ? "해고된 날" : "일이 있었던 날"}>
              <input type="date" className="field" value={a.happened} onChange={(e) => set({ happened: e.target.value })} />
            </Field>
          </div>
          <div aria-live="polite" className="empty:hidden">
            {notice && <p className={`border-l-4 pl-4 ${notice.urgent ? "border-due font-semibold text-due" : "border-lake"}`}>{notice.text}</p>}
          </div>
          <Choices legend="지금 상태는요?" name="status" options={Object.entries(STATUS[a.who])} value={a.status} onPick={(v) => set({ status: v as Answers["status"] })} />
          <Field label="있었던 일" hint="날짜 순서로 짧게 적으세요. 이름과 회사명은 쓰지 않아도 됩니다.">
            <textarea rows={6} maxLength={2000} className="field" value={a.story} onChange={(e) => set({ story: e.target.value })} />
          </Field>
        </Step>

        <Step n={3} title="지금까지 한 일과 바라는 점">
          <Choices legend="지금까지 어떤 일을 하셨나요?" name="stage" options={Object.entries(STAGE)} value={a.stage} onPick={(v) => set({ stage: v as Answers["stage"] })} />
          {found && (
            <fieldset>
              <legend className="mb-2 font-semibold">가지고 있는 자료를 모두 고르세요</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {found[a.who].papers.map((p) => (
                  <label key={p} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-line bg-paper px-4 has-checked:border-lake has-checked:bg-mist has-checked:font-semibold">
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
        </Step>
        <button type="button" onClick={() => go("sheet")} className="btn bg-lake text-lg text-white hover:bg-lake-deep">
          정리표 보기
        </button>
      </form>

      <section id="panel-sheet" role="tabpanel" aria-labelledby="tab-sheet" className={`pt-8 print:block print:p-0 ${tab === "sheet" ? "" : "hidden"}`}>
        <h2 className="hidden text-2xl font-bold print:block">
          상담 정리표
        </h2>
        {started ? (
          <>
            <p className="no-print text-soft">전화할 때 보면서 말하거나, 복사해서 문자로 보내세요.</p>
            <p className="hidden print:block">
              {OFFICE.name} · {OFFICE.tel}
            </p>
            <dl className="mt-5 border-t-2 border-ink">
              {rows.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[6.5rem_1fr] gap-x-4 border-b border-line py-3 sm:grid-cols-[9rem_1fr]">
                  <dt className="text-soft">{k}</dt>
                  <dd className="min-w-0 whitespace-pre-wrap break-words font-semibold">{v}</dd>
                </div>
              ))}
              {notice && (
                <div className="grid grid-cols-[6.5rem_1fr] gap-x-4 border-b border-line py-3 sm:grid-cols-[9rem_1fr]">
                  <dt className="text-soft">확인할 기한</dt>
                  <dd className={notice.urgent ? "font-semibold text-due" : "font-semibold"}>{notice.text}</dd>
                </div>
              )}
            </dl>
            <div className="no-print mt-6 grid grid-cols-2 gap-2 sm:flex">
              <a href={TEL_HREF} className="btn col-span-2 bg-lake text-white hover:bg-lake-deep">
                전화로 상담하기
              </a>
              <button type="button" onClick={copy} className="btn border border-lake bg-paper text-lake hover:bg-mist">
                복사하기
              </button>
              <button type="button" onClick={() => window.print()} className="btn border border-lake bg-paper text-lake hover:bg-mist">
                인쇄하기
              </button>
              <button type="button" onClick={() => go("ask")} className="btn col-span-2 text-lake underline sm:ml-auto">
                답 고치기
              </button>
            </div>
            <p role="status" className="no-print mt-2 text-[15px] text-soft empty:hidden">
              {copied === "ok" && "복사했습니다. 문자나 메모에 붙여 넣으세요."}
              {copied === "fail" && "복사하지 못했습니다. 정리표를 직접 선택해 복사하거나 인쇄하세요."}
            </p>
          </>
        ) : (
          <div className="flex flex-col items-start gap-5">
            <p className="mt-1 text-soft">아직 정리할 내용이 없습니다. 먼저 질문에 답해 주세요.</p>
            <button type="button" onClick={() => go("ask")} className="btn bg-lake text-white hover:bg-lake-deep">
              질문에 답하기
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
