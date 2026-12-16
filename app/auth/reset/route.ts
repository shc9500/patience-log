import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// 비밀번호 찾기 메일의 링크를 누르면 Supabase가 확인한 뒤 이 주소로 보낸다.
export async function GET(request: NextRequest) {
  const go = (path: string) =>
    NextResponse.redirect(new URL(path, request.url));
  const code = request.nextUrl.searchParams.get("code");

  // 링크가 만료됐거나 이미 쓴 링크다.
  if (!code) return go("/reset-password?notice=link-expired");

  const { auth } = await createClient();
  let { error } = await auth.exchangeCodeForSession(code, {
    flowId: request.nextUrl.searchParams.get("sb_flow_id") ?? undefined,
  });

  // 메일을 잇달아 요청하면 두 번째 메일은 오지 않아도 Supabase는 마지막 요청의 본인 확인 값을 기다린다.
  // 그때는 이 브라우저가 마지막으로 남긴 값으로 한 번 더 확인한다.
  if (error?.code === "bad_code_verifier") {
    ({ error } = await auth.exchangeCodeForSession(code));
  }

  if (!error) return go("/reset-password");

  // 링크는 메일을 요청한 때부터 5분 동안만 쓸 수 있다.
  if (error.code === "flow_state_expired") {
    return go("/reset-password?notice=link-expired");
  }
  // 메일을 요청한 브라우저가 아니면 본인 확인 값이 없어 로그인할 수 없다.
  return go("/reset-password?notice=other-browser");
}
