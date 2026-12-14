-- AI 튜터 SQL 11 · 9-2: 2학년 과정 (3단계 2학년 1학기, 4단계 2학년 2학기)
-- 앞 번호 파일을 실행한 뒤 Supabase SQL Editor에서 실행한다. 여러 번 실행해도 안전하다.

-- 선행 범위(부모가 정하는 상한)를 2학년 끝(4단계)까지
alter table tutor_children drop constraint if exists tutor_children_max_stage_check;
alter table tutor_children add constraint tutor_children_max_stage_check check (max_stage between 0 and 4);

-- 사후 진단 시작 단계도 0~4 (처음 진단의 경계 단계가 2학년일 수 있다)
alter table tutor_assessments drop constraint if exists tutor_assessments_start_stage_check;
alter table tutor_assessments add constraint tutor_assessments_start_stage_check check (start_stage between 0 and 4);
