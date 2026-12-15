import type { Metadata } from "next";
import Link from "next/link";
import { signup } from "../auth/actions";
import { AuthForm } from "../auth/auth-form";

export const metadata: Metadata = { title: "가입 | 참은 기록" };

export default function SignupPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 p-6">
      <h1 className="text-xl font-bold">가입</h1>
      <AuthForm
        action={signup}
        submitLabel="가입하기"
        pendingLabel="가입하고 있어요"
        passwordAutoComplete="new-password"
        passwordHint="8자 이상"
      />
      <p>
        이미 가입했나요?{" "}
        <Link href="/login" className="underline outline-blue-600 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 active:text-blue-900 dark:hover:text-blue-400 dark:active:text-blue-200">
          로그인
        </Link>
      </p>
    </main>
  );
}
