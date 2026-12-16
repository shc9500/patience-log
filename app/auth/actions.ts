"use server";

import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getRecoveringUser } from "./recovery";

export type AuthState = {
  status: "idle" | "error" | "sent";
  message?: string;
  // 어느 칸을 고치면 되는지. 입력과 상관없는 오류면 비워 둔다.
  field?: "email" | "password" | "both";
  // 메일을 보낸 주소
  email?: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
// Supabase가 받는 가장 긴 비밀번호. 한글은 한 글자가 3바이트다.
const MAX_PASSWORD_BYTES = 72;

function readForm(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  };
}

function checkNewPassword(password: string): AuthState | null {
  const message =
    password.length < MIN_PASSWORD_LENGTH
      ? `비밀번호를 ${MIN_PASSWORD_LENGTH}자 이상 입력해 주세요`
      : Buffer.byteLength(password) > MAX_PASSWORD_BYTES
        ? "더 짧은 비밀번호를 입력해 주세요"
        : null;
  return message ? { status: "error", field: "password", message } : null;
}

export async function signup(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const { email, password } = readForm(formData);

  if (!EMAIL_PATTERN.test(email)) {
    return {
      status: "error",
      field: "email",
      message: "이메일 주소를 다시 확인해 주세요",
    };
  }
  const passwordError = checkNewPassword(password);
  if (passwordError) return passwordError;

  const origin = (await headers()).get("origin");
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      ...(origin && { emailRedirectTo: `${origin}/auth/confirm` }),
      // 계정이 생길 때 DB가 이 값을 읽어 동의 여부를 남긴다(create_profile_on_signup).
      data: { allow_operator_view: formData.get("allowOperatorView") === "on" },
    },
  });

  if (error) {
    switch (error.code) {
      case "email_address_invalid":
        return {
          status: "error",
          field: "email",
          message: "이메일 주소를 다시 확인해 주세요",
        };
      case "weak_password":
        return {
          status: "error",
          field: "password",
          message: "더 길거나 복잡한 비밀번호를 입력해 주세요",
        };
      case "email_address_not_authorized":
        return {
          status: "error",
          field: "email",
          message: "지금은 이 이메일로 인증 메일을 보낼 수 없어요",
        };
      case "over_email_send_rate_limit":
      case "over_request_rate_limit":
        return {
          status: "error",
          message: "요청이 많아 메일을 보내지 못했어요. 잠시 후 다시 시도해 주세요.",
        };
      default:
        console.error("signup failed", error.code, error.status);
        return {
          status: "error",
          message: "가입하지 못했어요. 잠시 후 다시 시도해 주세요.",
        };
    }
  }

  return { status: "sent", email };
}

export async function login(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const { email, password } = readForm(formData);

  if (!email || !password) {
    const field = email ? "password" : password ? "email" : "both";
    const message = {
      email: "이메일을 입력해 주세요",
      password: "비밀번호를 입력해 주세요",
      both: "이메일과 비밀번호를 입력해 주세요",
    }[field];
    return { status: "error", field, message };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    switch (error.code) {
      case "invalid_credentials":
      case "validation_failed":
        return {
          status: "error",
          field: "both",
          message: "이메일이나 비밀번호를 다시 확인해 주세요",
        };
      case "email_not_confirmed":
        return {
          status: "error",
          message: "받은 메일에서 링크를 눌러 인증을 마쳐 주세요",
        };
      case "over_request_rate_limit":
        return {
          status: "error",
          message: "로그인을 여러 번 시도했어요. 잠시 후 다시 시도해 주세요.",
        };
      default:
        console.error("login failed", error.code, error.status);
        return {
          status: "error",
          message: "로그인하지 못했어요. 잠시 후 다시 시도해 주세요.",
        };
    }
  }

  redirect("/");
}

export async function requestPasswordReset(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const { email } = readForm(formData);

  if (!EMAIL_PATTERN.test(email)) {
    return {
      status: "error",
      field: "email",
      message: "이메일 주소를 다시 확인해 주세요",
    };
  }

  const origin = (await headers()).get("origin");
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(
    email,
    origin ? { redirectTo: `${origin}/auth/reset` } : undefined,
  );

  if (error) {
    console.error("password reset failed", error.code, error.status);
    switch (error.code) {
      case "email_address_invalid":
        return {
          status: "error",
          field: "email",
          message: "이메일 주소를 다시 확인해 주세요",
        };
      // 이 두 오류는 가입한 이메일일 때만 나온다. 오류로 보여 주면 누가 가입했는지 알 수 있게 된다.
      case "over_email_send_rate_limit":
      case "email_address_not_authorized":
        break;
      case "over_request_rate_limit":
        return {
          status: "error",
          message: "요청이 많아 메일을 보내지 못했어요. 잠시 후 다시 시도해 주세요.",
        };
      default:
        return {
          status: "error",
          message: "메일을 보내지 못했어요. 잠시 후 다시 시도해 주세요.",
        };
    }
  }

  return { status: "sent", email };
}

// accountId는 화면에 보여 준 계정이다.
export async function resetPassword(
  accountId: string,
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const { password } = readForm(formData);

  const passwordError = checkNewPassword(password);
  if (passwordError) return passwordError;

  const expired = "/reset-password?notice=link-expired";
  const user = await getRecoveringUser();
  if (!user) redirect(expired);
  // 화면을 열어 둔 사이 다른 탭에서 다른 계정의 링크를 열었다. 그 계정의 비밀번호를 바꾸면 안 된다.
  if (user.id !== accountId) {
    return {
      status: "error",
      message:
        "다른 계정의 링크를 열어서 비밀번호를 바꾸지 않았어요. 메일을 다시 받아 주세요.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  // 화면을 열어 둔 사이 로그인이 끊겼다.
  if (isAuthSessionMissingError(error)) redirect(expired);
  if (error) {
    switch (error.code) {
      case "same_password":
        return {
          status: "error",
          field: "password",
          message: "지금 비밀번호와 다른 비밀번호를 입력해 주세요",
        };
      case "weak_password":
        return {
          status: "error",
          field: "password",
          message: "더 길거나 복잡한 비밀번호를 입력해 주세요",
        };
      default:
        console.error("password update failed", error.code, error.status);
        return {
          status: "error",
          message: "비밀번호를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.",
        };
    }
  }

  // 링크로 들어온 로그인이 남아 있으면 한동안 또 바꿀 수 있다. 새 비밀번호로 다시 로그인해 바꿔 놓는다.
  const { error: loginError } = await supabase.auth.signInWithPassword({
    email: user.email ?? "",
    password,
  });
  if (loginError) await supabase.auth.signOut({ scope: "local" });

  redirect("/reset-password?notice=done");
}

export async function logout() {
  const supabase = await createClient();
  // 이 브라우저에서만 로그아웃한다. 다른 기기의 로그인은 그대로 둔다.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
