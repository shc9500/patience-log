-- S3. "참았다"를 한 번에 남긴다
-- 로그인한 사람이 본인 이름으로 기록을 추가할 수 있게 한다.

begin;

-- user_id 칸만 채울 수 있다. 남긴 시각(created_at)과 기록 번호(id)는 DB가 정한다.
grant insert (user_id) on table public.records to authenticated;

create policy "본인 이름으로만 추가한다"
  on public.records
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

commit;
