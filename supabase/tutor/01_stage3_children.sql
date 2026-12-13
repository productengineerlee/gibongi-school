-- AI 튜터 SQL 01 · 개발 3단계: 아이 프로필
-- Supabase SQL Editor에서 실행한다. 여러 번 실행해도 안전하다.
-- 처음 만드는 DB면 supabase/tutor/의 파일을 번호 순서대로 모두 실행하고, 이미 쓰는 DB면 새로 생긴 파일만 실행한다.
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
