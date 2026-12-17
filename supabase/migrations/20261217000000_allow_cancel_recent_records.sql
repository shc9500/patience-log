-- S8. 잘못 누른 기록을 취소한다
-- 로그인한 사람이 방금 남긴 본인 기록을 지울 수 있게 한다.

begin;

grant delete on table public.records to authenticated;

-- 남긴 지 10분이 지나면 본인도 지울 수 없다. 남긴 시각은 DB가 정하므로 앱에서 속일 수 없다.
create policy "남긴 지 10분 안의 본인 기록만 지운다"
  on public.records
  for delete
  to authenticated
  using (
    (select auth.uid()) = user_id
    and created_at > now() - interval '10 minutes'
  );

commit;
