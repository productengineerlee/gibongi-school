-- AI 튜터 SQL 13 · O,X 퀴즈: 도전 기록, 답과 이유, 보상 쿠폰, 부모 설정
-- 앞 번호 파일(01 아이 프로필)을 실행한 뒤 Supabase SQL Editor에서 실행한다. 여러 번 실행해도 안전하다.
-- 채점과 점수는 서버 코드가 한다. 아이가 말한 이유는 글자로만 저장한다 (녹음 파일은 저장하지 않는다).

-- 도전 한 번 (10·20·30문제). retry = 틀린 문제 다시 풀기 (점수 없음)
create table if not exists ox_rounds (
  id uuid primary key default gen_random_uuid(),
  parent_email text not null,
  child_id uuid not null references tutor_children (id) on delete cascade,
  size integer not null check (size between 1 and 30),
  mode text not null default 'normal' check (mode in ('normal', 'retry')),
  question_ids integer[] not null,
  correct integer,
  score integer,
  added_points integer not null default 0,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create index if not exists ox_rounds_child_idx on ox_rounds (child_id, started_at desc);

-- 문제 하나의 답: 고른 답(O, X, T=세모), 서버 채점, 아이가 말하거나 고른 이유
create table if not exists ox_answers (
  id uuid primary key default gen_random_uuid(),
  parent_email text not null,
  round_id uuid not null references ox_rounds (id) on delete cascade,
  child_id uuid not null references tutor_children (id) on delete cascade,
  question_id integer not null,
  choice text not null check (choice in ('O', 'X', 'T')),
  correct boolean not null,
  reason_text text check (char_length(reason_text) <= 300),
  reason_kind text not null default 'none' check (reason_kind in ('voice', 'choice', 'none')),
  created_at timestamptz not null default now(),
  unique (round_id, question_id)
);

create index if not exists ox_answers_child_idx on ox_answers (child_id, created_at desc);

-- 쓴 보상 쿠폰: 쓰면 그만큼 점수가 줄어든다
create table if not exists ox_coupons (
  id uuid primary key default gen_random_uuid(),
  parent_email text not null,
  child_id uuid not null references tutor_children (id) on delete cascade,
  reward text not null,
  cost integer not null check (cost > 0),
  used_at timestamptz not null default now()
);

create index if not exists ox_coupons_child_idx on ox_coupons (child_id, used_at desc);

-- 부모 설정: 쿠폰 PIN(해시만 저장), 무서운 주제 문제 보이기
create table if not exists ox_settings (
  parent_email text primary key,
  pin_hash text,
  show_sensitive boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table ox_rounds enable row level security;
alter table ox_answers enable row level security;
alter table ox_coupons enable row level security;
alter table ox_settings enable row level security;

-- 로그인한 부모는 자기 이메일로 된 기록만 읽고 쓴다. 아이도 자기 아이여야 한다.
drop policy if exists "ox_rounds: parent owns" on ox_rounds;
create policy "ox_rounds: parent owns" on ox_rounds for all to authenticated
  using (parent_email = auth.jwt() ->> 'email')
  with check (parent_email = auth.jwt() ->> 'email'
    and exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'));

drop policy if exists "ox_answers: parent owns" on ox_answers;
create policy "ox_answers: parent owns" on ox_answers for all to authenticated
  using (parent_email = auth.jwt() ->> 'email')
  with check (parent_email = auth.jwt() ->> 'email'
    and exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'));

drop policy if exists "ox_coupons: parent owns" on ox_coupons;
create policy "ox_coupons: parent owns" on ox_coupons for all to authenticated
  using (parent_email = auth.jwt() ->> 'email')
  with check (parent_email = auth.jwt() ->> 'email'
    and exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'));

drop policy if exists "ox_settings: parent owns" on ox_settings;
create policy "ox_settings: parent owns" on ox_settings for all to authenticated
  using (parent_email = auth.jwt() ->> 'email')
  with check (parent_email = auth.jwt() ->> 'email');
