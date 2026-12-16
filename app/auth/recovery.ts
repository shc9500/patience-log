import { createClient } from "@/lib/supabase/server";

// 링크로 들어온 뒤 이 시간이 지나면 비밀번호를 바꿀 수 없다. 로그인은 오래 유지되기 때문이다.
const LIMIT_MS = 60 * 60 * 1000;

// 비밀번호 찾기 메일의 링크로 들어온 사람만 알려 준다. 평소처럼 로그인한 사람이면 null이다.
// 어떻게 로그인했는지(amr)는 Supabase가 서명한 로그인 정보에 들어 있어 꾸며 낼 수 없다.
export async function getRecoveringUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  const recent = data?.claims.amr?.some(
    (entry) =>
      typeof entry === "object" &&
      entry.method === "recovery" &&
      Date.now() - entry.timestamp * 1000 < LIMIT_MS,
  );
  return data && recent ? { id: data.claims.sub, email: data.claims.email } : null;
}
