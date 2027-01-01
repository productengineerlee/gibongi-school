"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Choices, Field } from "@/components/fields";
import { AREAS, findArea, WHO, type Who } from "@/lib/areas";
import { OFFICE, TEL_HREF } from "@/lib/office";

/**
 * 비밀 상담 시안. 글은 이 화면의 메모리에만 있고 저장하거나 보내지 않는다.
 * 비밀번호도 화면 안에서만 비교한다. 실제 기능으로 바꿀 때 이 방식을 그대로 쓰면 안 된다.
 */
type Post = { no: string; password: string; who: Who; area: string; name: string; body: string; phone: string; answer: string };
type Draft = Omit<Post, "no" | "answer"> & { agreed: boolean };
type Tab = "write" | "mine" | "office";

const TABS: [Tab, string][] = [
  ["write", "글 쓰기"],
  ["mine", "내 글 확인"],
  ["office", "노무사 화면"],
];
const EMPTY: Draft = { who: "worker", area: "", name: "", body: "", phone: "", password: "", agreed: false };
const EXAMPLE: Draft = {
  who: "worker",
  area: "wage",
  name: "봄내",
  body: "지난달에 그만뒀는데 마지막 달 월급과 퇴직금을 아직 받지 못했습니다. 회사에 두 번 물어봤지만 기다리라고만 합니다. 무엇부터 해야 할까요?",
  phone: "",
  password: "example-2",
  agreed: true,
};
const SAMPLE: Post = {
  no: "상담-101",
  password: "example-1",
  who: "employer",
  area: "dismissal",
  name: "작은 식당",
  body: "직원이 사흘째 연락 없이 나오지 않습니다. 바로 해고해도 되나요? 직원은 저를 빼고 6명입니다.",
  phone: "",
  answer: "이곳에 노무사의 답변이 보입니다. 지금은 화면을 보여 드리기 위한 예시 글이라 실제 법률 답변은 넣지 않았습니다.",
};

const label = (p: Pick<Post, "who" | "area">) => `${WHO[p.who].label} · ${findArea(p.area)?.name ?? ""}`;

function Status({ done }: { done: boolean }) {
  return <span className={`whitespace-nowrap font-semibold ${done ? "text-lake" : "text-due"}`}>{done ? "답변 완료" : "답변 대기"}</span>;
}

function PostBody({ post }: { post: Post }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="flex flex-wrap justify-between gap-x-4">
        <span className="text-soft">
          {post.no} · {label(post)} · {post.name}
        </span>
        <Status done={Boolean(post.answer)} />
      </p>
      <p className="whitespace-pre-wrap break-words">{post.body}</p>
    </div>
  );
}

