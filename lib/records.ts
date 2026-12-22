import type { SupabaseClient } from "@supabase/supabase-js";

export const MEMO_MAX = 100;

// 참은 기록 하나. 메모를 적지 않았으면 memo가 null이다.
export type Entry = {
  id: number;
  memo: string | null;
  created_at: string;
};

export type Day = {
  date: string; // 한국 시간 기준 26.12.17
  entries: Entry[];
};

// 이 시간 안에 답이 없으면 기다리지 않고 실패로 본다.
const TIMEOUT_MS = 5000;
// Supabase는 한 번에 1,000개까지만 준다.
const PAGE_SIZE = 1000;
// 한국 시간은 세계 표준시보다 항상 9시간 빠르다(서머타임 없음).
const KST_MS = 9 * 60 * 60 * 1000;

// 로그인한 사람의 기록을 모두 불러온다. 다른 사람의 기록은 DB 권한(RLS)이 거른다.
// 일부라도 불러오지 못하면 null이다. 덜 보여 주면 기록이 사라진 것처럼 보인다.
export async function loadEntries(
  supabase: SupabaseClient,
): Promise<Entry[] | null> {
  const entries: Entry[] = [];

  while (true) {
    let query = supabase
      .from("records")
      .select("id, memo, created_at", { count: "exact" })
      .order("id", { ascending: false })
      .limit(PAGE_SIZE)
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS));
    const last = entries.at(-1);
    if (last) query = query.lt("id", last.id);

    const { data, count, error } = await query;
    if (error || count === null) {
      console.error("기록을 불러오지 못함", error);
      return null;
    }
    entries.push(...data);
    // count는 이번에 받은 것까지 더해 남아 있던 개수다.
    if (data.length === 0 || data.length >= count) return entries;
  }
}

// 서버와 폰의 시간대 설정과 상관없이 같은 글자가 나오게 직접 계산한다.
const inKorea = (time: string) => new Date(Date.parse(time) + KST_MS);

export const dateOf = (time: string) =>
  inKorea(time).toISOString().slice(2, 10).replaceAll("-", ".");

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_NAMES = ["오늘", "어제", "그저께"];
const dayNumber = (date: string) =>
  Date.parse(`20${date.replaceAll(".", "-")}`) / DAY_MS;

export const todayInKorea = () => dateOf(new Date().toISOString());

// 다음 자정(한국 시간)까지 남은 시간
export const msToMidnight = () => DAY_MS - ((Date.now() + KST_MS) % DAY_MS);

// 오늘, 어제, 그저께만 이름이 있다. 그보다 오래된 날은 날짜만 보여 준다.
export const dayNameOf = (date: string, today: string): string | undefined =>
  DAY_NAMES[dayNumber(today) - dayNumber(date)];

export function timeOf(time: string) {
  const date = inKorea(time);
  const hours = date.getUTCHours();
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  return `${hours < 12 ? "오전" : "오후"} ${hours % 12 || 12}:${minutes}`;
}

// 최신 날짜가 먼저, 같은 날에서는 최근 기록이 먼저 오게 날짜별로 묶는다.
export function groupByDay(entries: Entry[]): Day[] {
  const days: Day[] = [];
  const sorted = entries.toSorted(
    (a, b) =>
      Date.parse(b.created_at) - Date.parse(a.created_at) || b.id - a.id,
  );
  for (const entry of sorted) {
    const date = dateOf(entry.created_at);
    if (days.at(-1)?.date !== date) days.push({ date, entries: [] });
    days.at(-1)?.entries.push(entry);
  }
  return days;
}
