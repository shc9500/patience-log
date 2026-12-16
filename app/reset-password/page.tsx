import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { resetPassword } from "../auth/actions";
import { AuthForm } from "../auth/auth-form";
import { getRecoveringUser } from "../auth/recovery";
import { FocusedText } from "../focused-text";

export const metadata: Metadata = { title: "새 비밀번호 | 참은 기록" };

const linkClass =
  "self-start rounded border border-gray-500 px-3 py-2 outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40";

async function Content({
  searchParams,
}: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { notice } = await searchParams;

  if (notice === "done") {
    return (
      <div className="flex flex-col items-start gap-2">
        <FocusedText className="font-bold">비밀번호를 바꿨어요</FocusedText>
        <p>
          다른 기기에서는 곧 로그아웃돼요. 새 비밀번호로 다시 로그인해 주세요.
        </p>
        <Link href="/" className={linkClass}>
          내 기록 보기
        </Link>
      </div>
    );
  }

  const user = notice ? null : await getRecoveringUser();

  if (!user) {
    return (
      <>
        <FocusedText>
          {notice === "other-browser"
            ? "이 링크로는 비밀번호를 바꿀 수 없어요. 메일을 다시 받아 지금 쓰는 브라우저에서 열어 주세요."
            : "링크가 만료됐거나 이미 사용한 링크예요. 메일을 다시 받아 주세요."}
        </FocusedText>
        <Link href="/forgot-password" className={linkClass}>
          메일 다시 받기
        </Link>
      </>
    );
  }

  return (
    <AuthForm
      action={resetPassword.bind(null, user.id)}
      fields="password"
      passwordLabel="새 비밀번호"
      submitLabel="비밀번호 바꾸기"
      pendingLabel="비밀번호를 바꾸고 있어요"
      passwordAutoComplete="new-password"
      passwordHint="8자 이상"
      accountEmail={user.email}
    />
  );
}

export default function ResetPasswordPage({
  searchParams,
}: PageProps<"/reset-password">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 p-6">
      <h1 className="text-xl font-bold">새 비밀번호 정하기</h1>
      <Suspense fallback={<p>불러오고 있어요</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
