import type { Metadata } from "next";
import Link from "next/link";
import { signup } from "../auth/actions";
import { AuthForm } from "../auth/auth-form";

export const metadata: Metadata = { title: "가입 | 참은 기록" };

// 동의한 뒤에는 바꿀 수 없다. 무엇이 보이는지 바뀌면 이 문구부터 고친다.
function Consent() {
  return (
    <>
      <section className="flex flex-col gap-1 text-sm">
        <h2 className="font-bold">저장하는 것</h2>
        <ul className="list-disc pl-5">
          <li>이메일: 로그인할 때 사용해요</li>
          <li>
            “참았다”와 “무너졌다”를 남긴 시각, 메모: 쌓인 기록을 다시 보여 줄 때
            사용해요
          </li>
          <li>
            앱을 연 시각: 기록이 참는 데 도움이 됐는지 계산할 때 사용해요
          </li>
        </ul>
      </section>
      <section className="flex flex-col gap-1 text-sm">
        <label className="flex cursor-pointer items-start gap-2 py-1 text-base font-bold">
          <input
            name="allowOperatorView"
            type="checkbox"
            autoComplete="off"
            aria-describedby="consent-detail"
            className="mt-0.5 size-5 shrink-0 cursor-pointer accent-blue-600 outline-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2"
          />
          (선택) 운영자가 내 기록을 보는 것에 동의합니다
        </label>
        <ul id="consent-detail" className="list-disc pl-5">
          <li>
            보는 것: 이메일, “참았다”와 “무너졌다”를 남긴 시각, 메모 내용
          </li>
          <li>보는 기간: 테스트 기간 동안</li>
          <li>보는 이유: 누구에게 무엇을 물어볼지 고르려고</li>
          <li>
            동의하지 않아도 똑같이 사용할 수 있어요. 내 기록은 여러 사람의
            기록을 합친 숫자에만 들어가요.
          </li>
          <li>
            동의하면 나중에 바꿀 수 없어요. 그만 보여 주려면 탈퇴해서 기록을
            모두 지워야 해요.
          </li>
        </ul>
      </section>
    </>
  );
}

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
        done={{
          title: "메일을 확인해 주세요",
          mailGuide:
            "로 보낸 메일에서 링크를 눌러 주세요. 지금 쓰는 브라우저에서 열어야 바로 로그인돼요.",
          more: (
            <>
              <p>이미 가입한 이메일이면 메일이 오지 않아요. 로그인해 주세요.</p>
              <p>
                전에 가입하다가 멈춘 이메일이면 그때 정한 비밀번호와 동의가
                그대로 적용돼요
              </p>
            </>
          ),
        }}
      >
        <Consent />
      </AuthForm>
      <p>
        이미 가입했나요?{" "}
        <Link href="/login" className="underline outline-blue-600 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 active:text-blue-900 dark:hover:text-blue-400 dark:active:text-blue-200">
          로그인
        </Link>
      </p>
    </main>
  );
}
