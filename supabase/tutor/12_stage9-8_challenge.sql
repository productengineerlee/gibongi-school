-- AI 튜터 SQL 12 · 9-8: 도전 문제를 수업과 보고서에 연결
-- 앞 번호 파일을 실행한 뒤 Supabase SQL Editor에서 실행한다. 여러 번 실행해도 안전하다.
-- 도전 문제는 진도(학습목표 상태)에 반영하지 않는다. 도전 도장과 보고서에만 쓴다.

-- 수업 종류에 '도전 놀이'(challenge)를 더한다: 선행 상한에 닿았거나 다 배운 날, 이미 할 수 있는 목표로 도전 문제를 푼다
alter table tutor_lessons drop constraint if exists tutor_lessons_kind_check;
alter table tutor_lessons add constraint tutor_lessons_kind_check
  check (kind in ('normal', 'quick_check', 'relearn', 'practice', 'challenge'));

-- 수업 속 문제에 '도전 문제'(challenge)를 더한다: 수업 끝 보너스, 도전 놀이
alter table tutor_lesson_items drop constraint if exists tutor_lesson_items_purpose_check;
alter table tutor_lesson_items add constraint tutor_lesson_items_purpose_check
  check (purpose in ('review', 'verify', 'quiz', 'retry', 'closing', 'challenge'));

-- 생각 기록에 도전 문제 풀이를 더한다
alter table tutor_traces drop constraint if exists tutor_traces_kind_check;
alter table tutor_traces add constraint tutor_traces_kind_check
  check (kind in ('step', 'think', 'other_way', 'doubt', 'quiz', 'probe', 'challenge'));

-- 진도 결정 기록에 '도전 놀이'를 더한다
alter table tutor_decisions drop constraint if exists tutor_decisions_decision_check;
alter table tutor_decisions add constraint tutor_decisions_decision_check
  check (decision in ('start', 'skip', 'normal', 'quick_check', 'relearn', 'back', 'verify', 'review', 'no_script', 'limit', 'all_done', 'unit_test', 'challenge'));
