-- AI 튜터 SQL 05 · 6-7 점검: 사용 기록은 자기 아이 것으로만
-- 앞 번호 파일을 실행한 뒤 Supabase SQL Editor에서 실행한다. 여러 번 실행해도 안전하다.

-- ───────── 6-7 점검: 사용 기록은 자기 아이 것으로만 쓴다 ─────────
-- 다른 집 아이 id로 기록을 넣어 그 아이의 하루 AI 횟수를 채우지 못하게 한다.
drop policy if exists "tutor_usage: insert own" on tutor_usage;
create policy "tutor_usage: insert own" on tutor_usage
  for insert
  to authenticated
  with check (
    created_by = auth.jwt() ->> 'email'
    and (child_id is null or exists (select 1 from tutor_children c where c.id = child_id and c.parent_email = auth.jwt() ->> 'email'))
  );
