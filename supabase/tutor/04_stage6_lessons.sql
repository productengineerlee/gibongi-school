-- AI 튜터 SQL 04 · 6단계: 수업 (진도·수업 기록·생각 기록·걱정 표시)
-- 앞 번호 파일을 실행한 뒤 Supabase SQL Editor에서 실행한다. 여러 번 실행해도 안전하다.

-- ───────── 6단계: 수업 (진도·수업 기록·생각 기록·걱정 표시) ─────────
-- 모든 표는 아이(tutor_children)에 묶이고, 그 아이의 부모만 읽고 쓴다.
-- 진도 결정과 채점은 서버 코드(lib/tutor/progression.ts 등)가 하고, 여기에는 결과와 이유만 남긴다.

-- 학습목표별 상태. 처음에는 진단 결과로 채우고, 수업·복습·빠른 확인이 고친다.
create table if not exists tutor_mastery (
  child_id uuid not null references tutor_children (id) on delete cascade,
  objective_id text not null,
  calc_level text not null default 'not_yet' check (calc_level in ('not_yet', 'practicing', 'can')),
  calc_evidence text not null default 'unknown' check (calc_evidence in ('confirmed', 'inferred', 'unknown')),
  think_level text not null default 'not_yet' check (think_level in ('not_yet', 'practicing', 'can')),
  think_evidence text not null default 'unknown' check (think_evidence in ('confirmed', 'inferred', 'unknown')),
  -- 아직 해결되지 않은 오개념 번호 (예: 0-1-1:a)
  misconceptions text[] not null default '{}',
  -- 이 목표의 수업을 완료하지 못하고 끝낸 횟수 (2번이면 선수 목표로 되돌아간다). 완료하면 0
  failed_lessons integer not null default 0,
  last_practiced_at timestamptz,
  -- 간격을 둔 복습 날짜 (완료 며칠 뒤)
  review_due_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (child_id, objective_id)
);

-- 하루 수업 (서울 날짜 기준 아이마다 하루 한 줄). 활동 시간은 오래 멈춘 시간을 빼고 센다.
create table if not exists tutor_sessions (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references tutor_children (id) on delete cascade,
  day date not null,
  active_seconds integer not null default 0 check (active_seconds >= 0),
  started_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  -- time = 하루 시간이 됨, tired = 지친 신호로 일찍 마무리, done = 할 것을 다 함
  end_reason text check (end_reason in ('time', 'tired', 'done')),
  unique (child_id, day)
);

