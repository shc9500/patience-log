import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions, getSupabaseConfig } from "./config";

// 로그인하지 않아도 열 수 있는 주소. 여기에 없는 주소는 모두 로그인이 필요하다.
const PUBLIC_PATHS = [
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/auth/confirm",
  "/auth/reset",
  "/auth/logout",
  // 로그인이 풀린 채 누르면 안에서 로그인 화면으로 보낸다.
  "/auth/withdraw",
];

function copySession(from: NextResponse, to: NextResponse) {
  from.cookies.getAll().forEach((cookie) => to.cookies.set(cookie));
  ["cache-control", "expires", "pragma"].forEach((name) => {
    const value = from.headers.get(name);
    if (value) to.headers.set(name, value);
  });
}

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = getSupabaseConfig();

  const supabase = createServerClient(url, key, {
    cookieOptions,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        // 여러 번 불릴 수 있어, 앞에서 담은 쿠키와 캐시 금지 설정을 이어받는다.
        const previous = response;
        response = NextResponse.next({ request });
        copySession(previous, response);
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([name, value]) =>
          response.headers.set(name, value),
        );
      },
    },
  });

  // 로그인 정보를 검증하고, 만료됐으면 새로 받아 로그인을 유지한다.
  const { data } = await supabase.auth.getClaims();

  if (!data && !PUBLIC_PATHS.includes(request.nextUrl.pathname)) {
    const redirect = NextResponse.redirect(new URL("/login", request.url));
    copySession(response, redirect);
    return redirect;
  }

  return response;
}
