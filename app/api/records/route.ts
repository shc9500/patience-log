import { NextResponse, type NextRequest } from "next/server";
import { countRecords, type RecordCounts } from "@/lib/records";
import { createClient } from "@/lib/supabase/server";

export type AddRecordResult =
  // id는 방금 남긴 기록의 번호다. 취소할 때 쓴다.
  // counts가 null이면 저장은 됐지만 새 횟수를 세지 못한 것이다.
  | { status: "saved"; id: number; counts: RecordCounts | null }
  | { status: "failed" }
  // 저장됐는지 알 수 없다. 다시 누르라고 하면 두 번 쌓일 수 있다.
  | { status: "unknown" }
  // 다른 탭에서 계정을 바꿔, 화면에 보이는 사람과 로그인한 사람이 다르다.
  | { status: "other-user" };

export type CancelRecordResult =
  // counts가 null이면 취소는 됐지만 새 횟수를 세지 못한 것이다.
  | { status: "cancelled"; counts: RecordCounts | null }
  // 남긴 지 10분이 지났다.
  | { status: "too-late" }
  | { status: "failed" }
  // 취소됐는지 알 수 없다. 다시 취소해도 같은 기록 하나만 지워진다.
  | { status: "unknown" }
  | { status: "other-user" };

// 이 시간 안에 답이 없으면 기다리지 않는다.
const TIMEOUT_MS = 5000;

export type CountRecordsResult =
  | { status: "counted"; counts: RecordCounts }
  | { status: "failed" }
  | { status: "other-user" };

const reply = (
  result: AddRecordResult | CancelRecordResult | CountRecordsResult,
) => NextResponse.json(result);

// 400번대 응답은 DB가 거절한 것이라 바뀐 것이 없다. 나머지는 됐는지 알 수 없다.
const problemOf = (status: number) =>
  status >= 400 && status < 500 ? "failed" : "unknown";

// 앱으로 돌아왔을 때 횟수를 다시 센다. 하루가 지났으면 "어제"가 가리키는 날이 바뀐다.
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return reply({ status: "failed" });
  if (request.nextUrl.searchParams.get("userId") !== data.claims.sub) {
    return reply({ status: "other-user" });
  }

  const counts = await countRecords(supabase);
  return reply(counts ? { status: "counted", counts } : { status: "failed" });
}

// "참았다" 하나를 남긴다. 로그인하지 않은 요청은 proxy.ts가 로그인 화면으로 보낸다.
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return reply({ status: "failed" });

  // 화면에서 보낸 userId는 비교에만 쓴다. 저장은 로그인한 사람의 이름으로만 한다.
  const body = await request.json().catch(() => null);
  if (body?.userId !== data.claims.sub) return reply({ status: "other-user" });

  // 남긴 시각은 DB가 정한다. 다른 사람 이름으로 남기는 것은 DB 권한(RLS)이 막는다.
  const {
    data: saved,
    error,
    status,
  } = await supabase
    .from("records")
    .insert({ user_id: data.claims.sub })
    .select("id")
    .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
    .single();

  if (error) {
    console.error("기록을 남기지 못함", error);
    return reply({ status: problemOf(status) });
  }

  return reply({
    status: "saved",
    id: saved.id,
    counts: await countRecords(supabase),
  });
}

// 방금 남긴 기록 하나를 취소한다.
export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return reply({ status: "failed" });

  const { searchParams } = request.nextUrl;
  if (searchParams.get("userId") !== data.claims.sub) {
    return reply({ status: "other-user" });
  }
  const id = Number(searchParams.get("id"));
  if (!Number.isSafeInteger(id) || id <= 0) return reply({ status: "failed" });

  // 본인 기록인지, 10분이 지나지 않았는지는 DB 권한(RLS)이 가린다. 아니면 지워지는 것이 없다.
  const deletion = await supabase
    .from("records")
    .delete()
    .eq("id", id)
    .select("id")
    .abortSignal(AbortSignal.timeout(TIMEOUT_MS));

  if (deletion.error) {
    console.error("기록을 취소하지 못함", deletion.error);
    return reply({ status: problemOf(deletion.status) });
  }

  if (deletion.data.length === 0) {
    // 기록이 남아 있으면 10분이 지난 것이고, 없으면 앞서 보낸 취소가 이미 된 것이다.
    const remaining = await supabase
      .from("records")
      .select("id")
      .eq("id", id)
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS));
    if (remaining.error) {
      console.error("취소됐는지 확인하지 못함", remaining.error);
      return reply({ status: "unknown" });
    }
    if (remaining.data.length > 0) return reply({ status: "too-late" });
  }

  return reply({ status: "cancelled", counts: await countRecords(supabase) });
}
