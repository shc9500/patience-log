import type { SupabaseClient } from "@supabase/supabase-js";

export type RecordCounts = {
  total: number;
  yesterday: number;
  // 어느 날을 '오늘'로 보고 센 것인지. 날이 바뀌었는지 가릴 때 쓴다.
  day: number;
};

// 이 시간 안에 답이 없으면 기다리지 않고 실패로 본다.
const TIMEOUT_MS = 5000;

const DAY_MS = 24 * 60 * 60 * 1000;
// 한국 시간은 세계 표준시보다 항상 9시간 빠르다(서머타임 없음).
const KST_MS = 9 * 60 * 60 * 1000;

// 한국 시간 자정에 1씩 늘어나는 날짜 번호. 서버나 폰의 시간대 설정과 상관없이 같다.
export const koreanDay = (time: number) =>
  Math.floor((time + KST_MS) / DAY_MS);

const startOfKoreanDay = (day: number) =>
  new Date(day * DAY_MS - KST_MS).toISOString();

// 하나라도 세지 못하면 null이다. 0으로 보여 주면 기록이 사라진 것처럼 보인다.
// 누구의 기록인지는 DB 권한(RLS)이 거른다. 로그인한 사람의 기록만 세어진다.
export async function countRecords(
  supabase: SupabaseClient,
): Promise<RecordCounts | null> {
  const day = koreanDay(Date.now());
  const count = () =>
    supabase.from("records").select("*", { count: "exact", head: true });

  const [total, yesterday] = await Promise.all([
    count().abortSignal(AbortSignal.timeout(TIMEOUT_MS)),
    count()
      .gte("created_at", startOfKoreanDay(day - 1))
      .lt("created_at", startOfKoreanDay(day))
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS)),
  ]);

  // 오류 없이 개수만 비어 오는 실패도 있다.
  if (total.count === null || yesterday.count === null) {
    console.error("기록 수를 세지 못함", total.error, yesterday.error);
    return null;
  }
  return { total: total.count, yesterday: yesterday.count, day };
}
