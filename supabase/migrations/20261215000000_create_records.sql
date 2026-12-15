-- S2. 쌓인 기록을 꺼내 본다
-- 기록을 담을 표를 만들고, 본인 기록만 볼 수 있게 한다.

begin;

create table public.records (
  id bigint generated always as identity primary key, -- 기록 번호
  user_id uuid not null references auth.users (id) on delete cascade, -- 남긴 사람. 계정이 지워지면 기록도 지워진다
  created_at timestamptz not null default now() -- 남긴 시각
);

-- 한 사람의 기록을 빨리 찾는다.
create index records_user_id_created_at_idx on public.records (user_id, created_at);

-- 줄 단위 권한(RLS)을 켠다. 아래 정책에서 허락한 것 말고는 모두 막힌다.
alter table public.records enable row level security;

-- 앱에서는 로그인한 사람의 '보기'만 연다. 추가, 고치기, 지우기는 아직 아무도 할 수 없다.
revoke all on table public.records from anon, authenticated;
grant select on table public.records to authenticated;

create policy "본인 기록만 본다"
  on public.records
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

commit;
