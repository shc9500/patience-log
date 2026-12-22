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
import { ResendButton } from "./resend-button";
import { Terms } from "./terms";
import {
  checkEmail,
  checkNewPassword,
  missingPasswordLength,
  normalizeEmail,
  PASSWORD_RULE,
} from "./validation";

type Props = {
  action: (state: AuthState, formData: FormData) => Promise<AuthState>;
  submitLabel: string;
  pendingLabel: string;
  // 하나만 쓰면 다른 칸은 보여 주지 않는다.
  fields?: "email" | "password";
  passwordLabel?: string;
  passwordAutoComplete?: "new-password" | "current-password";
  // 미리 채워 둘 이메일
  defaultEmail?: string;
  // 이메일 칸이 없을 때 누구의 비밀번호인지 보여 준다.
  accountEmail?: string;
  // 메일을 보낸 뒤 양식 대신 보여 줄 안내. mailGuide는 받는 이메일 바로 뒤에 이어진다.
  // resend면 인증 메일 다시 보내기를 함께 보여 준다.
  done?: { title: string; mailGuide: string; more: ReactNode; resend?: boolean };
  // 약관에 동의해야 보낼 수 있다.
  terms?: boolean;
  // 버튼 바로 위에 더 보여 줄 것. 여기 있는 입력 칸도 함께 보내진다.
  children?: ReactNode;
};

const focusClass =
  "outline-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2";
const errorClass = "text-red-600 empty:hidden dark:text-red-400";
const inputClass = `rounded border border-gray-500 bg-transparent px-3 py-2 placeholder:text-gray-600 data-valid:border-green-700 aria-invalid:border-red-600 aria-invalid:outline-red-600 dark:placeholder:text-gray-400 dark:data-valid:border-green-400 dark:aria-invalid:border-red-400 dark:aria-invalid:outline-red-400 ${focusClass}`;

// 입력한 값의 상태. 셋 중 하나만 보여 준다.
type Check = { error?: string | null; valid?: string; hint?: string };

// 입력하는 동안에는 맞는지 틀린지 말하지 않는다. 다 입력하고 칸을 떠나거나(left) 버튼을 누르면 알려 준다.
function checkEmailField(email: string, left: boolean): Check {
  if (!left || !email.trim()) return {};
  const error = checkEmail(email);
  return error ? { error } : { valid: "이메일 형식이 맞아요" };
}

function checkPasswordField(password: string, left: boolean): Check {
  if (!password) return { hint: PASSWORD_RULE };
  if (!left) {
    const missing = missingPasswordLength(password);
    return { hint: missing > 0 ? `${missing}자 더 입력해 주세요` : PASSWORD_RULE };
  }
  const error = checkNewPassword(password);
  return error ? { error } : { valid: "사용할 수 있는 비밀번호예요" };
}

