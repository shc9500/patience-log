-- S11. 탈퇴하고 모두 지운다
-- 로그인한 본인이 계정을 지운다. 기록, 메모, 앱을 연 시각, 동의 정보는 계정을 따라 함께 지워진다(on delete cascade).
-- 탈퇴한 사람 수만 세려고 탈퇴 시각을 남긴다. 누구인지는 남기지 않는다.

begin;

create table public.withdrawals (
  id bigint generated always as identity primary key, -- 번호
  withdrawn_at timestamptz not null default now() -- 탈퇴 시각
);

-- 앱에서는 읽지도 쓰지도 못한다. 아래 함수가 탈퇴할 때 직접 남긴다.
alter table public.withdrawals enable row level security;
revoke all on table public.withdrawals from anon, authenticated;

-- 로그인한 사람 자신의 계정만 지운다. 다른 사람을 고를 방법이 없다.
-- 관리 화면에서 계정을 지운 것은 탈퇴가 아니므로 여기서만 남긴다.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception '로그인하지 않았다';
  end if;

  delete from auth.users where id = me;
  if found then
    insert into public.withdrawals default values;
  end if;
end;
$$;

revoke all on function public.delete_my_account() from public, anon, authenticated;
grant execute on function public.delete_my_account() to authenticated;

commit;
