import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { login } from "../auth/actions";
import { AuthForm } from "../auth/auth-form";
import { REMEMBERED_EMAIL } from "../auth/remembered-email";

export const metadata: Metadata = { title: "로그인 | 참은 기록" };

const NOTICES: Record<string, string> = {
  confirmed: "이메일 인증을 마쳤어요. 로그인해 주세요.",
  withdrawn: "탈퇴했어요. 계정과 기록을 모두 지웠어요.",
  "link-expired":
    "링크가 만료됐거나 이미 사용한 링크예요. 로그인이 안 되면 다시 가입해 주세요.",
};

// 기억한 이메일을 채운 채로 한 번에 보여 주려고, 미리 만들어 두지 않고 열 때마다 그린다.
export const instant = false;

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { notice } = await searchParams;
  const message =
    typeof notice === "string" && Object.hasOwn(NOTICES, notice)
      ? NOTICES[notice]
      : undefined;
  const rememberedEmail = (await cookies()).get(REMEMBERED_EMAIL)?.value;

  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 p-6">
      <h1 className="text-xl font-bold">로그인</h1>
      {message && <p role="status">{message}</p>}
      {/* Next.js는 전에 본 로그인 화면을 남겨 둔다. 기억한 이메일이 바뀌면 양식을 새로 그린다. */}
      <AuthForm
        key={rememberedEmail ?? ""}
        action={login}
        submitLabel="로그인"
        pendingLabel="로그인하고 있어요"
        passwordAutoComplete="current-password"
        defaultEmail={rememberedEmail}
      >
        <label className="flex cursor-pointer items-center gap-2 self-start py-1">
          <input
            name="rememberEmail"
            type="checkbox"
            autoComplete="off"
            defaultChecked={Boolean(rememberedEmail)}
            className="size-5 shrink-0 cursor-pointer accent-blue-600 outline-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2"
          />
          이메일 기억하기
        </label>
      </AuthForm>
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