// 안내가 바뀌어도 아래 칸이 밀리지 않게 한 줄 자리를 늘 비워 둔다.
function FieldMessage({ id, check }: { id: string; check: Check }) {
  return (
    <div id={id} className="min-h-5 text-sm">
      <p role="alert" className={errorClass}>
        {check.error}
      </p>
      <p
        role="status"
        className="text-green-700 empty:hidden dark:text-green-400"
      >
        {check.error ? null : check.valid}
      </p>
      <p className="text-gray-600 empty:hidden dark:text-gray-400">
        {check.error || check.valid ? null : check.hint}
      </p>
    </div>
  );
}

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
  defaultEmail = "",
  accountEmail,
  done,
  terms = false,
  children,
  focusEmail,
  onStartOver,
}: Props & { focusEmail: boolean; onStartOver: () => void }) {
  const [state, formAction, pending] = useActionState(action, {
    status: "idle",
  });
  // 칸의 값은 브라우저가 갖고 있고, 여기에는 안내를 보여 주려고 옮겨 적는다.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // 입력을 마치고 떠난 칸. 다시 고치기 시작하면 떠날 때까지 안내를 거둔다.
  const [left, setLeft] = useState({ email: false, password: false });
  const [edited, setEdited] = useState({ email: false, password: false });
  // 마지막으로 보낸 값. 서버가 알려 준 오류는 이 값일 때만 보여 준다.
  // 화면이 준비되기 전에 보냈으면 비어 있고, 그때는 칸을 고치기 전까지 보여 준다.
  const [submitted, setSubmitted] = useState<{
    email: string;
    password: string;
  } | null>(null);
  // 약관에 동의하지 않고 버튼을 눌렀다.
  const [termsMissing, setTermsMissing] = useState(false);
  const termsRef = useRef<HTMLInputElement>(null);
  const emailMessageId = useId();
  const passwordMessageId = useId();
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
        {state.resumed && (
          <p className="font-bold">
            이미 가입을 시작한 이메일이라 인증 메일을 다시 보냈어요. 처음 가입할 때
            정한 비밀번호와 동의가 그대로예요. 비밀번호가 기억나지 않으면 인증한
            뒤 로그인 화면의 &ldquo;비밀번호를 잊었어요&rdquo;로 새로 정해
            주세요.
          </p>
        )}
        {done?.more}
        {done?.resend && state.email && (
          <ResendButton email={state.email} justSent />
        )}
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
  const sameEmail = submitted
    ? normalizeEmail(submitted.email) === normalizeEmail(email)
    : !edited.email;
  const samePassword = submitted
    ? submitted.password === password
    : !edited.password;
  // 어느 칸이 다른지 모르면(both) 두 칸을 함께 표시하고 문구는 아래 칸에 한 번만 쓴다.
  const bothWrong =
    hasError && state.field === "both" && sameEmail && samePassword;

  const emailCheck = checkEmailField(email, left.email);
  if (hasError && state.field === "email" && sameEmail) {
    emailCheck.error ??= state.message;
  }
  const passwordCheck =
    passwordAutoComplete === "new-password"
      ? checkPasswordField(password, left.password)
      : {};
  if (bothWrong || (hasError && state.field === "password" && samePassword)) {
    passwordCheck.error ??= state.message;
  }
  if (bothWrong) emailCheck.valid = undefined;

  const emailInvalid = Boolean(emailCheck.error) || bothWrong;
  const passwordInvalid = Boolean(passwordCheck.error);
  // 화면에 이유가 보이는 오류가 있으면 고칠 때까지 보내지 않는다.
  // 로그인 정보가 다르다는 오류는 그대로 다시 시도할 수 있게 둔다.
  const blocked = Boolean(
    emailCheck.error || (passwordCheck.error && !bothWrong),
  );

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        // action에 맡기면 제출한 뒤 칸이 비워진다. 입력한 값이 남게 직접 보낸다.
        event.preventDefault();
        if (pending) return;
        const formData = new FormData(event.currentTarget);
        const values = {
          email: String(formData.get("email") ?? ""),
          password: String(formData.get("password") ?? ""),
        };
        // 브라우저가 알리지 않고 채운 값이 있으면 화면의 오류는 옛 값의 것이다. 그때는 보내서 확인한다.
        const upToDate = values.email === email && values.password === password;
        if (blocked && upToDate) {
          (emailCheck.error ? emailRef : passwordRef).current?.focus();
          return;
        }
        setEmail(values.email);
        setPassword(values.password);
        // 버튼을 누른 것도 입력을 마친 것이다. Enter로 보내면 칸을 떠나지 않은 채일 수 있다.
        setLeft({ email: true, password: true });
        const notAgreed = terms && !formData.has("agreeTerms");
        setTermsMissing(notAgreed);
        const wrong =
          values.email.trim() && fields !== "password" && checkEmail(values.email)
            ? emailRef
            : values.password &&
                passwordAutoComplete === "new-password" &&
                checkNewPassword(values.password)
              ? passwordRef
              : // 빈칸이 있으면 서버가 그 칸을 먼저 알려 준다.
                notAgreed && values.email.trim() && values.password
                ? termsRef
                : null;
        if (wrong) {
          wrong.current?.focus();
          return;
        }
        setSubmitted(values);
        startTransition(() => formAction(formData));
      }}
      noValidate
      className="flex flex-col gap-3"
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
        <div className="flex flex-col gap-1">
          <label className="flex flex-col gap-1">
            이메일
            <input
              ref={emailRef}
              name="email"
              type="email"
              autoComplete="email"
              placeholder="ex. email@name.com"
              defaultValue={defaultEmail}
              onChange={(event) => {
                setEmail(event.target.value);
                setEdited((v) => ({ ...v, email: true }));
                setLeft((v) => ({ ...v, email: false }));
              }}
              onBlur={(event) => {
                if (event.target.value) setLeft((v) => ({ ...v, email: true }));
              }}
              aria-invalid={emailInvalid}
              aria-describedby={
                emailInvalid && !emailCheck.error
                  ? passwordMessageId
                  : emailMessageId
              }
              data-valid={emailCheck.valid && !emailInvalid ? "" : undefined}
              className={inputClass}
            />
          </label>
          <FieldMessage id={emailMessageId} check={emailCheck} />
        </div>
      )}
      {fields !== "email" && (
        <div className="flex flex-col gap-1">
          <label className="flex flex-col gap-1">
            {passwordLabel}
            <input
              ref={passwordRef}
              name="password"
              type="password"
              autoComplete={passwordAutoComplete}
              onChange={(event) => {
                setPassword(event.target.value);
                setEdited((v) => ({ ...v, password: true }));
                setLeft((v) => ({ ...v, password: false }));
              }}
              onBlur={(event) => {
                if (event.target.value)
                  setLeft((v) => ({ ...v, password: true }));
              }}
              aria-invalid={passwordInvalid}
              aria-describedby={passwordMessageId}
              data-valid={
                passwordCheck.valid && !passwordInvalid ? "" : undefined
              }
              className={inputClass}
            />
          </label>
          <FieldMessage id={passwordMessageId} check={passwordCheck} />
        </div>
      )}
      {/* 보내는 동안 동의를 바꾸면 화면과 저장된 값이 달라진다. 그동안은 누르지 못하게 한다. */}
      <div
        className="contents"
        onClickCapture={(event) => {
          if (pending) event.preventDefault();
        }}
      >
        {children}
        {terms && (
          <Terms
            checkboxRef={termsRef}
            missing={termsMissing}
            onChange={() => setTermsMissing(false)}
          />
        )}
      </div>
      {/* 칸과 상관없는 오류는 누른 자리에서 보이게 버튼 바로 위에 둔다. */}
      <p role="alert" className={errorClass}>
        {hasError && !state.field ? state.message : null}
      </p>
      {/* 인증 전이라 로그인하지 못했으면, 그 이메일로 인증 메일을 다시 보낼 수 있게 한다. */}
      {hasError && state.unconfirmed && state.email && sameEmail && (
        <ResendButton key={state.email} email={state.email} />
      )}
      {/* disabled로 막으면 키보드 위치를 잃어서, 모양만 바꾸고 제출은 onSubmit에서 막는다. */}
      <button
        type="submit"
        aria-disabled={pending || blocked}
        className={`cursor-pointer rounded bg-blue-600 px-3 py-2 text-white hover:bg-blue-700 active:bg-blue-900 aria-disabled:cursor-default aria-disabled:bg-gray-500 ${focusClass}`}
      >
        {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}
