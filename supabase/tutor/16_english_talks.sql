-- AI 튜터 SQL 16 · AI 영어 친구: 아이마다 하루 5분, 시간은 서버가 잰다
-- 앞 번호 파일(01 아이 프로필)을 실행한 뒤 Supabase SQL Editor에서 실행한다. 여러 번 실행해도 안전하다.
--
-- 대화 한 번이 한 줄이다. 아이가 한 말과 AI가 한 말은 저장하지 않는다.
-- 하루 시간(300초)을 바꾸면 lib/english/talk.ts의 TALK_SECONDS도 같이 바꾼다.

create table if not exists english_talks (
  id uuid primary key default gen_random_uuid(),
  parent_email text not null,
  child_id uuid not null references tutor_children (id) on delete cascade,
  -- 한국 시간 날짜
  day date not null,
  topic text not null check (topic ~ '^[a-z]{2,20}$'),
  started_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  seconds integer not null default 0 check (seconds >= 0),
  -- 아이가 대답한 횟수
  turns integer not null default 0 check (turns >= 0)
);
create index if not exists english_talks_child_day on english_talks (child_id, day);

alter table english_talks enable row level security;

-- 부모는 자기 아이의 기록을 읽기만 한다. 쓰는 것은 아래 함수만 한다 (남은 시간을 고칠 수 없게).
drop policy if exists "english_talks: parent reads" on english_talks;
create policy "english_talks: parent reads" on english_talks for select to authenticated
  using (parent_email = auth.jwt() ->> 'email');
revoke insert, update, delete on english_talks from anon, authenticated;

-- p_talk이 없으면 대화를 시작하고, 있으면 지난번부터 지난 시간을 더한다.
-- p_answer: 아이가 대답했으면 true, 대화를 닫을 때는 false
-- 돌려주는 것: 대화 id(시작할 수 없으면 null), 오늘 남은 초, 오늘 대답한 횟수
--   한 번에 60초까지만 더한다 (자리를 비운 시간을 모두 세지 않게).
--   끝난 지 30분이 넘었거나 날이 바뀐 대화는 이어 할 수 없다.
create or replace function english_talk(p_child uuid, p_email text, p_topic text, p_talk uuid default null, p_answer boolean default true)
returns table (talk uuid, left_seconds integer, turns_today integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  c_limit constant integer := 300;
  v_today date := (now() at time zone 'Asia/Seoul')::date;
  v_talk uuid;
  v_used integer;
  v_turns integer;
  v_count integer;
begin
  -- 자기 아이가 아니면 아무것도 돌려주지 않는다 (서비스 키는 로컬 개발 모드).
  if auth.role() is distinct from 'service_role' and (auth.jwt() ->> 'email') is distinct from p_email then
    return;
  end if;
  if not exists (select 1 from tutor_children c where c.id = p_child and c.parent_email = p_email) then
    return;
  end if;
  -- 두 화면에서 한꺼번에 불러도 차례로 센다.
  perform pg_advisory_xact_lock(hashtextextended('english_talk:' || p_child::text, 0));

  if p_talk is not null then
    update english_talks t set
      seconds = t.seconds + least(60, greatest(0, ceil(extract(epoch from now() - t.last_at))))::integer,
      turns = t.turns + (case when p_answer then 1 else 0 end),
      last_at = now()
    where t.id = p_talk and t.child_id = p_child and t.day = v_today and t.last_at > now() - interval '30 minutes'
    returning t.id into v_talk;
  end if;

  select coalesce(sum(t.seconds), 0), coalesce(sum(t.turns), 0), count(*) into v_used, v_turns, v_count
  from english_talks t where t.child_id = p_child and t.day = v_today;

  -- 시작만 되풀이해 줄이 한없이 늘지 않게 하루 30번까지만
  if p_talk is null and v_used < c_limit and v_count < 30 then
    insert into english_talks (parent_email, child_id, day, topic) values (p_email, p_child, v_today, p_topic) returning id into v_talk;
  end if;
  return query select v_talk, greatest(0, c_limit - v_used), v_turns;
end;
$$;

revoke all on function english_talk(uuid, text, text, uuid, boolean) from public, anon;
grant execute on function english_talk(uuid, text, text, uuid, boolean) to authenticated, service_role;
