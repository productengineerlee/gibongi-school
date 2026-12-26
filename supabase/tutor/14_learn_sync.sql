-- AI 튜터 SQL 14 · 학습 기록 연동: 초등수학·어린이 한자·속담 진도를 아이별로 저장
-- 앞 번호 파일(01 아이 프로필)을 실행한 뒤 Supabase SQL Editor에서 실행한다. 여러 번 실행해도 안전하다.
--
-- 항목 하나가 한 줄이다. 예: math/3-1-1-1 = 3 (별), sokdam/mj01 = 1 (배움), hanja/learned/一 = 1
-- 지운 기록은 줄을 없애지 않고 0으로 남긴다 (다른 기기의 옛 기록이 되살리지 않게).

create table if not exists learn_progress (
  parent_email text not null,
  child_id uuid not null references tutor_children (id) on delete cascade,
  item text not null check (char_length(item) between 1 and 60),
  value jsonb not null check (pg_column_size(value) <= 1000),
  -- 기기에서 바뀐 시각 (기기 시계가 빨라도 서버 시각을 넘지 않는다)
  changed_at timestamptz not null,
  primary key (child_id, item)
);

alter table learn_progress enable row level security;

-- 로그인한 부모는 자기 아이의 기록만 읽고 쓴다.
drop policy if exists "learn_progress: parent owns" on learn_progress;
create policy "learn_progress: parent owns" on learn_progress for all to authenticated
  using (parent_email = auth.jwt() ->> 'email')
  with check (parent_email = auth.jwt() ->> 'email'
    and exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'));

-- 기기에서 바뀐 것을 합치고, 합친 전체 기록을 돌려준다.
-- p_changes: [{"item": "...", "v": 값, "t": 바뀐 시각(ms)}]  (한 번에 같은 item은 하나만)
-- 합치는 규칙: 별·배운 한자·필순은 큰 값이 남고, 나머지는 나중에 바뀐 값이 남는다.
create or replace function learn_sync(p_child uuid, p_email text, p_changes jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
begin
  insert into learn_progress as p (parent_email, child_id, item, value, changed_at)
  select p_email, p_child, c ->> 'item', c -> 'v',
         least(to_timestamp((c ->> 't')::double precision / 1000), now())
  from jsonb_array_elements(p_changes) as c
  on conflict (child_id, item) do update
    set value = excluded.value, changed_at = excluded.changed_at
    where case
      when p.item like 'math/%' or p.item like 'hanja/learned/%' or p.item like 'hanja/rule/%'
        then excluded.value > p.value
      else excluded.changed_at >= p.changed_at
    end;

  -- 한자 퀴즈 기록은 최근 50개만 남긴다.
  delete from learn_progress d
  where d.child_id = p_child and d.parent_email = p_email
    and d.item in (
      select r.item from learn_progress r
      where r.child_id = p_child and r.parent_email = p_email and r.item like 'hanja/record/%'
      order by r.changed_at desc, r.item desc
      offset 50
    );

  return coalesce(
    (select jsonb_object_agg(a.item, jsonb_build_array(a.value, floor(extract(epoch from a.changed_at) * 1000)))
     from learn_progress a
     where a.child_id = p_child and a.parent_email = p_email),
    '{}'::jsonb);
end;
$$;

revoke all on function learn_sync(uuid, text, jsonb) from public, anon;
grant execute on function learn_sync(uuid, text, jsonb) to authenticated, service_role;
