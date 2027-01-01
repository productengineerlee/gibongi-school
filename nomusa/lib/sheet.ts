import { findArea, WHO, type Who } from "./areas";

/** 상담 준비에 적은 내용. 이 화면 안에만 있고 어디에도 저장하거나 보내지 않는다. */
export type Answers = {
  who: Who;
  area: string;
  size: "" | "under5" | "over5" | "unknown";
  joined: string;
  status: "" | "working" | "left";
  happened: string;
  story: string;
  stage: "" | "none" | "asked" | "filed" | "decided";
  papers: string[];
  want: string;
};

export const SIZE = { under5: "5명 미만", over5: "5명 이상", unknown: "잘 모름" } as const;
export const STATUS: Record<Who, { working: string; left: string }> = {
  worker: { working: "다니는 중", left: "그만둠" },
  employer: { working: "직원이 다니는 중", left: "직원이 그만둠" },
};
export const STAGE = { none: "아직 아무것도 안 함", asked: "상대방과 이야기함", filed: "기관에 신고·신청함", decided: "결과를 받음" } as const;

export const showDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return y && m && d ? `${y}년 ${m}월 ${d}일` : "";
};

/** 날짜에 석 달을 더한다. 그달에 없는 날이면 말일로 (11월 30일 → 2월 말일). */
export function addThreeMonths(iso: string): string | null {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return null;
  const month = m - 1 + 3;
  const last = new Date(Date.UTC(y, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, month, Math.min(d, last))).toISOString().slice(0, 10);
}

/** 부당해고 구제신청 기한 안내. 해당하지 않으면 null */
export function dismissalNotice(a: Answers, today: string): { urgent: boolean; text: string } | null {
  if (a.who !== "worker" || a.area !== "dismissal") return null;
  if (a.size === "under5") return { urgent: false, text: "5명 미만 사업장에는 부당해고 구제신청이 적용되지 않습니다. 인원 계산이 맞는지와 다른 방법을 상담에서 확인하세요." };
  const end = addThreeMonths(a.happened);
  if (!end || a.happened > today) return null;
  if (end < today) return { urgent: true, text: `구제신청 기한 3개월이 지난 것으로 보입니다 (${showDate(end)} 무렵). 날짜 계산이 달라질 수 있으니 바로 전화로 확인하세요.` };
  return { urgent: true, text: `구제신청 기한은 ${showDate(end)} 무렵입니다. 정확한 마지막 날은 상담에서 확인하고, 그보다 여유 있게 움직이세요.` };
}

export function sheetRows(a: Answers): [string, string][] {
  const rows: [string, string][] = [
    ["상담받는 사람", WHO[a.who].label],
    ["분야", findArea(a.area)?.name ?? ""],
    ["사업장 인원", a.size && SIZE[a.size]],
    ["입사일", showDate(a.joined)],
    ["현재 상태", a.status && STATUS[a.who][a.status]],
    [a.area === "dismissal" ? "해고된 날" : "일이 있었던 날", showDate(a.happened)],
    ["있었던 일", a.story.trim()],
    ["지금까지 한 일", a.stage && STAGE[a.stage]],
    ["가지고 있는 자료", a.papers.join(", ")],
    ["원하는 결과", a.want.trim()],
  ];
  return rows.filter(([, v]) => v);
}
