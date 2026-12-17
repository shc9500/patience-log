"use client";

import { useEffect, useState, useTransition } from "react";
import { isOffline } from "../is-offline";
import { resendConfirmation } from "./actions";

// Supabase는 같은 주소로 1분에 한 번만 보낸다. 그동안은 누르지 못하게 남은 시간을 보여 준다.
const WAIT_SECONDS = 60;

// 인증 메일 다시 보내기. 가입 뒤 안내 화면과, 인증 전이라 로그인하지 못했을 때 보여 준다.
export function ResendButton({
  email,
  justSent = false,
}: {
  email: string;
  // 방금 메일을 보냈으면 1분을 기다린 뒤 누를 수 있다.
  justSent?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ sent: boolean; message: string }>();
  const [wait, setWait] = useState(justSent ? WAIT_SECONDS : 0);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const blocked = pending || wait > 0;

  function resend() {
    if (blocked) return;
    startTransition(async () => {
      if (await isOffline()) {
        setResult({
          sent: false,
          message:
            "보내지 못했어요. 인터넷 연결을 확인한 후 다시 시도해 주세요.",
        });
        return;
      }
      const state = await resendConfirmation(email);
      if (state.status === "sent") {
        setResult({
          sent: true,
          message:
            "인증 메일을 다시 보냈어요. 메일이 안 보이면 스팸함도 확인해 주세요.",
        });
        setWait(WAIT_SECONDS);
      } else {
        setResult({ sent: false, message: state.message });
      }
    });
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        aria-disabled={blocked}
        onClick={resend}
        className="cursor-pointer rounded border border-gray-500 px-3 py-2 outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40 aria-disabled:cursor-default aria-disabled:border-gray-400 aria-disabled:bg-transparent aria-disabled:text-gray-500 dark:aria-disabled:border-gray-600 dark:aria-disabled:text-gray-400"
      >
        {pending
          ? "보내고 있어요"
          : wait > 0
            ? `${wait}초 뒤에 다시 보낼 수 있어요`
            : "인증 메일 다시 보내기"}
      </button>
      <p
        role={result?.sent ? "status" : "alert"}
        className={`text-sm empty:hidden ${result?.sent ? "text-green-700 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}
      >
        {result?.message}
      </p>
    </div>
  );
}
