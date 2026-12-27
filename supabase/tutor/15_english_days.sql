-- AI 튜터 SQL 15 · 어린이 영어 출석과 점수: 아이마다 하루 한 줄
-- 앞 번호 파일(01 아이 프로필)을 실행한 뒤 Supabase SQL Editor에서 실행한다. 여러 번 실행해도 안전하다.
--
-- 점수는 O,X 퀴즈 점수와 합쳐 쓴다: ox_rounds 점수 + english_days 점수 − ox_coupons (lib/ox/store.ts의 loadBalance).
-- 출석과 점수는 아래 기록에서 DB가 계산한다. 규칙을 바꾸면 lib/english/rewards.ts도 같이 바꾼다.

create table if not exists english_days (
  parent_email text not null,
  child_id uuid not null references tutor_children (id) on delete cascade,
  -- 한국 시간 날짜
  day date not null,
  -- 기기마다 공부한 시간(초). 합친 값이 active_seconds
  devices jsonb not null default '{}'::jsonb,
  active_seconds integer not null default 0 check (active_seconds between 0 and 86400),
  -- 따라 말한 카드 (w:cat 단어, s:cat 문장)
  says text[] not null default '{}',
  -- 오늘의 학습을 마침, 복습을 모두 마침
  learned boolean not null default false,
  reviewed boolean not null default false,
  -- 출석: 10분 이상 공부했거나 오늘의 학습을 마침
  attended boolean not null generated always as (active_seconds >= 600 or learned) stored,
  -- 점수: 학습 20 + 복습 10 + 말하기 하나에 1(최대 10) + 출석 10
  points integer not null generated always as (
    (case when learned then 20 else 0 end)
    + (case when reviewed then 10 else 0 end)
    + least(cardinality(says), 10)
    + (case when active_seconds >= 600 or learned then 10 else 0 end)
  ) stored,
  updated_at timestamptz not null default now(),
  primary key (child_id, day)
);

alter table english_days enable row level security;

-- 로그인한 부모는 자기 아이의 기록만 읽고 쓴다.
drop policy if exists "english_days: parent owns" on english_days;
create policy "english_days: parent owns" on english_days for all to authenticated
  using (parent_email = auth.jwt() ->> 'email')
  with check (parent_email = auth.jwt() ->> 'email'
    and exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'));

-- 기기의 하루 기록을 합친다. 시간은 기기마다 큰 값, 말한 카드는 합집합, 마침 표시는 한 번 켜지면 그대로다.
-- 그래서 같은 기록을 여러 번 보내도 점수가 두 번 쌓이지 않는다.
-- p_days: [{"day": 1970-01-01부터 며칠째(한국 시간), "seconds": 초, "says": ["w:cat"], "learned": true, "reviewed": true}]
-- 오늘과 지난 7일만 받는다.
create or replace function english_log(p_child uuid, p_email text, p_device text, p_days jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  d jsonb;
  v_day date;
  v_today date := (now() at time zone 'Asia/Seoul')::date;
  v_row english_days;
  v_devices jsonb;
  v_says text[];
begin
  if p_device !~ '^[a-z0-9]{4,20}$' then
    raise exception 'bad device';
  end if;
  for d in select * from jsonb_array_elements(p_days) loop
    v_day := date '1970-01-01' + (d ->> 'day')::integer;
    continue when v_day > v_today or v_day < v_today - 7;

    insert into english_days (parent_email, child_id, day) values (p_email, p_child, v_day)
    on conflict (child_id, day) do nothing;
    select * into v_row from english_days where child_id = p_child and day = v_day and parent_email = p_email for update;
    continue when not found;

    v_devices := v_row.devices;
    -- 저장소를 지워 기기 이름이 계속 바뀌어도 한없이 늘지 않게 하루 20개까지만 둔다.
    if v_devices ? p_device or (select count(*) from jsonb_object_keys(v_devices)) < 20 then
      v_devices := jsonb_set(v_devices, array[p_device], to_jsonb(least(86400, greatest(
        coalesce((v_devices ->> p_device)::integer, 0), coalesce((d ->> 'seconds')::integer, 0)))));
    end if;
    select coalesce(array_agg(s order by s), '{}') into v_says from (
      select unnest(v_row.says) as s
      union
      select jsonb_array_elements_text(coalesce(d -> 'says', '[]'::jsonb))
      order by 1 limit 60
    ) u;

    update english_days set
      devices = v_devices,
      active_seconds = least(86400, (select coalesce(sum(value::integer), 0) from jsonb_each_text(v_devices))),
      says = v_says,
      learned = v_row.learned or coalesce((d ->> 'learned')::boolean, false),
      reviewed = v_row.reviewed or coalesce((d ->> 'reviewed')::boolean, false),
      updated_at = now()
    where child_id = p_child and day = v_day;
  end loop;
end;
$$;

revoke all on function english_log(uuid, text, text, jsonb) from public, anon;
grant execute on function english_log(uuid, text, text, jsonb) to authenticated, service_role;
