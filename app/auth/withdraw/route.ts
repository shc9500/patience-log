import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { REMEMBERED_EMAIL } from "../remembered-email";

// 이 시간 안에 답이 없으면 기다리지 않는다.
const TIMEOUT_MS = 10000;

// 303은 다음 주소를 일반 화면으로 열게 한다. 접속한 주소가 바뀌지 않게 경로만 보낸다.
const go = (path: string) =>
  new Response(null, { status: 303, headers: { Location: path } });

// 로그인한 본인의 계정과 기록을 모두 지운다.
// 로그아웃처럼 페이지 전체를 새로 열어, 지운 사람의 메모가 브라우저에 남지 않게 한다(logout/route.ts).
export async function POST() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return go("/login");

  // 지울 계정은 DB가 로그인 정보로 정한다. 다른 사람의 계정을 고를 방법이 없다.
  const { error } = await supabase
    .rpc("delete_my_account")
    .abortSignal(AbortSignal.timeout(TIMEOUT_MS));

  if (error) {
    // 답이 끊겼어도 이미 지워졌을 수 있다. 로그인 서버에 계정이 남아 있는지 물어본다.
    const { error: userError } = await supabase.auth.getUser();
    if (userError?.code !== "user_not_found") {
      console.error("탈퇴하지 못함", error.code);
      return go("/settings?notice=withdraw-failed");
    }
  }

  // 계정이 없어도 이 브라우저의 로그인 정보는 지운다.
  await supabase.auth.signOut({ scope: "local" });
  (await cookies()).delete(REMEMBERED_EMAIL);
  return go("/login?notice=withdrawn");
}