export function ConsultDemo() {
  const [tab, setTab] = useState<Tab>("write");
  const [posts, setPosts] = useState<Post[]>([SAMPLE]);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [missing, setMissing] = useState("");
  const [sent, setSent] = useState("");
  const [find, setFind] = useState({ no: "", password: "" });
  const [openNo, setOpenNo] = useState("");
  const [findError, setFindError] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [officeNo, setOfficeNo] = useState("");
  const [reply, setReply] = useState("");
  const count = useRef(101);
  const top = useRef<HTMLDivElement>(null);

  const mine = posts.find((p) => p.no === openNo);
  const current = posts.find((p) => p.no === officeNo);
  const set = (next: Partial<Draft>) => {
    setDraft((old) => ({ ...old, ...next }));
    setMissing("");
  };

  function go(next: Tab) {
    setTab(next);
    top.current?.scrollIntoView();
  }

  function onTabKey(e: KeyboardEvent) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const at = TABS.findIndex(([t]) => t === tab);
    const next = TABS[(at + step + TABS.length) % TABS.length][0];
    go(next);
    document.getElementById(`tab-${next}`)?.focus({ preventScroll: true });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const problem = !draft.area
      ? "어떤 문제인지 골라 주세요."
      : !draft.name.trim()
        ? "부를 이름을 적어 주세요. 별명도 됩니다."
        : !draft.body.trim()
          ? "상담할 내용을 적어 주세요."
          : draft.password.length < 8
            ? "글 비밀번호를 8자 이상 적어 주세요."
            : !draft.agreed
              ? "개인정보 수집과 이용에 동의해야 글을 남길 수 있습니다."
              : "";
    setMissing(problem);
    if (problem) return;
    count.current += 1;
    const no = `상담-${count.current}`;
    const { who, area, name, body, phone, password } = draft;
    setPosts((old) => [{ no, who, area, name: name.trim(), body: body.trim(), phone: phone.trim(), password, answer: "" }, ...old]);
    setSent(no);
    setDraft(EMPTY);
    top.current?.scrollIntoView();
  }

  function open(e: FormEvent) {
    e.preventDefault();
    const hit = posts.find((p) => p.no === find.no.trim() && p.password === find.password);
    setDeleted(false);
    setDeleting(false);
    setFindError(!hit);
    setOpenNo(hit?.no ?? "");
    if (hit) setFind({ no: "", password: "" });
  }

  function remove() {
    setPosts((old) => old.filter((p) => p.no !== openNo));
    if (officeNo === openNo) setOfficeNo("");
    if (sent === openNo) setSent("");
    setOpenNo("");
    setDeleting(false);
    setDeleted(true);
  }

  function pick(p: Post) {
    setOfficeNo(p.no);
    setReply(p.answer);
  }

  function answer(e: FormEvent) {
    e.preventDefault();
    if (!reply.trim()) return;
    setPosts((old) => old.map((p) => (p.no === officeNo ? { ...p, answer: reply.trim() } : p)));
    setOfficeNo("");
  }

  const panel = (t: Tab) => ({ id: `panel-${t}`, role: "tabpanel", "aria-labelledby": `tab-${t}`, hidden: tab !== t });

  return (
    <div className="max-w-[44rem]">
      <header>
        <h1 className="text-3xl font-bold leading-snug sm:text-4xl">비밀 상담</h1>
        <p className="mt-2 text-lg text-soft">글쓴이와 노무사만 볼 수 있는 상담 글입니다.</p>
        <p className="mt-5 border-l-4 border-due pl-4 font-semibold text-due">눌러 보는 시안입니다. 글은 사무소로 가지 않고 새로 고치면 사라집니다. 실제 상담 내용이나 평소 쓰는 비밀번호는 넣지 마세요.</p>
      </header>

      <div ref={top} className="mt-8" />
      <div role="tablist" aria-label="비밀 상담" onKeyDown={onTabKey} className="sticky top-0 z-10 -mx-5 grid grid-cols-3 border-b border-line bg-page px-5 sm:mx-0 sm:px-0">
        {TABS.map(([t, text]) => (
          <button
            key={t}
            id={`tab-${t}`}
            type="button"
            role="tab"
            aria-selected={tab === t}
            aria-controls={`panel-${t}`}
            tabIndex={tab === t ? 0 : -1}
            onClick={() => go(t)}
            className="-mb-px min-h-14 border-b-4 border-transparent font-semibold text-soft hover:text-lake aria-selected:border-lake aria-selected:text-lake sm:text-lg"
          >
            {text}
          </button>
        ))}
      </div>

      <div {...panel("write")} className="pt-8">
        {sent ? (
          <div className="flex flex-col items-start gap-5" role="status">
            <h2 className="text-2xl font-bold">글을 남겼습니다</h2>
            <p>
              접수번호는 <strong className="text-2xl text-lake">{sent}</strong>입니다.
            </p>
            <p className="text-soft">접수번호와 글 비밀번호를 적어 두세요. 둘 다 있어야 답변을 볼 수 있습니다.</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setFind({ no: sent, password: "" });
                  setOpenNo("");
                  setFindError(false);
                  setDeleted(false);
                  go("mine");
                }}
                className="btn bg-lake text-white hover:bg-lake-deep"
              >
                내 글 확인하기
              </button>
              <button type="button" onClick={() => setSent("")} className="btn border border-lake bg-paper text-lake hover:bg-mist">
                다른 글 쓰기
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="flex flex-col gap-7">
            <div className="rounded-lg bg-mist p-5">
              <p className="font-semibold">글을 남겨도 신고나 신청 기한은 멈추지 않습니다.</p>
              <p>
                해고나 사고처럼 급한 일은{" "}
                <a href={TEL_HREF} className="whitespace-nowrap font-semibold text-lake underline">
                  {OFFICE.tel}
                </a>
                로 먼저 전화하세요.
              </p>
            </div>
            <button type="button" onClick={() => set(EXAMPLE)} className="btn self-start border border-lake bg-paper text-lake hover:bg-mist">
              예시로 채우기
            </button>
            <Choices legend="누구의 상담인가요?" name="c-who" options={Object.entries(WHO).map(([k, v]) => [k, v.label])} value={draft.who} onPick={(v) => set({ who: v as Who })} />
            <Choices legend="어떤 문제인가요?" name="c-area" options={AREAS.map((x) => [x.slug, x.name])} value={draft.area} onPick={(v) => set({ area: v })} />
            <Field label="부를 이름" hint="실제 이름이 아니어도 됩니다.">
              <input className="field" maxLength={20} autoComplete="off" value={draft.name} onChange={(e) => set({ name: e.target.value })} />
            </Field>
            <Field label="상담할 내용" hint="있었던 일을 날짜 순서로 적으세요. 주민등록번호, 다른 사람의 이름과 연락처는 쓰지 마세요.">
              <textarea rows={8} maxLength={3000} className="field" value={draft.body} onChange={(e) => set({ body: e.target.value })} />
            </Field>
            <Field label="전화번호 (선택)" hint="노무사가 전화로 설명해 주기를 바랄 때만 적으세요.">
              <input type="tel" className="field" maxLength={20} autoComplete="off" value={draft.phone} onChange={(e) => set({ phone: e.target.value })} />
            </Field>
            <Field label="글 비밀번호" hint="8자 이상. 답변을 볼 때 필요합니다.">
              <input type="password" className="field" maxLength={64} autoComplete="off" value={draft.password} onChange={(e) => set({ password: e.target.value })} />
            </Field>
            <div className="flex flex-col gap-3 border-t border-line pt-6">
              <h2 className="text-lg font-bold">개인정보 수집과 이용</h2>
              <dl className="grid grid-cols-[6.5rem_1fr] gap-x-4 gap-y-1 text-[15px]">
                <dt className="text-soft">모으는 정보</dt>
                <dd>부를 이름, 상담 내용, 전화번호(적은 경우)</dd>
                <dt className="text-soft">쓰는 목적</dt>
                <dd>상담 글에 답변하고 확인하기</dd>
                <dt className="text-soft">보관 기간</dt>
                <dd>노무사와 정할 예정. 글쓴이는 언제든 지울 수 있습니다.</dd>
                <dt className="text-soft">거부할 권리</dt>
                <dd>동의하지 않으면 글을 남길 수 없지만 전화 상담은 받을 수 있습니다.</dd>
              </dl>
              <label className="flex min-h-12 cursor-pointer items-center gap-3 font-semibold">
                <input type="checkbox" className="size-5 accent-lake" checked={draft.agreed} onChange={(e) => set({ agreed: e.target.checked })} />
                위 내용에 동의합니다
              </label>
            </div>
            <p role="alert" className="font-semibold text-due empty:hidden">
              {missing}
            </p>
            <button type="submit" className="btn bg-lake text-lg text-white hover:bg-lake-deep">
              비밀글 남기기
            </button>
          </form>
        )}
      </div>

      <div {...panel("mine")} className="pt-8">
        {mine ? (
          <div className="flex flex-col gap-7">
            <PostBody post={mine} />
            <section className="flex flex-col gap-2 rounded-lg bg-mist p-5 sm:p-6">
              <h2 className="text-lg font-bold">{OFFICE.person} 노무사의 답변</h2>
              <p className={`whitespace-pre-wrap break-words ${mine.answer ? "" : "text-soft"}`}>{mine.answer || "아직 답변이 없습니다."}</p>
            </section>
            {deleting ? (
              <div className="flex flex-col gap-3 border-t border-line pt-5">
                <p className="font-semibold">글과 답변을 모두 지울까요? 되돌릴 수 없습니다.</p>
                <div className="flex gap-2">
                  <button type="button" onClick={remove} className="btn bg-due text-white">
                    지우기
                  </button>
                  <button type="button" onClick={() => setDeleting(false)} className="btn border border-lake bg-paper text-lake hover:bg-mist">
                    그대로 두기
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setOpenNo("")} className="btn border border-lake bg-paper text-lake hover:bg-mist">
                  글 닫기
                </button>
                <button type="button" onClick={() => setDeleting(true)} className="btn text-due underline">
                  글 지우기
                </button>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={open} className="flex flex-col gap-7">
            <p role="status" className="font-semibold text-lake empty:hidden">
              {deleted && "글과 답변을 지웠습니다."}
            </p>
            <Field label="접수번호">
              <input className="field" autoComplete="off" value={find.no} onChange={(e) => setFind({ ...find, no: e.target.value })} />
            </Field>
            <Field label="글 비밀번호">
              <input type="password" className="field" autoComplete="off" value={find.password} onChange={(e) => setFind({ ...find, password: e.target.value })} />
            </Field>
            <p role="alert" className="font-semibold text-due empty:hidden">
              {findError && "접수번호나 비밀번호가 맞지 않습니다."}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="btn bg-lake text-white hover:bg-lake-deep">
                글 열기
              </button>
              {posts.some((p) => p.no === SAMPLE.no) && (
                <button
                  type="button"
                  onClick={() => {
                    setOpenNo(SAMPLE.no);
                    setFindError(false);
                    setDeleted(false);
                  }}
                  className="btn border border-lake bg-paper text-lake hover:bg-mist"
                >
                  답변된 예시 글 보기
                </button>
              )}
            </div>
          </form>
        )}
      </div>

      <div {...panel("office")} className="pt-8">
        <p className="mb-6 text-soft">노무사가 로그인한 뒤에 보는 화면입니다. 방문자에게는 보이지 않습니다.</p>
        {current ? (
          <form onSubmit={answer} className="flex flex-col gap-7">
            <PostBody post={current} />
            {current.phone && <p>전화번호: {current.phone}</p>}
            <Field label="답변">
              <textarea rows={8} maxLength={5000} className="field" value={reply} onChange={(e) => setReply(e.target.value)} />
            </Field>
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={!reply.trim()} className="btn bg-lake text-white hover:bg-lake-deep disabled:opacity-50">
                답변 올리기
              </button>
              <button type="button" onClick={() => setOfficeNo("")} className="btn border border-lake bg-paper text-lake hover:bg-mist">
                목록으로
              </button>
            </div>
          </form>
        ) : posts.length ? (
          <ul className="border-t-2 border-ink">
            {posts.map((p) => (
              <li key={p.no} className="border-b border-line">
                <button type="button" onClick={() => pick(p)} className="group flex w-full flex-col gap-1 py-4 text-left">
                  <span className="flex flex-wrap justify-between gap-x-4">
                    <span className="text-soft">
                      {p.no} · {label(p)}
                    </span>
                    <Status done={Boolean(p.answer)} />
                  </span>
                  <span className="line-clamp-2 font-semibold group-hover:underline">{p.body}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p>남겨진 글이 없습니다.</p>
        )}
      </div>
    </div>
  );
}
