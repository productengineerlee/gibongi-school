-- AI 튜터 SQL 10 · 8-6: 결과보고서 요약 문장
-- 앞 번호 파일을 실행한 뒤 Supabase SQL Editor에서 실행한다. 여러 번 실행해도 안전하다.

-- 단원·학기 결과보고서 맨 위 요약 (AI가 비교 결과 숫자만 보고 쓴 3~4문장). 한 번 만들면 다시 부르지 않는다.
-- ref: 단원 결과는 '단원@마지막 평가 끝난 시각'(다시 보기 평가가 끝나면 새로 씀), 학기 결과는 사후 진단 id.
create table if not exists tutor_result_reports (
  id bigint generated always as identity primary key,
  child_id uuid not null references tutor_children (id) on delete cascade,
  kind text not null check (kind in ('unit', 'term')),
  ref text not null check (char_length(ref) <= 100),
  body text not null check (char_length(body) <= 1000),
  model text,
  created_at timestamptz not null default now(),
  unique (child_id, kind, ref)
);
alter table tutor_result_reports enable row level security;

drop policy if exists "tutor_result_reports: parent owns" on tutor_result_reports;
create policy "tutor_result_reports: parent owns" on tutor_result_reports
  for all to authenticated
  using (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'))
  with check (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'));
