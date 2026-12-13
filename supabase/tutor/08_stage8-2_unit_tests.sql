-- AI 튜터 SQL 08 · 8-2: 단원 평가
-- 앞 번호 파일을 실행한 뒤 Supabase SQL Editor에서 실행한다. 여러 번 실행해도 안전하다.

-- ───────── 8-2: 단원 평가 ─────────
-- 한 단원을 다 배운 뒤 보는 짧은 평가 (규칙: lib/tutor/unit-test.ts). 정답은 저장하지 않는다: 틀·난이도·씨앗으로 서버가 다시 만든다.
create table if not exists tutor_unit_tests (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references tutor_children (id) on delete cascade,
  -- 단원 열쇠 "단계-단원", 예: 0-1
  unit text not null check (unit ~ '^[0-9]+-[0-9]+$'),
  -- 지난 평가에서 놓친 목표만 다시 보는 평가
  retest boolean not null default false,
  objectives text[] not null,
  seed bigint not null,
  -- in_progress = 하는 중, finished = 끝, stopped = 그만둠 (진도에 반영하지 않음)
  status text not null default 'in_progress' check (status in ('in_progress', 'finished', 'stopped')),
  -- lib/tutor/unit-test.ts의 UnitTestResult
  result jsonb,
  -- 놓친 목표 (계산이나 생각). 비었으면 통과
  missed text[] not null default '{}',
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create index if not exists tutor_unit_tests_child_idx on tutor_unit_tests (child_id, started_at desc);

create table if not exists tutor_unit_test_items (
  test_id uuid not null references tutor_unit_tests (id) on delete cascade,
  idx integer not null,
  objective_id text not null,
  template_id text not null,
  item_seed bigint not null,
  level integer not null check (level between 1 and 3),
  target text not null check (target in ('calc', 'think')),
  given text,
  seconds real,
  counted_one_by_one boolean not null default false,
  hint_level integer not null default 0,
  verdict text check (verdict in ('strong', 'weak', 'wrong')),
  misconception_id text,
  answered_at timestamptz,
  primary key (test_id, idx)
);

alter table tutor_unit_tests enable row level security;
alter table tutor_unit_test_items enable row level security;

drop policy if exists "tutor_unit_tests: parent owns" on tutor_unit_tests;
create policy "tutor_unit_tests: parent owns" on tutor_unit_tests
  for all to authenticated
  using (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'))
  with check (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'));

drop policy if exists "tutor_unit_test_items: parent owns" on tutor_unit_test_items;
create policy "tutor_unit_test_items: parent owns" on tutor_unit_test_items
  for all to authenticated
  using (exists (
    select 1 from tutor_unit_tests t join tutor_children c on c.id = t.child_id
    where t.id = test_id and c.parent_email = auth.jwt() ->> 'email'))
  with check (exists (
    select 1 from tutor_unit_tests t join tutor_children c on c.id = t.child_id
    where t.id = test_id and c.parent_email = auth.jwt() ->> 'email'));

-- 진도 결정 기록에 '단원 평가'를 더한다
alter table tutor_decisions drop constraint if exists tutor_decisions_decision_check;
alter table tutor_decisions add constraint tutor_decisions_decision_check
  check (decision in ('start', 'skip', 'normal', 'quick_check', 'relearn', 'back', 'verify', 'review', 'no_script', 'limit', 'all_done', 'unit_test'));
