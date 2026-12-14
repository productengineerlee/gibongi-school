import Link from "next/link";
import { notFound } from "next/navigation";
import { DevDiagnosis, ItemGallery } from "@/components/tutor/DevDiagnosis";
import { DevUnitTest } from "@/components/tutor/DevUnitTest";
import { ScriptReview } from "@/components/tutor/ScriptReview";
import { QuizGallery } from "@/components/tutor/QuizGallery";
import { lintScript, sceneData, sceneKindsFor, sceneProblems } from "@/lib/tutor/script";
import { objectiveById } from "@/lib/tutor/curriculum";
import { Scene } from "@/components/tutor/Scene";
import { SAMPLE_OBJECTIVE, SAMPLE_SCRIPT, SCENE_SAMPLES } from "@/lib/tutor/script-sample";
import { TodayCard, todayLine } from "@/components/tutor/TodayCard";
import type { TodayView } from "@/lib/tutor/lesson-store";
import { TEMPLATES } from "@/lib/tutor/diagnosis";

/** 오늘의 수업 카드 견본 (DB 없이 진도 엔진 결과 모양만) */
const TODAY_SAMPLES: [string, Extract<TodayView, { ok: true }>][] = [
  [
    "대본 있음 · 빠른 확인",
    {
      ok: true,
      minutesLeft: 15,
      practiceItems: 3,
      script: { id: "dev", version: 1, title: "사과를 하나씩 세어 봐요" },
      plan: { kind: "lesson", objectiveId: "0-1-1", lessonKind: "quick_check", reason: "계산은 진단에서 확인됐지만 이유·방법 설명은 아직이라, 짧게 확인하고 생각 말하기 중심으로 해요.", backFrom: null, verify: [], reviews: ["0-1-6"], skipped: [] },
    },
  ],
  [
    "대본 없음",
    {
      ok: true,
      minutesLeft: 8,
      practiceItems: 3,
      script: null,
      plan: { kind: "lesson", objectiveId: "0-1-2", lessonKind: "normal", reason: "진단에서 아직 어려워해서 정상 수업으로 배워요.", backFrom: null, verify: ["0-1-1"], reviews: [], skipped: [] },
    },
  ],
  [
    "대본 차시 목록 밖 · 시간 다 씀",
    {
      ok: true,
      minutesLeft: 0,
      practiceItems: 3,
      script: null,
      plan: { kind: "lesson", objectiveId: "2-1-2", lessonKind: "normal", reason: "계산을 연습하는 중이라 정상 수업으로 배워요.", backFrom: null, verify: ["0-1-1", "0-1-2"], reviews: [], skipped: [] },
    },
  ],
  [
    "단원 평가 있음",
    {
      ok: true,
      minutesLeft: 12,
      practiceItems: 0,
      script: { id: "dev", version: 1, title: "1부터 5까지 읽고 쓰기" },
      plan: { kind: "lesson", objectiveId: "1-1-1", lessonKind: "normal", reason: "아직 확인하지 않은 목표라 정상 수업으로 배워요.", backFrom: null, verify: [], reviews: [], skipped: [] },
      unitTest: { unit: "0-1", title: "5까지의 수와 모양", objectives: ["0-1-1", "0-1-2", "0-1-3", "0-1-4", "0-1-5", "0-1-6"], retest: false, reason: "‘5까지의 수와 모양’ 단원의 목표를 모두 끝내서, 짧은 단원 평가로 잘 남아 있는지 확인해요." },
    },
  ],
  [
    "선행 상한 · 도전 놀이 오늘 함",
    { ok: true, minutesLeft: 15, practiceItems: 0, script: null, plan: { kind: "limit", reason: "부모님이 정한 선행 상한(1학년 1학기)까지 모두 배웠어요.", verify: [], reviews: [] } },
  ],
  [
    "선행 상한 · 도전 놀이",
    {
      ok: true,
      minutesLeft: 15,
      practiceItems: 0,
      script: null,
      plan: { kind: "limit", reason: "부모님이 정한 선행 상한(1학년 1학기)까지 모두 배웠어요.", verify: [], reviews: [] },
      challenge: { objectiveIds: ["1-3-7", "1-3-5", "1-3-3", "1-1-6"], reason: "부모님이 정한 선행 상한(1학년 1학기)까지 모두 배웠어요. 오늘은 이미 할 수 있는 목표로 도전 문제를 풀어요 (진도에는 반영하지 않아요)." },
    },
  ],
];

