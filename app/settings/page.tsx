import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { ThemeSwitch } from "../theme";
import { InstallGuide } from "./install-guide";
import { Withdraw } from "./withdraw";

export const metadata: Metadata = { title: "설정 | 오잘참" };

async function Account({
  searchParams,
}: Pick<PageProps<"/settings">, "searchParams">) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  // proxy.ts에서 먼저 막지만, 화면을 그리기 전에 한 번 더 확인한다.
  if (!data) redirect("/login");
  const { notice } = await searchParams;

  return (
    <>
      <section className="flex flex-col gap-2">
        <h2 className="font-bold">탈퇴</h2>
        <p>계정과 기록, 메모, 앱을 연 시각을 모두 지워요.</p>
        {notice === "withdraw-failed" && (
          <p role="alert" className="text-red-600 dark:text-red-400">
            탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요.
          </p>
        )}
        <Withdraw />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-bold">로그아웃</h2>
        <p className="[overflow-wrap:anywhere]">{data.claims.email}</p>
        <form action="/auth/logout" method="post">
          <button
            type="submit"
            className="cursor-pointer rounded border border-gray-500 px-3 py-2 outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40"
          >
            로그아웃
          </button>
        </form>
      </section>
    </>
  );
}

export default function SettingsPage({ searchParams }: PageProps<"/settings">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-8 px-6 pt-6 pb-10">
      <header className="relative flex min-h-11 items-center justify-center">
        <Link
          href="/"
          aria-label="내 기록으로 돌아가기"
          className="absolute left-0 -ml-3 flex size-11 items-center justify-center rounded outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:-outline-offset-2 active:bg-gray-500/40"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-6 fill-none stroke-current stroke-2"
          >
            <path
              d="M15 5l-7 7 7 7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
        <h1 className="text-lg font-bold">설정</h1>
      </header>
      <InstallGuide />
      <ThemeSwitch />
      <Suspense fallback={<p>불러오고 있어요</p>}>
        <Account searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
