import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { logout } from "./auth/actions";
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
      <p className="[overflow-wrap:anywhere]">{data.claims.email}</p>
      <form action={logout}>
        <button
          type="submit"
          className="cursor-pointer rounded border border-gray-500 px-3 py-2 outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40"
        >
          로그아웃
        </button>
      </form>
    </>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col items-start gap-6 p-6">
      <h1 className="text-xl font-bold">참은 기록</h1>
      {/* 기록이 늦게 와도 로그아웃은 할 수 있게 따로 불러온다. */}
      <Suspense fallback={<p>불러오고 있어요</p>}>
        <Records />
      </Suspense>
      <Suspense fallback={null}>
        <Account />
      </Suspense>
    </main>
  );
}
