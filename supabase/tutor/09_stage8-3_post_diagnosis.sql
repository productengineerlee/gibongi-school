-- AI 튜터 SQL 09 · 8-3: 사후 진단
-- 앞 번호 파일을 실행한 뒤 Supabase SQL Editor에서 실행한다. 여러 번 실행해도 안전하다.

-- ───────── 8-3: 사후 진단 ─────────
-- 처음 진단과 같은 방식(다른 숫자)으로 다시 재는 놀이. 진도는 바꾸지 않고 전후 비교에만 쓴다 (lib/tutor/post.ts).
alter table tutor_assessments drop constraint if exists tutor_assessments_kind_check;
alter table tutor_assessments add constraint tutor_assessments_kind_check check (kind in ('diagnosis', 'post'));

-- 사후 진단이 시작한 단계 (처음 진단의 경계 단계). 처음 진단은 비워 둔다.
alter table tutor_assessments add column if not exists start_stage smallint check (start_stage between 0 and 2);

-- 부모가 '사후 진단 하기'를 누른 때. 이 뒤에 시작한 사후 진단이 없으면 아이 홈에 놀이 버튼이 뜬다.
alter table tutor_children add column if not exists post_requested_at timestamptz;
