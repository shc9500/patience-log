import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { Header } from "./header";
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
      <Suspense fallback={null}>
        <Visit />
      </Suspense>
      <Suspense
        fallback={
          <>
            <Header />
            <p>불러오고 있어요</p>
          </>
        }
      >
        <Records />
      </Suspense>
    </main>
  );
}
