-- AI 튜터 SQL 03 · 5단계: 수업 대본과 AI 사용 기록
-- 앞 번호 파일을 실행한 뒤 Supabase SQL Editor에서 실행한다. 여러 번 실행해도 안전하다.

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