/** 개발용 진단 미리보기. 배포 사이트(production)에서는 열리지 않는다 */
export default function TutorDevPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  return <DevBody searchParams={searchParams} />;
}

async function DevBody({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-6 py-8">
      <div className="flex gap-4 px-4 text-sm">
        <Link href="/tutor/dev" className="underline">진단 돌려 보기</Link>
        <Link href="/tutor/dev?view=gallery" className="underline">진단 문항 {Object.keys(TEMPLATES).length}종</Link>
        <Link href="/tutor/dev?view=script" className="underline">대본 검토 (견본)</Link>
        <Link href="/tutor/dev?view=scenes" className="underline">대본 그림 {SCENE_SAMPLES.length}종</Link>
        <Link href="/tutor/dev?view=today" className="underline">오늘의 수업 카드</Link>
        <Link href="/tutor/dev?view=items" className="underline">수업 퀴즈 문제</Link>
        <Link href="/tutor/dev?view=unit" className="underline">단원 놀이</Link>
      </div>
      {view === "gallery" && <ItemGallery />}
      {view === "items" && <QuizGallery />}
      {view === "unit" && <DevUnitTest />}
      {view === "scenes" && <ScriptScenes />}
      {view === "script" && (
        <div className="flex flex-col gap-3 px-4">
          <p className="text-sm text-[var(--ink-soft)]">사람이 쓴 견본 대본({SAMPLE_OBJECTIVE})으로 본 검토 화면이에요. 여기서 저장하면 로그인 안내가 나와요.</p>
          <ScriptReview scriptId="dev" script={SAMPLE_SCRIPT} lint={lintScript(SAMPLE_SCRIPT, SAMPLE_OBJECTIVE)} editable />
        </div>
      )}
      {view === "today" && (
        <div className="flex flex-col gap-6 px-4">
          {TODAY_SAMPLES.map(([label, v]) => (
            <div key={label} className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-[var(--ink)]">
                {label} — &ldquo;{todayLine(v)}&rdquo;
              </p>
              <TodayCard view={v} childId="dev" />
            </div>
          ))}
        </div>
      )}
      {!view && <DevDiagnosis />}
    </div>
  );
}

/** 대본 그림 견본: 종류마다 하나씩, 그 단원에서 쓰는 그림인지와 검사 결과를 함께 */
function ScriptScenes() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {SCENE_SAMPLES.map(({ kind, objectiveId, scene }) => {
        const data = sceneData(scene);
        const problem = sceneProblems(scene);
        const inUnit = sceneKindsFor(objectiveById(objectiveId)).includes(kind);
        return (
          <div key={kind} data-scene={kind} className="flex flex-col items-center gap-2 rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="self-start text-sm text-[var(--ink-soft)]">
              <span className="font-mono-num font-bold">{kind}</span> · {objectiveId} {inUnit ? "" : "· 단원 그림 아님"}
              {problem && <span className="text-[var(--redpen)]"> · {problem}</span>}
            </p>
            {data ? <Scene scene={data} /> : <span className="text-[var(--ink-faint)]">그림 없음</span>}
            {(kind === "shapes" || kind === "solids") && <span className="text-xs text-[var(--ink-faint)]">보기 버튼이 그림이에요</span>}
          </div>
        );
      })}
    </div>
  );
}
