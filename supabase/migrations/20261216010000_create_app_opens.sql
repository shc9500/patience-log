-- S7. 앱을 연 시각이 남는다
-- 첫 화면을 열거나 다른 앱에 갔다가 돌아온 시각을 한 줄씩 남긴다. 지표를 계산할 때만 쓴다.

begin;

create table public.app_opens (
  id bigint generated always as identity primary key, -- 번호
  user_id uuid not null references auth.users (id) on delete cascade, -- 연 사람. 계정이 지워지면 함께 지워진다
  opened_at timestamptz not null default now() -- 연 시각
);

-- 한 사람이 연 시각을 빨리 찾는다.
create index app_opens_user_id_opened_at_idx on public.app_opens (user_id, opened_at);

alter table public.app_opens enable row level security;

-- 앱에서는 본인 이름으로 추가만 한다. 보여 주지 않는 값이라 본인 것도 읽을 수 없다.
-- user_id 칸만 채울 수 있다. 연 시각(opened_at)과 번호(id)는 DB가 정한다.
revoke all on table public.app_opens from anon, authenticated;
grant insert (user_id) on table public.app_opens to authenticated;

create policy "본인 이름으로만 추가한다"
  on public.app_opens
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

commit;
