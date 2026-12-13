-- AI 튜터: 아이 프로필 (개발 3단계).
-- Supabase SQL Editor에서 한 번 실행한다. 여러 번 실행해도 안전하다.
-- 다음 단계의 표(진단 결과, 수업 기록, 사용량 등)는 그 단계에서 이 파일에 덧붙인다.
--
-- 개인정보: 아이는 실명이 아니라 별명과 학년만 저장한다. 부모 이메일 아래에 둔다.

create table if not exists tutor_children (
  id uuid primary key default gen_random_uuid(),
  parent_email text not null,
  nickname text not null check (char_length(nickname) between 1 and 10),
  grade text not null check (grade in ('preschool', 'g1', 'g2')),
  -- 말·글 방식: voice = 음성 중심, text = 짧은 글 + 음성
  voice_mode text not null default 'voice' check (voice_mode in ('voice', 'text')),
  daily_minutes integer not null default 15 check (daily_minutes in (10, 15, 20)),
  -- 선행 허용 상한 (커리큘럼 단계): 1 = 1학년 1학기까지, 2 = 1학년 끝까지
  max_stage integer not null default 2 check (max_stage between 0 and 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tutor_children_parent_idx on tutor_children (parent_email);

alter table tutor_children enable row level security;

-- 로그인한 부모는 자기 아이 프로필만 읽고, 만들고, 고치고, 지울 수 있다.
drop policy if exists "tutor_children: parent owns" on tutor_children;
create policy "tutor_children: parent owns" on tutor_children
  for all
  to authenticated
  using (parent_email = auth.jwt() ->> 'email')
  with check (parent_email = auth.jwt() ->> 'email');

-- ───────────── 개발 4단계: 진단 ─────────────
-- 부모 화면의 "진단 다시 하기"를 누른 때. 이 뒤에 끝난 진단이 없으면 새 진단을 할 수 있다.
alter table tutor_children add column if not exists diagnosis_requested_at timestamptz;

create table if not exists tutor_assessments (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references tutor_children (id) on delete cascade,
  kind text not null default 'diagnosis' check (kind in ('diagnosis')),
  -- in_progress = 하는 중, finished = 끝, abandoned = 24시간 넘게 멈춰 버려짐
  status text not null default 'in_progress' check (status in ('in_progress', 'finished', 'abandoned')),
  seed bigint not null,
  stop_reason text check (stop_reason in ('wrong_streak', 'refused', 'hesitation')),
  -- 목표 상태·출발점 (lib/tutor/assessment.ts의 DiagnosisResult)
  result jsonb,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create index if not exists tutor_assessments_child_idx on tutor_assessments (child_id, started_at desc);

-- 문항 한 줄. 정답은 저장하지 않는다: 같은 칸·씨앗으로 서버가 문항을 다시 만들어 채점한다.
create table if not exists tutor_assessment_items (
  assessment_id uuid not null references tutor_assessments (id) on delete cascade,
  idx integer not null,
  module_id text not null,
  slot_id text not null,
  item_seed bigint not null,
  objective_id text not null,
  target text not null check (target in ('calc', 'think')),
  given text,
  seconds real,
  counted_one_by_one boolean not null default false,
  refused boolean not null default false,
  verdict text check (verdict in ('strong', 'weak', 'wrong')),
  misconception_id text,
  shown_at timestamptz not null default now(),
  answered_at timestamptz,
  primary key (assessment_id, idx)
);

alter table tutor_assessments enable row level security;
alter table tutor_assessment_items enable row level security;

drop policy if exists "tutor_assessments: parent owns" on tutor_assessments;
create policy "tutor_assessments: parent owns" on tutor_assessments
  for all
  to authenticated
  using (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'))
  with check (exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'));

drop policy if exists "tutor_assessment_items: parent owns" on tutor_assessment_items;
create policy "tutor_assessment_items: parent owns" on tutor_assessment_items
  for all
  to authenticated
  using (exists (
    select 1 from tutor_assessments a join tutor_children c on c.id = a.child_id
    where a.id = assessment_id and c.parent_email = auth.jwt() ->> 'email'
  ))
  with check (exists (
    select 1 from tutor_assessments a join tutor_children c on c.id = a.child_id
    where a.id = assessment_id and c.parent_email = auth.jwt() ->> 'email'
  ));

-- ───────── 5단계: 수업 대본과 AI 사용 기록 ─────────
-- 대본은 모든 아이가 함께 쓰는 공용 콘텐츠라, 만들고 승인하는 것은 관리자만 한다.
-- 관리자 목록은 어린이 한자의 hanja_admins를 함께 쓴다 (없으면 여기서 만든다).
-- 이메일은 저장소에 적지 말고 SQL Editor에서 직접 넣는다:
--   insert into hanja_admins (email) values ('관리자 이메일') on conflict do nothing;
create table if not exists hanja_admins (
  email text primary key
);
alter table hanja_admins enable row level security;
drop policy if exists "hanja_admins: self read" on hanja_admins;
create policy "hanja_admins: self read" on hanja_admins
  for select
  to authenticated
  using (email = auth.jwt() ->> 'email');

-- 차시(학습목표)별 대본. 고칠 때마다 새 버전을 쌓고, 승인된 것은 목표마다 하나만.
create table if not exists tutor_scripts (
  id uuid primary key default gen_random_uuid(),
  objective_id text not null,
  version int not null check (version >= 1),
  status text not null default 'draft' check (status in ('draft', 'approved', 'archived')),
  script jsonb not null,
  lint jsonb not null default '[]',
  model text not null,
  note text check (char_length(note) <= 500),
  created_by text not null,
  created_at timestamptz not null default now(),
  approved_by text,
  approved_at timestamptz,
  unique (objective_id, version)
);
create unique index if not exists tutor_scripts_one_approved on tutor_scripts (objective_id) where status = 'approved';

-- AI 호출 기록: 용도·모델·토큰·비용. 사용 한도와 비용 확인의 기초.
create table if not exists tutor_usage (
  id bigint generated always as identity primary key,
  purpose text not null,
  objective_id text,
  child_id uuid references tutor_children (id) on delete set null,
  model text not null,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  cache_read_tokens int not null default 0,
  cache_write_tokens int not null default 0,
  cost_usd numeric(10, 5) not null default 0,
  ok boolean not null default true,
  error text,
  created_by text not null,
  created_at timestamptz not null default now()
);
create index if not exists tutor_usage_created_at on tutor_usage (created_at);

alter table tutor_scripts enable row level security;
alter table tutor_usage enable row level security;

-- 승인된 대본은 로그인한 부모 누구나 읽는다 (수업에서 씀). 관리자는 초안까지 모두 읽고 쓴다.
drop policy if exists "tutor_scripts: read approved" on tutor_scripts;
create policy "tutor_scripts: read approved" on tutor_scripts
  for select
  to authenticated
  using (status = 'approved');

drop policy if exists "tutor_scripts: admin all" on tutor_scripts;
create policy "tutor_scripts: admin all" on tutor_scripts
  for all
  to authenticated
  using (exists (select 1 from hanja_admins a where a.email = auth.jwt() ->> 'email'))
  with check (exists (select 1 from hanja_admins a where a.email = auth.jwt() ->> 'email'));

-- 사용 기록: 자기 이름으로만 쓰고, 읽기는 관리자만.
drop policy if exists "tutor_usage: insert own" on tutor_usage;
create policy "tutor_usage: insert own" on tutor_usage
  for insert
  to authenticated
  with check (created_by = auth.jwt() ->> 'email');

drop policy if exists "tutor_usage: admin read" on tutor_usage;
create policy "tutor_usage: admin read" on tutor_usage
  for select
  to authenticated
  using (exists (select 1 from hanja_admins a where a.email = auth.jwt() ->> 'email'));
