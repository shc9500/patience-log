"use server";

import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cookieOptions } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { getRecoveringUser } from "./recovery";
import { REMEMBERED_EMAIL } from "./remembered-email";
import { checkEmail, checkNewPassword } from "./validation";

export type AuthState = {
  status: "idle" | "error" | "sent";
  message?: string;
  // 어느 칸을 고치면 되는지. 입력과 상관없는 오류면 비워 둔다.
  field?: "email" | "password" | "both";
  // 메일을 보낸 주소. 인증 전이라 로그인하지 못했을 때는 그 주소다.
  email?: string;
  // 인증 메일을 아직 누르지 않아 로그인하지 못했다. 다시 보내기를 보여 준다.
  unconfirmed?: boolean;
  // 이미 가입을 시작한 이메일이라 인증 메일만 다시 보냈다.
  resumed?: boolean;
};

export type ResendState =
  | { status: "sent" }
  | { status: "error"; message: string };

// 다시 가입한 것인지 가린다. 새로 만든 계정이면 방금 만들어졌다.
const RESUMED_AFTER_MS = 30 * 1000;

// 인증 메일이 돌아올 주소. 요청한 화면과 같은 사이트로 돌아오게 한다.
async function confirmRedirect() {
  const origin = (await headers()).get("origin");
  return origin ? `${origin}/auth/confirm` : undefined;
}

function readForm(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  };
}

function fieldError(
  field: AuthState["field"],
  message: string | null,
): AuthState | null {
  return message ? { status: "error", field, message } : null;
}

export async function signup(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const { email, password } = readForm(formData);

  const invalid =
    fieldError("email", checkEmail(email)) ??
    fieldError("password", checkNewPassword(password)) ??
    // 화면에서 먼저 확인하지만, 동의 없이 가입되지 않게 한 번 더 막는다.
    fieldError(
      undefined,
      formData.get("agreeTerms") === "on"
        ? null
        : "서비스 이용 약관에 동의해 주세요",
    );
  if (invalid) return invalid;

  const emailRedirectTo = await confirmRedirect();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      ...(emailRedirectTo && { emailRedirectTo }),
      // 약관에서 운영자 열람을 알린다(terms.tsx). 계정이 생길 때 DB가 이 값을 읽어 동의한 시각을 남긴다(create_profile_on_signup).
      data: { allow_operator_view: true },
    },
  });

  // 이미 가입한 이메일이면 Supabase는 오류 대신 로그인 방법이 빈 계정을 돌려주고 메일을 보내지 않는다.
  // 관리 화면에서 초대한 계정도 로그인 방법이 비어 있지만, 이때는 메일을 보낸다.
  if (
    error?.code === "user_already_exists" ||
    (data.user?.identities?.length === 0 && !data.user.invited_at)
  ) {
    return {
      status: "error",
      field: "email",
      message: "이미 가입한 이메일이에요. 로그인해 주세요.",
    };
  }

  if (error) {
    switch (error.code) {
      case "email_address_invalid":
      case "validation_failed":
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

  // 인증을 마치지 않은 이메일로 다시 가입하면 Supabase는 처음 계정을 그대로 두고 인증 메일만 다시 보낸다.
  // 처음 정한 비밀번호와 동의가 그대로라는 것을 알려 준다. 24시간이 지나면 처음 계정은 지워진다.
  const createdAt = Date.parse(data.user?.created_at ?? "");
  const resumed = Date.now() - createdAt > RESUMED_AFTER_MS;
  return { status: "sent", email, resumed };
}

// 인증 메일을 다시 보낸다. 가입한 적 없거나 이미 인증한 이메일이어도 같은 결과를 보여 준다.
export async function resendConfirmation(email: string): Promise<ResendState> {
  const address = email.trim();
  if (checkEmail(address)) {
    return { status: "error", message: "이메일 주소를 다시 확인해 주세요" };
  }

  const emailRedirectTo = await confirmRedirect();
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: address,
    options: emailRedirectTo ? { emailRedirectTo } : undefined,
  });

  if (error) {
    switch (error.code) {
      case "over_email_send_rate_limit":
      case "over_request_rate_limit":
        return {
          status: "error",
          message: "조금 전에 보냈어요. 1분쯤 뒤에 다시 시도해 주세요.",
        };
      case "email_address_invalid":
      case "validation_failed":
        return { status: "error", message: "이메일 주소를 다시 확인해 주세요" };
      default:
        console.error("resend failed", error.code, error.status);
        return {
          status: "error",
          message: "메일을 보내지 못했어요. 잠시 후 다시 시도해 주세요.",
        };
    }
  }

  return { status: "sent" };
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
          message:
            "아직 이메일 인증을 마치지 않았어요. 받은 메일에서 링크를 눌러 주세요.",
          email,
          unconfirmed: true,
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

  // 로그인에 성공했을 때만 기억하거나 지운다.
  const cookieStore = await cookies();
  if (formData.get("rememberEmail") === "on") {
    cookieStore.set(REMEMBERED_EMAIL, email, {
      ...cookieOptions,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
    });
  } else {
    cookieStore.delete(REMEMBERED_EMAIL);
  }

  redirect("/");
}

export async function requestPasswordReset(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const { email } = readForm(formData);

  const invalid = fieldError("email", checkEmail(email));
  if (invalid) return invalid;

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
      case "validation_failed":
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

  const invalid = fieldError("password", checkNewPassword(password));
  if (invalid) return invalid;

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
