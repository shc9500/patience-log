import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// 인증 메일의 링크를 누르면 Supabase가 이메일을 인증한 뒤 이 주소로 보낸다.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const supabase = await createClient();

  if (!code) {
    // 링크가 만료됐거나 이미 쓴 링크다. 이미 로그인한 사람은 첫 화면으로 보낸다.
    const { data } = await supabase.auth.getClaims();
    return NextResponse.redirect(
      new URL(data ? "/" : "/login?notice=link-expired", request.url),
    );
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code, {
    flowId: request.nextUrl.searchParams.get("sb_flow_id") ?? undefined,
  });

  if (error) {
    // 가입한 곳과 다른 브라우저에서 열면 인증은 끝났지만 자동 로그인은 되지 않는다.
    return NextResponse.redirect(
      new URL("/login?notice=confirmed", request.url),
    );
  }

  return NextResponse.redirect(new URL("/", request.url));
}
