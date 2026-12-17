import { createClient } from "@/lib/supabase/server";

// 서버 액션으로 로그아웃하면 이전 화면이 브라우저에 보존돼, 메모 같은 사적인 글이 남는다.
// 그래서 페이지 전체를 새로 여는 일반 양식으로 받는다.
export async function POST() {
  const supabase = await createClient();
  // 이 브라우저에서만 로그아웃한다. 다른 기기의 로그인은 그대로 둔다.
  await supabase.auth.signOut({ scope: "local" });
  // 303은 다음 주소를 일반 화면으로 열게 한다. 접속한 주소가 바뀌지 않게 경로만 보낸다.
  return new Response(null, { status: 303, headers: { Location: "/login" } });
}
