import { NextResponse, type NextRequest } from "next/server";
import { countRecords, type RecordCounts } from "@/lib/records";
import { createClient } from "@/lib/supabase/server";

export type AddRecordResult =
  // counts가 null이면 저장은 됐지만 새 횟수를 세지 못한 것이다.
  | { status: "saved"; counts: RecordCounts | null }
  | { status: "failed" }
  // 저장됐는지 알 수 없다. 다시 누르라고 하면 두 번 쌓일 수 있다.
  | { status: "unknown" }
  // 다른 탭에서 계정을 바꿔, 화면에 보이는 사람과 로그인한 사람이 다르다.
  | { status: "other-user" };

// 이 시간 안에 답이 없으면 기다리지 않는다.
const TIMEOUT_MS = 5000;

export type CountRecordsResult =
  | { status: "counted"; counts: RecordCounts }
  | { status: "failed" }
  | { status: "other-user" };

const reply = (result: AddRecordResult | CountRecordsResult) =>
  NextResponse.json(result);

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
  const { error, status } = await supabase
    .from("records")
    .insert({ user_id: data.claims.sub })
    .abortSignal(AbortSignal.timeout(TIMEOUT_MS));

  if (error) {
    console.error("기록을 남기지 못함", error);
    // 400번대 응답은 DB가 거절한 것이라 저장되지 않은 것이 확실하다.
    const rejected = status >= 400 && status < 500;
    return reply({ status: rejected ? "failed" : "unknown" });
  }

  return reply({ status: "saved", counts: await countRecords(supabase) });
}
