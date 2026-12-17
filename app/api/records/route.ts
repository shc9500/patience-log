import { NextResponse, type NextRequest } from "next/server";
import { loadSummary, MEMO_MAX, type RecordSummary } from "@/lib/records";
import { createClient } from "@/lib/supabase/server";

// summary가 null이면 저장이나 취소는 됐지만 새 횟수를 세지 못한 것이다.
type Failure =
  // DB가 거절해 바뀐 것이 없다.
  | { status: "failed" }
  // 됐는지 알 수 없다.
  | { status: "unknown" }
  // 다른 탭에서 계정을 바꿔, 화면에 보이는 사람과 로그인한 사람이 다르다.
  | { status: "other-user" };

export type CountResult =
  { status: "counted"; summary: RecordSummary } | Failure;
// unknown일 때 다시 남기라고 하면 두 번 쌓일 수 있다. id는 방금 남긴 기록의 번호다.
export type AddResult =
  { status: "saved"; id: number; summary: RecordSummary | null } | Failure;
// unknown일 때 다시 해도 같은 기록 하나만 바뀐다.
export type MemoResult =
  | { status: "memo-saved"; summary: RecordSummary | null }
  // 이미 취소돼 메모를 적을 기록이 없다.
  | { status: "gone"; summary: RecordSummary | null }
  | Failure;
export type CancelResult =
  | { status: "cancelled"; summary: RecordSummary | null }
  // 남긴 지 10분이 지났다.
  | { status: "too-late" }
  | Failure;

// 이 시간 안에 답이 없으면 기다리지 않는다.
const TIMEOUT_MS = 5000;

const reply = (result: CountResult | AddResult | MemoResult | CancelResult) =>
  NextResponse.json(result);

// 400번대 응답은 DB가 거절한 것이라 바뀐 것이 없다. 나머지는 됐는지 알 수 없다.
const problemOf = (status: number) =>
  status >= 400 && status < 500 ? "failed" : "unknown";

const isRecordId = (id: unknown): id is number =>
  Number.isSafeInteger(id) && Number(id) > 0;

// 앱으로 돌아왔을 때 횟수를 다시 센다. 하루가 지났으면 "어제"가 가리키는 날이 바뀐다.
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return reply({ status: "failed" });
  if (request.nextUrl.searchParams.get("userId") !== data.claims.sub) {
    return reply({ status: "other-user" });
  }

  const summary = await loadSummary(supabase);
  return reply(summary ? { status: "counted", summary } : { status: "failed" });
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
    summary: await loadSummary(supabase),
  });
}

// 기록 하나에 메모를 적는다. null이면 메모를 비운다.
export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return reply({ status: "failed" });

  const body = await request.json().catch(() => null);
  if (body?.userId !== data.claims.sub) return reply({ status: "other-user" });
  const memo = typeof body.memo === "string" ? body.memo.trim() : body.memo;
  const validMemo =
    memo === null ||
    (typeof memo === "string" && memo && [...memo].length <= MEMO_MAX);
  if (!isRecordId(body.id) || !validMemo) {
    return reply({ status: "failed" });
  }

  // 본인 기록인지는 DB 권한(RLS)이 가린다. 아니면 바뀌는 것이 없다.
  const update = await supabase
    .from("records")
    .update({ memo })
    .eq("id", body.id)
    .select("id")
    .abortSignal(AbortSignal.timeout(TIMEOUT_MS));

  if (update.error) {
    // 오류 설명에 메모 내용이 들어 있을 수 있어 종류만 남긴다.
    console.error("메모를 저장하지 못함", update.status, update.error.code);
    return reply({ status: problemOf(update.status) });
  }

  return reply({
    status: update.data.length > 0 ? "memo-saved" : "gone",
    summary: await loadSummary(supabase),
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
  if (!isRecordId(id)) return reply({ status: "failed" });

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

  return reply({ status: "cancelled", summary: await loadSummary(supabase) });
}
