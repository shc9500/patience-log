import { NextResponse, type NextRequest } from "next/server";
import { loadEntries, MEMO_MAX, type Entry } from "@/lib/records";
import { createClient } from "@/lib/supabase/server";

type Failure =
  // DB가 거절해 바뀐 것이 없다.
  | { status: "failed" }
  // 됐는지 알 수 없다.
  | { status: "unknown" }
  // 다른 탭에서 계정을 바꿔, 화면에 보이는 사람과 로그인한 사람이 다르다.
  | { status: "other-user" };

export type LoadResult = { status: "loaded"; entries: Entry[] } | Failure;
// unknown일 때 다시 남기라고 하면 두 번 쌓일 수 있다.
export type AddResult = { status: "saved"; entry: Entry } | Failure;
// unknown일 때 다시 해도 같은 기록 하나만 바뀐다.
export type MemoResult =
  | { status: "memo-saved" }
  // 이미 삭제돼 메모를 적을 기록이 없다.
  | { status: "gone" }
  | Failure;
// unknown일 때 다시 해도 같은 기록 하나만 지워진다. 이미 없으면 지워진 것으로 본다.
export type DeleteResult = { status: "deleted" } | Failure;

// 이 시간 안에 답이 없으면 기다리지 않는다.
const TIMEOUT_MS = 5000;

const reply = (result: LoadResult | AddResult | MemoResult | DeleteResult) =>
  NextResponse.json(result);

// 400번대 응답은 DB가 거절한 것이라 바뀐 것이 없다. 나머지는 됐는지 알 수 없다.
const problemOf = (status: number) =>
  status >= 400 && status < 500 ? "failed" : "unknown";

const isRecordId = (id: unknown): id is number =>
  Number.isSafeInteger(id) && Number(id) > 0;

// 앱으로 돌아왔을 때 기록을 다시 불러온다. 다른 기기에서 남긴 것도 보인다.
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return reply({ status: "failed" });
  if (request.nextUrl.searchParams.get("userId") !== data.claims.sub) {
    return reply({ status: "other-user" });
  }

  const entries = await loadEntries(supabase);
  return reply(entries ? { status: "loaded", entries } : { status: "failed" });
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
    .select("id, memo, created_at")
    .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
    .single();

  if (error) {
    console.error("기록을 남기지 못함", error);
    return reply({ status: problemOf(status) });
  }

  return reply({ status: "saved", entry: saved });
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

  return reply({ status: update.data.length > 0 ? "memo-saved" : "gone" });
}

// 기록 하나를 삭제한다. 남긴 직후의 "취소"도 이것을 쓴다.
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

  // 본인 기록인지는 DB 권한(RLS)이 가린다. 아니면 지워지는 것이 없다.
  // 지워진 것이 없으면 앞서 보낸 삭제나 다른 기기에서 이미 지운 것이다.
  const { error, status } = await supabase
    .from("records")
    .delete()
    .eq("id", id)
    .abortSignal(AbortSignal.timeout(TIMEOUT_MS));

  if (error) {
    console.error("기록을 삭제하지 못함", error);
    return reply({ status: problemOf(status) });
  }

  return reply({ status: "deleted" });
}
