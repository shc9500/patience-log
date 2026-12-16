-- S5. 가입할 때 안내를 읽고 동의를 고른다
-- 운영자가 내 기록을 봐도 되는지 고른 값을 사람마다 한 줄씩 남긴다.

begin;

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade, -- 사람. 계정이 지워지면 함께 지워진다
  allow_operator_view boolean not null default false, -- 동의 여부. 고르지 않으면 '아니요'
  consented_at timestamptz, -- 동의한 시각. 동의하지 않았으면 비어 있다
  constraint consent_has_time check (not allow_operator_view or consented_at is not null)
);

alter table public.profiles enable row level security;

-- 앱에서는 본인 것을 보기만 한다. 가입할 때 한 동의는 나중에 바꿀 수 없다.
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;

create policy "본인 동의만 본다"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- 계정이 생기는 순간 DB가 한 줄을 남긴다. 메일 인증 전이라 앱은 아직 이 사람 이름으로 저장할 수 없다.
-- 가입 화면에서 동의를 고른 값(true)만 '예'로 본다. 값이 없거나 이상하면 모두 '아니요'다.
create function public.create_profile_on_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  agreed boolean := coalesce(new.raw_user_meta_data ->> 'allow_operator_view' = 'true', false);
begin
  insert into public.profiles (user_id, allow_operator_view, consented_at)
  values (new.id, agreed, case when agreed then now() end);
  return new;
end;
$$;

-- 계정이 생길 때만 실행된다. 앱에서 직접 부를 수 없다.
revoke all on function public.create_profile_on_signup() from public, anon, authenticated;

create trigger create_profile_on_signup
  after insert on auth.users
  for each row
  execute function public.create_profile_on_signup();

-- 지금까지 만든 계정은 묻지 않았으므로 모두 '아니요'로 남긴다.
insert into public.profiles (user_id)
select id from auth.users;

commit;
