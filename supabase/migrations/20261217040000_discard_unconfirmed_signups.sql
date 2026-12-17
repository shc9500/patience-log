-- 인증을 마치지 않은 가입은 24시간 뒤 버린다(decisions 1번, 2026-12-17).
-- 가입은 메일 인증까지 마쳐야 끝난다. 멈춘 가입이 남아 있으면 다시 가입해도 처음 정한 비밀번호와 동의가 그대로 쓰인다.
-- 24시간이 지나면 지워서, 그다음 가입은 처음부터 새로 시작되게 한다.
-- 다시 가입할 때 바로 덮어쓰지 않는 이유: 그러면 누구나 남의 이메일로 다시 가입해 비밀번호를 바꿔 놓을 수 있다.

-- 정해 둔 시간마다 SQL을 실행하는 기능(Supabase Cron)을 켠다.
create extension if not exists pg_cron with schema pg_catalog;

grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

-- 매시 정각에 실행한다. 같은 이름으로 다시 실행하면 내용만 바뀐다.
-- 마지막으로 인증 메일을 보낸 때부터 24시간을 센다. 다시 보내기를 누르면 그때부터 다시 24시간이다.
-- 지우면 profiles 줄도 함께 지워진다(on delete cascade). 인증 전이라 기록과 앱을 연 시각은 없다.
-- 탈퇴가 아니므로 withdrawals에는 남기지 않는다.
select cron.schedule(
  'discard-unconfirmed-signups',
  '0 * * * *',
  $$
    delete from auth.users
    where email_confirmed_at is null
      and greatest(created_at, coalesce(confirmation_sent_at, created_at))
          < now() - interval '24 hours'
  $$
);
