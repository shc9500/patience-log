-- S13. 운영자가 동의한 사람의 기록을 본다
-- Supabase 관리 화면 > SQL Editor에 붙여 넣고 저장해 두었다가 실행한다. DB를 바꾸지 않고 읽기만 한다.
-- 가입할 때 운영자 열람에 동의한 사람의 기록만 보여 준다(decisions 2번). 동의하지 않은 사람의 기록은 나오지 않는다.
-- 운영자는 records 표를 직접 열지 않고 이 조회만 쓴다.
-- 사람별로 묶고, 한 사람 안에서는 남긴 시각 순서대로 보여 준다. 시간은 한국 시간이다.

with
-- ===== 바꿔도 되는 곳 =====
-- 볼 필요가 없는 계정(운영자 본인, 테스트 계정). 예: array['me@example.com', 'test@example.com']
excluded_emails as (
  select unnest(array[]::text[]) as email
),
-- 동의한 사람만 고른다.
consented as (
  select u.id as user_id, u.email
  from auth.users u
  join public.profiles p on p.user_id = u.id
  where p.allow_operator_view
    and u.email not in (select email from excluded_emails)
)
-- ===== 조회 (여기부터는 고치지 않는다) =====
select
  c.email as "이메일",
  to_char(r.created_at at time zone 'Asia/Seoul', 'YY.MM.DD HH24:MI') as "남긴 시각",
  r.memo as "메모"
from public.records r
join consented c on c.user_id = r.user_id
order by c.email, r.created_at, r.id;
