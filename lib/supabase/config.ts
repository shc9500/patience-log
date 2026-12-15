import type { CookieOptionsWithName } from "@supabase/ssr";

// 값은 .env.local(배포본은 Vercel 환경 변수)에서 읽는다. 코드에 직접 쓰지 않는다.
export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL과 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY를 환경 변수에 넣어 주세요.",
    );
  }

  return { url, key };
}

// 로그인 정보는 서버에서만 다룬다. 브라우저 스크립트가 읽지 못하게 막는다.
export const cookieOptions: CookieOptionsWithName = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
};
