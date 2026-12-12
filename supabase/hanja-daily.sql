-- 어린이 한자: 관리자가 날짜별로 고르는 "오늘의 한자".
-- Supabase SQL Editor에서 한 번 실행한다. 여러 번 실행해도 안전하다.

-- 관리자 목록. 이메일은 저장소에 적지 말고 SQL Editor에서 직접 넣는다:
--   insert into hanja_admins (email) values ('관리자 이메일');
create table if not exists hanja_admins (
  email text primary key
);

-- 날짜별 한자 묶음. chars = [{ char, hun, eum, strokes, story, words: [{ word, hanja, meaning }] }]
create table if not exists hanja_daily (
  date date primary key,
  chars jsonb not null check (jsonb_typeof(chars) = 'array'),
  updated_at timestamptz not null default now()
);

alter table hanja_admins enable row level security;
alter table hanja_daily enable row level security;

-- 로그인한 사람은 자기 이메일이 관리자 목록에 있는지만 볼 수 있다.
drop policy if exists "hanja_admins: self read" on hanja_admins;
create policy "hanja_admins: self read" on hanja_admins
  for select
  to authenticated
  using (email = auth.jwt() ->> 'email');

-- 아이 화면은 로그인 없이도 오늘의 한자를 읽는다.
drop policy if exists "hanja_daily: anyone reads" on hanja_daily;
create policy "hanja_daily: anyone reads" on hanja_daily
  for select
  to anon, authenticated
  using (true);

-- 쓰기·고치기·지우기는 관리자만.
drop policy if exists "hanja_daily: admins write" on hanja_daily;
create policy "hanja_daily: admins write" on hanja_daily
  for all
  to authenticated
  using (exists (select 1 from hanja_admins a where a.email = auth.jwt() ->> 'email'))
  with check (exists (select 1 from hanja_admins a where a.email = auth.jwt() ->> 'email'));
