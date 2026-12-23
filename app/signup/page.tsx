import type { Metadata } from "next";
import Link from "next/link";
import { signup } from "../auth/actions";
import { AuthForm } from "../auth/auth-form";

export const metadata: Metadata = { title: "가입 | 오잘참" };

export default function SignupPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 p-6">
      <h1 className="text-xl font-bold">가입</h1>
      <AuthForm
        action={signup}
        submitLabel="가입하기"
        pendingLabel="가입하고 있어요"
        passwordAutoComplete="new-password"
        done={{
          title: "메일을 확인해 주세요",
          mailGuide:
            "로 보낸 메일에서 링크를 눌러 주세요. 지금 쓰는 브라우저에서 열어야 바로 로그인돼요.",
          more: (
            <p>
              메일이 안 보이면 스팸함을 확인하거나 아래에서 다시 보내 주세요.
              24시간 안에 인증하지 않으면 가입이 취소되고, 그 뒤에는 처음부터 다시
              가입할 수 있어요.
            </p>
          ),
          resend: true,
        }}
        terms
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
