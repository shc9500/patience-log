"use client";

import { useId, useState, type RefObject } from "react";
import { MAIN_BUTTON, Modal } from "../modal";

// 동의한 뒤에는 바꿀 수 없다. 저장하는 것이나 운영자가 보는 것이 바뀌면 이 문구부터 고친다.
function Details() {
  return (
    <div className="flex flex-col gap-4 text-sm">
      <section className="flex flex-col gap-1">
        <h3 className="font-bold">저장하는 것</h3>
        <ul className="list-disc pl-5">
          <li>이메일: 로그인할 때 사용해요</li>
          <li>
            “참았다”를 남긴 시각, 메모: 쌓인 기록을 다시 보여 줄 때 사용해요
          </li>
          <li>
            앱을 연 시각: 기록이 참는 데 도움이 됐는지 계산할 때 사용해요
          </li>
          <li>탈퇴하면 모두 지워지고 되돌릴 수 없어요</li>
        </ul>
      </section>
      <section className="flex flex-col gap-1">
        <h3 className="font-bold">운영자가 내 기록을 보는 것</h3>
        <ul className="list-disc pl-5">
          <li>보는 것: 이메일, “참았다”를 남긴 시각, 메모 내용</li>
          <li>보는 기간: 테스트 기간 동안</li>
          <li>보는 이유: 누구에게 무엇을 물어볼지 고르려고</li>
          <li>
            동의하면 나중에 바꿀 수 없어요. 그만 보여 주려면 탈퇴해서 기록을
            모두 지워야 해요.
          </li>
        </ul>
      </section>
    </div>
  );
}

// 가입할 때 꼭 받는 동의. 내용은 "자세히"를 누르면 보여 준다.
export function Terms({
  checkboxRef,
  missing,
  onChange,
}: {
  checkboxRef: RefObject<HTMLInputElement | null>;
  // 동의하지 않고 가입하기를 눌렀다.
  missing: boolean;
  onChange: () => void;
}) {
  const [open, setOpen] = useState(false);
  const messageId = useId();

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <label className="flex cursor-pointer items-center gap-2 py-2">
          <input
            ref={checkboxRef}
            name="agreeTerms"
            type="checkbox"
            autoComplete="off"
            required
            onChange={onChange}
            aria-invalid={missing}
            aria-describedby={messageId}
            className="size-5 shrink-0 cursor-pointer accent-blue-600 outline-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2"
          />
          (필수) 서비스 이용 약관 동의
        </label>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="-mr-2 shrink-0 cursor-pointer rounded px-2 py-2 text-sm text-gray-600 underline outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40 dark:text-gray-400"
        >
          자세히<span className="sr-only"> (서비스 이용 약관)</span>
        </button>
      </div>
      <p
        id={messageId}
        role="alert"
        className="text-sm text-red-600 empty:hidden dark:text-red-400"
      >
        {missing && "서비스 이용 약관에 동의해 주세요"}
      </p>
      {open && (
        <Modal
          title="서비스 이용 약관"
          busy={false}
          onClose={() => setOpen(false)}
          sheet
          closeButton
        >
          <Details />
          <button
            type="button"
            data-first-focus
            onClick={() => setOpen(false)}
            className={MAIN_BUTTON}
          >
            확인
          </button>
        </Modal>
      )}
    </div>
  );
}
