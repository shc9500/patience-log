import type { Metadata } from "next";
import Link from "next/link";
import { requestPasswordReset } from "../auth/actions";
import { AuthForm } from "../auth/auth-form";

export const metadata: Metadata = { title: "비밀번호 찾기 | 참은 기록" };

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 p-6">
      <h1 className="text-xl font-bold">비밀번호 찾기</h1>
      <AuthForm
        action={requestPasswordReset}
        fields="email"
        submitLabel="메일 받기"
        pendingLabel="메일을 보내고 있어요"
        done={{
          title: "메일을 보냈어요",
          mailGuide:
            "로 보낸 메일에서 링크를 눌러 새 비밀번호를 정해 주세요. 5분 안에 지금 쓰는 브라우저에서 열어야 해요.",
          more: (
            <p>
              가입하지 않은 이메일이면 메일이 오지 않아요. 메일이 없으면 이메일
              주소를 확인하고 잠시 후 다시 시도해 주세요.
            </p>
          ),
        }}
      />
      <p>
        비밀번호가 기억났나요?{" "}
        <Link
          href="/login"
          className="underline outline-blue-600 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 active:text-blue-900 dark:hover:text-blue-400 dark:active:text-blue-200"
        >
          로그인
        </Link>
      </p>
    </main>
  );
}
