import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { cookieOptions, getSupabaseConfig } from "./config";

// 요청마다 새로 만든다. 여러 요청이 함께 쓰면 다른 사람의 로그인 정보가 섞일 수 있다.
export async function createClient() {
  const cookieStore = await cookies();
  // 로그인 확인은 현재 시각을 읽는다. 미리 만들어 두지 않고 요청이 올 때 실행한다.
  await io();
  const { url, key } = getSupabaseConfig();

  return createServerClient(url, key, {
    cookieOptions,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // 서버 컴포넌트에서는 쿠키를 쓸 수 없다. 로그인 갱신은 proxy.ts가 맡는다.
        }
      },
    },
  });
}
