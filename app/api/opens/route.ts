import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// 이 시간 안에 답이 없으면 기다리지 않는다.
const TIMEOUT_MS = 5000;

// 앱을 연 시각 하나를 남긴다. 로그인하지 않은 요청은 proxy.ts가 로그인 화면으로 보낸다.
// 화면은 결과를 쓰지 않는다. 실패하면 서버 기록에만 적는다.
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const body = await request.json().catch(() => null);

  // 다른 탭에서 계정을 바꿔, 화면을 연 사람과 로그인한 사람이 다르면 남기지 않는다.
  if (!data || body?.userId !== data.claims.sub) {
    return new NextResponse(null, { status: 403 });
  }

  // 연 시각은 DB가 정한다. 다른 사람 이름으로 남기는 것은 DB 권한(RLS)이 막는다.
  const { error } = await supabase
    .from("app_opens")
    .insert({ user_id: data.claims.sub })
    .abortSignal(AbortSignal.timeout(TIMEOUT_MS));

  if (error) {
    console.error("연 시각을 남기지 못함", error);
    return new NextResponse(null, { status: 502 });
  }
  return new NextResponse(null, { status: 204 });
}
