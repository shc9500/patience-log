"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { AuthState } from "./actions";

type Props = {
  action: (state: AuthState, formData: FormData) => Promise<AuthState>;
  submitLabel: string;
  pendingLabel: string;
  // 하나만 쓰면 다른 칸은 보여 주지 않는다.
  fields?: "email" | "password";
  passwordLabel?: string;
  passwordAutoComplete?: "new-password" | "current-password";
  passwordHint?: string;
  // 이메일 칸이 없을 때 누구의 비밀번호인지 보여 준다.
  accountEmail?: string;
  // 메일을 보낸 뒤 양식 대신 보여 줄 안내. mailGuide는 받는 이메일 바로 뒤에 이어진다.
  done?: { title: string; mailGuide: string; more: ReactNode };
  // 버튼 바로 위에 더 보여 줄 것. 여기 있는 입력 칸도 함께 보내진다.
  children?: ReactNode;
};

const focusClass =
  "outline-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2";
const errorClass = "text-red-600 empty:hidden dark:text-red-400";
const inputClass = `rounded border border-gray-500 bg-transparent px-3 py-2 placeholder:text-gray-600 aria-invalid:border-red-600 dark:placeholder:text-gray-400 dark:aria-invalid:border-red-400 ${focusClass}`;

export function AuthForm(props: Props) {
  const [visit, setVisit] = useState({ id: 0, focusEmail: false });

  // Next.js는 다른 화면에 다녀와도 이 화면의 상태를 남겨 둔다.
  // 지난 오류나 완료 안내, 입력한 비밀번호가 남지 않게 화면을 떠날 때 비운다.
  useLayoutEffect(
    () => () => setVisit(({ id }) => ({ id: id + 1, focusEmail: false })),
    [],
  );

  return (
    <Fields
      key={visit.id}
      {...props}
      focusEmail={visit.focusEmail}
      onStartOver={() =>
        setVisit(({ id }) => ({ id: id + 1, focusEmail: true }))
      }
    />
  );
}

function Fields({
  action,
  submitLabel,
  pendingLabel,
  fields,
  passwordLabel = "비밀번호",
  passwordAutoComplete,
  passwordHint,
  accountEmail,
  done,
  children,
  focusEmail,
  onStartOver,
}: Props & { focusEmail: boolean; onStartOver: () => void }) {
  const [state, formAction, pending] = useActionState(action, {
    status: "idle",
  });
  const errorId = useId();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const sentRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (focusEmail) emailRef.current?.focus();
  }, [focusEmail]);

  // 결과가 나오면 다음에 볼 곳으로 키보드 위치를 옮긴다.
  useEffect(() => {
    if (state.status === "sent") sentRef.current?.focus();
    else if (state.field === "password") passwordRef.current?.focus();
    else if (state.field) emailRef.current?.focus();
  }, [state]);

  if (state.status === "sent") {
    return (
      <div className="flex flex-col items-start gap-2">
        <p ref={sentRef} tabIndex={-1} className="font-bold outline-none">
          {done?.title}
        </p>
        <p>
          <span className="[overflow-wrap:anywhere]">{state.email}</span>
          {done?.mailGuide}
        </p>
        {done?.more}
        <button
          type="button"
          onClick={onStartOver}
          className={`cursor-pointer rounded border border-gray-500 px-3 py-2 hover:bg-gray-500/20 active:bg-gray-500/40 ${focusClass}`}
        >
          이메일 다시 입력하기
        </button>
      </div>
    );
  }

  const hasError = state.status === "error" && !pending;
  const emailInvalid =
    hasError && (state.field === "email" || state.field === "both");
  const passwordInvalid =
    hasError && (state.field === "password" || state.field === "both");

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        // action에 맡기면 제출한 뒤 칸이 비워진다. 입력한 값이 남게 직접 보낸다.
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        if (!pending) startTransition(() => formAction(formData));
      }}
      noValidate
      className="flex flex-col gap-4"
    >
      {accountEmail && (
        <>
          <p className="[overflow-wrap:anywhere]">{accountEmail}</p>
          {/* 비밀번호 관리 앱이 어느 계정의 비밀번호인지 알 수 있게 한다. */}
          <input
            type="email"
            autoComplete="username"
            value={accountEmail}
            readOnly
            hidden
          />
        </>
      )}
      {fields !== "password" && (
        <label className="flex flex-col gap-1">
          이메일
          <input
            ref={emailRef}
            name="email"
            type="email"
            autoComplete="email"
            placeholder="ex. email@name.com"
            aria-invalid={emailInvalid}
            aria-describedby={emailInvalid ? errorId : undefined}
            className={inputClass}
          />
        </label>
      )}
      {fields !== "email" && (
        <label className="flex flex-col gap-1">
          {passwordLabel}
          <input
            ref={passwordRef}
            name="password"
            type="password"
            autoComplete={passwordAutoComplete}
            aria-invalid={passwordInvalid}
            aria-describedby={passwordInvalid ? errorId : undefined}
            className={inputClass}
          />
          {passwordHint && <span className="text-sm">{passwordHint}</span>}
        </label>
      )}
      <p id={errorId} role="alert" className={errorClass}>
        {hasError && state.field ? state.message : null}
      </p>
      {/* 보내는 동안 동의를 바꾸면 화면과 저장된 값이 달라진다. 그동안은 누르지 못하게 한다. */}
      <div
        className="contents"
        onClickCapture={(event) => {
          if (pending) event.preventDefault();
        }}
      >
        {children}
      </div>
      {/* 칸과 상관없는 오류는 누른 자리에서 보이게 버튼 바로 위에 둔다. */}
      <p role="alert" className={errorClass}>
        {hasError && !state.field ? state.message : null}
      </p>
      {/* disabled로 막으면 키보드 위치를 잃어서, 모양만 바꾸고 제출은 onSubmit에서 막는다. */}
      <button
        type="submit"
        aria-disabled={pending}
        className={`cursor-pointer rounded bg-blue-600 px-3 py-2 text-white hover:bg-blue-700 active:bg-blue-900 aria-disabled:cursor-default aria-disabled:bg-gray-500 ${focusClass}`}
      >
        {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}
