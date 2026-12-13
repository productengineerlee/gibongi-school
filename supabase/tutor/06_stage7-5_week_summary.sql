-- AI 튜터 SQL 06 · 7-5: 주간 보고서 요약 문장
-- 앞 번호 파일을 실행한 뒤 Supabase SQL Editor에서 실행한다. 여러 번 실행해도 안전하다.

-- ───────── 7-5: 보고서 요약 문장 ─────────
-- 끝난 주의 주간 보고서 요약 (AI가 집계 숫자만 보고 쓴 3~4문장). 한 번 만들면 다시 부르지 않는다.
create table if not exists tutor_reports (
  id bigint generated always as identity primary key,
  child_id uuid not null references tutor_children (id) on delete cascade,
  kind text not null check (kind in ('week')),
  -- 주간 보고서는 그 주 월요일 (서울 날짜)
  period_start date not null,
  body text not null check (char_length(body) <= 1000),
  model text,
  created_at timestamptz not null default now(),
  unique (child_id, kind, period_start)
);
alter table tutor_reports enable row level security;

drop policy if exists "tutor_reports: parent owns" on tutor_reports;
create policy "tutor_reports: parent owns" on tutor_reports
  for all to authenticated
  using (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'))
  with check (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'));
