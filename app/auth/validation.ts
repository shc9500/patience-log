// 입력 칸의 규칙. 화면에서 입력하는 동안 보여 줄 때와 서버에서 다시 확인할 때 함께 쓴다.

// Supabase가 받는 글자만 허용한다. 화면에서 맞다고 한 이메일이 서버에서 거절되지 않게 한다.
const EMAIL_PATTERN =
  /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/i;
const MAX_EMAIL_LENGTH = 254;
const MIN_PASSWORD_LENGTH = 8;
// Supabase가 받는 가장 긴 비밀번호는 72바이트다. 영문과 숫자는 72자, 한글은 24자다.
const MAX_PASSWORD_BYTES = 72;

export const PASSWORD_RULE = `${MIN_PASSWORD_LENGTH}자 이상 ${MAX_PASSWORD_BYTES}자 이하`;

// 대문자로 쓰거나 앞뒤에 빈칸이 있어도 같은 이메일이다.
export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

// 한/영 전환을 잊고 쓴 글자. 이어서 써도 맞는 이메일이 될 수 없다.
export function hasNonEnglish(value: string) {
  return /[^\x00-\x7F]/.test(value);
}

export function checkEmail(value: string) {
  const email = value.trim();
  if (hasNonEnglish(email)) return "이메일 주소를 영문으로 입력해 주세요";
  return EMAIL_PATTERN.test(email) && email.length <= MAX_EMAIL_LENGTH
    ? null
    : "이메일 주소를 다시 확인해 주세요";
}

export function missingPasswordLength(password: string) {
  return Math.max(0, MIN_PASSWORD_LENGTH - password.length);
}

export function checkNewPassword(password: string) {
  if (missingPasswordLength(password) > 0) {
    return `비밀번호를 ${MIN_PASSWORD_LENGTH}자 이상 입력해 주세요`;
  }
  if (password.length > MAX_PASSWORD_BYTES) {
    return `비밀번호를 ${MAX_PASSWORD_BYTES}자 이하로 입력해 주세요`;
  }
  // 글자 수는 맞지만 한글이나 이모지가 많으면 너무 길다.
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) {
    return "영문과 숫자를 쓰거나 더 짧게 입력해 주세요";
  }
  return null;
}
