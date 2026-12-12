-- 어린이 한자: "아빠 추천" 묶음. 급수와 상관없이 먼저 배우게 하고 싶은 한자.
-- supabase/hanja-daily.sql(관리자 표)을 먼저 실행한 뒤, Supabase SQL Editor에서 한 번 실행한다.
-- 여러 번 실행해도 안전하다.

-- chars = [{ char, hun, eum, strokes, story, words: [{ word, hanja, meaning }] }]
-- after_unit = 이 묶음을 넣을 자리: 'start'(8급 맨 앞), 8급 묶음 id(그 묶음 바로 다음), 'end'(맨 뒤)
create table if not exists hanja_picks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 30),
  chars jsonb not null check (jsonb_typeof(chars) = 'array'),
  after_unit text not null default 'end',
  updated_at timestamptz not null default now()
);

alter table hanja_picks enable row level security;

drop policy if exists "hanja_picks: anyone reads" on hanja_picks;
create policy "hanja_picks: anyone reads" on hanja_picks
  for select
  to anon, authenticated
  using (true);

drop policy if exists "hanja_picks: admins write" on hanja_picks;
create policy "hanja_picks: admins write" on hanja_picks
  for all
  to authenticated
  using (exists (select 1 from hanja_admins a where a.email = auth.jwt() ->> 'email'))
  with check (exists (select 1 from hanja_admins a where a.email = auth.jwt() ->> 'email'));
