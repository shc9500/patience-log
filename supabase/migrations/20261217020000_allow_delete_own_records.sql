-- S10. 남긴 기록을 삭제하거나 수정한다
-- 본인 기록이면 남긴 지 얼마가 지났든 지울 수 있게 한다(decisions 5번, 2026-12-17 변경).
-- 메모 수정은 S9에서 이미 본인 기록이면 언제든 할 수 있다.

begin;

drop policy "남긴 지 10분 안의 본인 기록만 지운다" on public.records;

create policy "본인 기록은 언제든 지운다"
  on public.records
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

commit;
