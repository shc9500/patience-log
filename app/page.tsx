import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { OpenTracker } from "./open-tracker";
import { Records } from "./records";

async function Visit() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  // proxy.ts에서 먼저 막지만, 화면을 그리기 전에 한 번 더 확인한다.
  if (!data) redirect("/login");

  return <OpenTracker userId={data.claims.sub} />;
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-6 px-6 pt-6">
      <h1 className="sr-only">오잘참</h1>
      {/* 이메일과 로그아웃, 탈퇴는 설정에 있다. 기록이 늦게 와도 설정은 열 수 있다. */}
      <header className="flex min-h-11 items-center justify-end">
        <Link
          href="/settings"
          className="-mr-2 rounded px-2 py-2 text-sm text-gray-600 underline outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40 dark:text-gray-400"
        >
          설정
        </Link>
      </header>
      <Suspense fallback={null}>
        <Visit />
      </Suspense>
      <Suspense fallback={<p>불러오고 있어요</p>}>
        <Records />
      </Suspense>
    </main>
  );
}
