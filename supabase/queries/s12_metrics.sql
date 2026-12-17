-- S12. 운영자가 지표를 합계로 본다
-- Supabase 관리 화면 > SQL Editor에 붙여 넣고 저장해 두었다가 실행한다. DB를 바꾸지 않고 읽기만 한다.
-- 기준: docs/decisions.md 8번, docs/04_prd.md 5번. 시간은 모두 한국 시간이고 하루는 자정에 바뀐다.
-- 결과에는 이메일이나 사람별 줄이 나오지 않는다. 셀 사람이 없으면 비율은 0이 아니라 빈 값이다.
--
-- 아직 다 지나지 않은 기간은 빼고 센다(가정, 2026-12-17).
--   이어받기율: 남긴 날의 다음 날이 다 지난 기록만 본다
--   지탱률: 연 지 30분이 지난 것만 본다
--   삼세번 달성률: 가입한 날부터 7일이 다 지난 사람만 본다
--   2주차 유지율: 가입한 날부터 14일이 다 지난 사람만 본다

with
-- ===== 바꿔도 되는 곳 =====
-- 계산에서 뺄 계정(운영자 본인, 테스트 계정). 예: array['me@example.com', 'test@example.com']
excluded_emails as (
  select unnest(array[]::text[]) as email
),
-- 계산 기준 시각
params as (
  select now() as now_at
),
-- 메일 인증을 마친 사람만 가입한 사람으로 센다.
users as (
  select u.id as user_id, u.created_at as signed_up_at
  from auth.users u
  where u.email_confirmed_at is not null
    and u.email not in (select email from excluded_emails)
),
recs as (
  select r.user_id, r.created_at
  from public.records r
  join users using (user_id)
),
opens as (
  select o.user_id, o.opened_at
  from public.app_opens o
  join users using (user_id)
),
quits as (
  select withdrawn_at from public.withdrawals
),
-- ===== 계산 (여기부터는 고치지 않는다) =====
base as (
  select now_at, (now_at at time zone 'Asia/Seoul')::date as today
  from params
),

-- 1. 다음 날 이어받기율: 한 번이라도 남긴 사람 중, 남긴 날의 다음 날에 앱을 연 적이 있는 사람
record_days as (
  select distinct user_id, (created_at at time zone 'Asia/Seoul')::date as day
  from recs
),
open_days as (
  select distinct user_id, (opened_at at time zone 'Asia/Seoul')::date as day
  from opens
),
carry as (
  select rd.user_id, bool_or(od.user_id is not null) as carried
  from record_days rd
  left join open_days od on od.user_id = rd.user_id and od.day = rd.day + 1
  where rd.day + 1 < (select today from base)
  group by rd.user_id
),

-- 2. 지탱률: 앱을 연 횟수 중, 30분 안에 "참았다"를 남긴 횟수
--    연 시각 앞뒤 1분 안에 남긴 기록이 있으면 '남기려고 연 것'으로 보고 뺀다(S7 검수에서 앞 1분도 더함).
open_results as (
  select
    exists (
      select 1 from recs r
      where r.user_id = o.user_id
        and r.created_at between o.opened_at - interval '1 minute'
                             and o.opened_at + interval '1 minute'
    ) as to_leave,
    exists (
      select 1 from recs r
      where r.user_id = o.user_id
        and r.created_at > o.opened_at
        and r.created_at <= o.opened_at + interval '30 minutes'
    ) as held
  from opens o
  where o.opened_at <= (select now_at from base) - interval '30 minutes'
),

-- 3. 삼세번 달성률: 가입한 날부터 7일 안에 3번 이상 남긴 사람
-- 4. 2주차 유지율: 가입한 날부터 8~14일째에 1번 이상 남긴 사람
signups as (
  select user_id, (signed_up_at at time zone 'Asia/Seoul')::date as day
  from users
),
user_weeks as (
  select
    s.user_id,
    s.day,
    count(*) filter (
      where (r.created_at at time zone 'Asia/Seoul')::date between s.day and s.day + 6
    ) as week1,
    count(*) filter (
      where (r.created_at at time zone 'Asia/Seoul')::date between s.day + 7 and s.day + 13
    ) as week2
  from signups s
  left join recs r on r.user_id = s.user_id
  group by s.user_id, s.day
),

results as (
  select 1 as no, '다음 날 이어받기율' as metric,
    count(*) filter (where carried) as hit, count(*) as total,
    '50% 이상' as goal,
    '남긴 날의 다음 날이 다 지난 사람 중, 그다음 날 앱을 연 사람' as about
  from carry
  union all
  select 2, '지탱률',
    count(*) filter (where held), count(*),
    '60% 이상',
    '연 지 30분이 지난 앱 열기 중, 30분 안에 남긴 횟수 (앞뒤 1분 안에 남긴 것은 뺌)'
  from open_results
  where not to_leave
  union all
  select 3, '삼세번 달성률',
    count(*) filter (where week1 >= 3), count(*),
    '40% 이상',
    '가입하고 7일이 다 지난 사람 중, 7일 안에 3번 이상 남긴 사람'
  from user_weeks
  where day + 6 < (select today from base)
  union all
  select 4, '2주차 유지율',
    count(*) filter (where week2 >= 1), count(*),
    '30% 이상',
    '가입하고 14일이 다 지난 사람 중, 8~14일째에 1번 이상 남긴 사람'
  from user_weeks
  where day + 13 < (select today from base)
)

-- 줄 순서를 정해 보여 준다.
select "지표", "해당", "대상", "비율(%)", "목표", "세는 방법"
from (
  select
    no,
    metric as "지표",
    hit as "해당",
    total as "대상",
    round(100.0 * hit / nullif(total, 0), 1) as "비율(%)",
    goal as "목표",
    about as "세는 방법"
  from results
  union all
  select
    5, '탈퇴한 사람', count(*), null, null, null,
    '지금까지 탈퇴한 사람 수. 탈퇴한 사람은 위 지표에서 빠진다'
  from quits
  union all
  select
    6, '계산 기준 시각', null, null, null, null,
    to_char((select now_at from base) at time zone 'Asia/Seoul', 'YY.MM.DD HH24:MI') || ' (한국 시간)'
) t
order by no;
