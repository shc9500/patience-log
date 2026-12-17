import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { OpenTracker } from "./open-tracker";
import { Records } from "./records";

async function Account() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  // proxy.ts에서 먼저 막지만, 화면을 그리기 전에 한 번 더 확인한다.
  if (!data) redirect("/login");

  return (
    <>
      <OpenTracker userId={data.claims.sub} />
      <form action="/auth/logout" method="post" className="shrink-0">
        <button
          type="submit"
          className="cursor-pointer rounded border border-gray-500 px-3 py-2 outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40"
        >
          로그아웃
        </button>
      </form>
      <p className="min-w-32 flex-1 text-sm [overflow-wrap:anywhere] text-gray-600 dark:text-gray-400">
        {data.claims.email}
      </p>
      {/* 탈퇴는 자주 쓰지 않아 작게 둔다. */}
      <Link
        href="/settings"
        className="shrink-0 rounded px-2 py-2 text-sm text-gray-600 underline outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40 dark:text-gray-400"
      >
        설정
      </Link>
    </>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-6 px-6 pt-6">
      <h1 className="sr-only">참은 기록</h1>
      {/* 기록이 늦게 와도 로그아웃은 할 수 있게 따로 불러온다. */}
      <header className="flex min-h-11 flex-wrap items-center gap-3">
        <Suspense fallback={null}>
          <Account />
        </Suspense>
      </header>
      <Suspense fallback={<p>불러오고 있어요</p>}>
        <Records />
      </Suspense>
    </main>
  );
}
