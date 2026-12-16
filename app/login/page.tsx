import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { login } from "../auth/actions";
import { AuthForm } from "../auth/auth-form";

export const metadata: Metadata = { title: "로그인 | 참은 기록" };

const NOTICES: Record<string, string> = {
  confirmed: "이메일 인증을 마쳤어요. 로그인해 주세요.",
  "link-expired":
    "링크가 만료됐거나 이미 사용한 링크예요. 로그인이 안 되면 다시 가입해 주세요.",
};

async function Notice({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const { notice } = await searchParams;
  const message =
    typeof notice === "string" && Object.hasOwn(NOTICES, notice)
      ? NOTICES[notice]
      : undefined;

  return message ? <p role="status">{message}</p> : null;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 p-6">
      <h1 className="text-xl font-bold">로그인</h1>
      <Suspense fallback={null}>
        <Notice searchParams={searchParams} />
      </Suspense>
      <AuthForm
        action={login}
        submitLabel="로그인"
        pendingLabel="로그인하고 있어요"
        passwordAutoComplete="current-password"
      />
      <Link href="/forgot-password" className="self-start underline outline-blue-600 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 active:text-blue-900 dark:hover:text-blue-400 dark:active:text-blue-200">
        비밀번호를 잊었어요
      </Link>
      <p>
        처음인가요?{" "}
        <Link href="/signup" className="underline outline-blue-600 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 active:text-blue-900 dark:hover:text-blue-400 dark:active:text-blue-200">
          가입하기
        </Link>
      </p>
    </main>
  );
}
