-- S9. 메모를 남기고 다시 본다
-- 기록마다 짧은 메모를 적을 수 있게 한다.

begin;

-- 적지 않으면 비워 둔다(null). 빈 글자만 있는 메모는 받지 않는다.
alter table public.records
  add column memo text
  constraint memo_length check (char_length(memo) <= 100 and memo ~ '\S');

-- memo 칸만 바꿀 수 있다. 남긴 사람, 남긴 시각, 번호는 바꿀 수 없다.
grant update (memo) on table public.records to authenticated;

create policy "본인 기록의 메모만 바꾼다"
  on public.records
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;