-- 차시 한 번. 대본은 승인된 버전을 시작할 때 정해 두고 끝날 때까지 그 버전을 쓴다.
create table if not exists tutor_lessons (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references tutor_children (id) on delete cascade,
  session_id uuid references tutor_sessions (id) on delete set null,
  objective_id text not null,
  script_id uuid references tutor_scripts (id) on delete set null,
  script_version integer,
  -- normal = 정상 수업, quick_check = 빠른 확인, relearn = 다시 배우기, practice = 대본 없이 복습 놀이
  kind text not null check (kind in ('normal', 'quick_check', 'relearn', 'practice')),
  status text not null default 'in_progress' check (status in ('in_progress', 'passed', 'not_passed', 'stopped')),
  -- 지금 하고 있는 수업 단계와 단계 안의 위치 (lib/tutor/lesson.ts)
  phase text not null default 'start',
  state jsonb not null default '{}',
  seed bigint not null,
  result jsonb,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists tutor_lessons_child_idx on tutor_lessons (child_id, started_at desc);

-- 수업 속 문제 (복습·빠른 확인·퀴즈·마무리). 정답은 저장하지 않는다: 문제 틀과 씨앗으로 서버가 다시 만들어 채점한다.
create table if not exists tutor_lesson_items (
  lesson_id uuid not null references tutor_lessons (id) on delete cascade,
  idx integer not null,
  purpose text not null check (purpose in ('review', 'verify', 'quiz', 'retry', 'closing')),
  objective_id text not null,
  template_id text not null,
  item_seed bigint not null,
  level integer not null default 2 check (level between 1 and 3),
  story boolean not null default false,
  target text not null default 'calc' check (target in ('calc', 'think')),
  given text,
  seconds real,
  counted_one_by_one boolean not null default false,
  refused boolean not null default false,
  -- 힌트 사다리에서 어디까지 갔는지 (0 = 힌트 없이, 4 = L4, 5 = 서버가 정답과 풀이를 보여 줌)
  hint_level integer not null default 0 check (hint_level between 0 and 5),
  verdict text check (verdict in ('strong', 'weak', 'wrong')),
  misconception_id text,
  shown_at timestamptz not null default now(),
  answered_at timestamptz,
  primary key (lesson_id, idx)
);

-- 생각 기록: 무엇을 틀렸는지보다 왜 그렇게 생각했는지.
create table if not exists tutor_traces (
  id bigint generated always as identity primary key,
  child_id uuid not null references tutor_children (id) on delete cascade,
  lesson_id uuid references tutor_lessons (id) on delete cascade,
  objective_id text not null,
  item_idx integer,
  kind text not null check (kind in ('step', 'think', 'other_way', 'doubt', 'quiz', 'probe')),
  -- 행동 기록 (누른 순서, 걸린 초, 고쳐 쓴 답 등)
  action jsonb not null default '{}',
  -- 아이가 고른 방법·생각 버튼
  chosen text,
  -- 생각을 말하는 사다리 단계 (1 고르기, 2 보여 주기, 3 문장 채우기, 4 내 말로)
  ladder_level integer check (ladder_level between 1 and 4),
  -- 고른 생각이 이치에 맞는지 (대본의 sound 값)
  sound boolean,
  -- AI가 오개념 목록에서 고른 해석 (추정이라 서버 판정과 따로 둔다)
  ai_reading text,
  misconception_id text,
  resolved boolean,
  created_at timestamptz not null default now()
);
create index if not exists tutor_traces_child_idx on tutor_traces (child_id, created_at desc);

-- 진도 결정과 이유 (보고서에 그대로 보여 준다).
create table if not exists tutor_decisions (
  id bigint generated always as identity primary key,
  child_id uuid not null references tutor_children (id) on delete cascade,
  objective_id text,
  decision text not null check (decision in ('start', 'skip', 'normal', 'quick_check', 'relearn', 'back', 'verify', 'review', 'no_script', 'limit', 'all_done')),
  reason text not null,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists tutor_decisions_child_idx on tutor_decisions (child_id, created_at desc);

-- 수업 밖 걱정 이야기 표시. 아이 말은 개인정보를 가린 짧은 한 줄만 남긴다.
create table if not exists tutor_flags (
  id bigint generated always as identity primary key,
  child_id uuid not null references tutor_children (id) on delete cascade,
  lesson_id uuid references tutor_lessons (id) on delete set null,
  kind text not null check (kind in ('worry')),
  excerpt text check (char_length(excerpt) <= 200),
  seen_at timestamptz,
  created_at timestamptz not null default now()
);

alter table tutor_mastery enable row level security;
alter table tutor_sessions enable row level security;
alter table tutor_lessons enable row level security;
alter table tutor_lesson_items enable row level security;
alter table tutor_traces enable row level security;
alter table tutor_decisions enable row level security;
alter table tutor_flags enable row level security;

drop policy if exists "tutor_mastery: parent owns" on tutor_mastery;
create policy "tutor_mastery: parent owns" on tutor_mastery
  for all to authenticated
  using (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'))
  with check (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'));

drop policy if exists "tutor_sessions: parent owns" on tutor_sessions;
create policy "tutor_sessions: parent owns" on tutor_sessions
  for all to authenticated
  using (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'))
  with check (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'));

drop policy if exists "tutor_lessons: parent owns" on tutor_lessons;
create policy "tutor_lessons: parent owns" on tutor_lessons
  for all to authenticated
  using (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'))
  with check (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'));

drop policy if exists "tutor_lesson_items: parent owns" on tutor_lesson_items;
create policy "tutor_lesson_items: parent owns" on tutor_lesson_items
  for all to authenticated
  using (exists (
    select 1 from tutor_lessons l join tutor_children c on c.id = l.child_id
    where l.id = lesson_id and c.parent_email = auth.jwt() ->> 'email'
  ))
  with check (exists (
    select 1 from tutor_lessons l join tutor_children c on c.id = l.child_id
    where l.id = lesson_id and c.parent_email = auth.jwt() ->> 'email'
  ));

drop policy if exists "tutor_traces: parent owns" on tutor_traces;
create policy "tutor_traces: parent owns" on tutor_traces
  for all to authenticated
  using (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'))
  with check (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'));

drop policy if exists "tutor_decisions: parent owns" on tutor_decisions;
create policy "tutor_decisions: parent owns" on tutor_decisions
  for all to authenticated
  using (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'))
  with check (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'));

drop policy if exists "tutor_flags: parent owns" on tutor_flags;
create policy "tutor_flags: parent owns" on tutor_flags
  for all to authenticated
  using (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'))
  with check (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'));

-- 오늘(서울 날짜) 사용량 합계: 이 아이의 AI 호출 수·비용과 서비스 전체 비용.
-- tutor_usage는 관리자만 읽을 수 있어서, 한도 확인에 필요한 합계만 이 함수로 돌려준다.
-- 자기 아이가 아니면 아무것도 돌려주지 않는다 (서비스 키로 부르면 확인을 건너뛴다: 로컬 개발 모드).
create or replace function tutor_usage_today(p_child uuid)
returns table (child_calls integer, child_cost_usd numeric, total_cost_usd numeric)
language sql
stable
security definer
set search_path = public
as $$
  with since as (
    select (date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul') as t
  )
  select
    (select count(*)::integer from tutor_usage u, since where u.child_id = p_child and u.created_at >= since.t),
    (select coalesce(sum(u.cost_usd), 0) from tutor_usage u, since where u.child_id = p_child and u.created_at >= since.t),
    (select coalesce(sum(u.cost_usd), 0) from tutor_usage u, since where u.created_at >= since.t)
  where auth.role() = 'service_role'
     or exists (select 1 from tutor_children c where c.id = p_child and c.parent_email = auth.jwt() ->> 'email');
$$;
revoke all on function tutor_usage_today(uuid) from public;
grant execute on function tutor_usage_today(uuid) to authenticated, service_role;
