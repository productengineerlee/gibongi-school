-- AI 튜터 SQL 07 · 7-6: 대본 만들기는 하루 예산에서 뺀다
-- 앞 번호 파일을 실행한 뒤 Supabase SQL Editor에서 실행한다. 여러 번 실행해도 안전하다.

-- ───────── 7-6: 대본 만들기는 하루 예산에서 뺀다 ─────────
-- 대본 만들기(script, script_section)는 관리자가 누를 때만 쓰는 비용이라, 아이 수업 AI를 막는 서비스 하루 예산에 세지 않는다.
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
    (select coalesce(sum(u.cost_usd), 0) from tutor_usage u, since where u.created_at >= since.t and u.purpose not in ('script', 'script_section'))
  where auth.role() = 'service_role'
     or exists (select 1 from tutor_children c where c.id = p_child and c.parent_email = auth.jwt() ->> 'email');
$$;
revoke all on function tutor_usage_today(uuid) from public;
grant execute on function tutor_usage_today(uuid) to authenticated, service_role;
