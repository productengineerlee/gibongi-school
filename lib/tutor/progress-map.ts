/**
 * 진도 지도: 단계 → 단원 → 학습목표. 학습목표 상태(tutor_mastery)만으로 만드는 순수 함수.
 * - 부모용: 목표마다 계산·생각 수준과 근거, 남은 오개념, 복습 날짜.
 * - 아이용: 단원마다 별 0~3개 (끝낸 목표 비율).
 */

import { OBJECTIVES, STAGES, UNITS, type StageId } from "./curriculum";
import type { Status } from "./diagnosis";
import { isDone, type MasteryMap } from "./progression";

export type MapObjective = {
  id: string;
  calc: string;
  think: string;
  calcStatus: Status;
  thinkStatus: Status;
  /** 계산·생각 모두 직접 확인된 '할 수 있어요' */
  done: boolean;
  /** 배우는 중: 직접 확인했는데 아직 끝나지 않음 */
  learning: boolean;
  /** 남은 오개념 문장 */
  misconceptions: string[];
  reviewDueAt: string | null;
};

export type MapUnit = {
  stage: StageId;
  no: number;
  title: string;
  done: number;
  total: number;
  stars: 0 | 1 | 2 | 3;
  objectives: MapObjective[];
};

export type MapStage = {
  stage: StageId;
  title: string;
  allowed: boolean;
  done: number;
  total: number;
  units: MapUnit[];
};

/** 끝낸 비율 → 별. 하나라도 끝내면 1개, 2/3 이상 2개, 모두 3개 */
export function unitStars(done: number, total: number): 0 | 1 | 2 | 3 {
  if (total === 0 || done === 0) return 0;
  if (done >= total) return 3;
  return done * 3 >= total * 2 ? 2 : 1;
}

export function buildProgressMap(mastery: MasteryMap, maxStage: number): MapStage[] {
  return STAGES.map((s) => {
    const units: MapUnit[] = UNITS.filter((u) => u.stage === s.id).map((u) => {
      const objectives: MapObjective[] = OBJECTIVES.filter((o) => o.stage === u.stage && o.unit === u.no).map((o) => {
        const m = mastery.get(o.id)!;
        const done = isDone(m);
        const texts = new Map(o.misconceptions.map((x) => [x.id, x.text]));
        return {
          id: o.id,
          calc: o.calc,
          think: o.think,
          calcStatus: m.calc,
          thinkStatus: m.think,
          done,
          learning: !done && (m.calc.evidence === "confirmed" || m.think.evidence === "confirmed" || m.lastPracticedAt !== null),
          misconceptions: m.misconceptions.map((id) => texts.get(id)).filter((t): t is string => Boolean(t)),
          reviewDueAt: m.reviewDueAt,
        };
      });
      const done = objectives.filter((o) => o.done).length;
      return {
        stage: u.stage,
        no: u.no,
        title: u.title,
        done,
        total: objectives.length,
        stars: unitStars(done, objectives.length),
        objectives,
      };
    });
    return {
      stage: s.id,
      title: s.title,
      allowed: s.id <= maxStage,
      done: units.reduce((n, u) => n + u.done, 0),
      total: units.reduce((n, u) => n + u.total, 0),
      units,
    };
  });
}
