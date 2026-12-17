"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState, useTransition } from "react";
import { isOffline } from "./is-offline";

export function RetryButton({
  label = "다시 시도",
  onRetry,
}: {
  label?: string;
  // 없으면 화면 전체를 새로 불러온다.
  onRetry?: () => Promise<void>;
}) {
  const router = useRouter();
  const [loading, startTransition] = useTransition();
  const [checking, setChecking] = useState(false);
  const pending = loading || checking;
  const [offline, setOffline] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);

  // 불러오기에 성공하면 이 버튼이 사라진다. 버튼에 있던 키보드 위치를 기록 영역으로 옮긴다.
  useLayoutEffect(() => {
    const button = ref.current;
    return () => {
      if (button && document.activeElement === button) {
        button.closest<HTMLElement>("[data-records]")?.focus();
      }
    };
  }, []);

  async function retry() {
    if (pending) return;
    // 인터넷이 끊긴 채 새로 불러오면 앱 대신 브라우저 오류 화면이 나온다.
    setChecking(true);
    const disconnected = await isOffline();
    setChecking(false);
    setOffline(disconnected);
    if (disconnected) return;
    startTransition(() => (onRetry ? onRetry() : router.refresh()));
  }

  return (
    <>
      {offline && (
        <p>인터넷에 연결되지 않았어요. 연결을 확인한 후 다시 시도해 주세요.</p>
      )}
      <button
        ref={ref}
        type="button"
        aria-disabled={pending}
        onClick={retry}
        className="cursor-pointer rounded border border-gray-500 px-3 py-2 outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40 aria-disabled:cursor-default aria-disabled:border-gray-400 aria-disabled:bg-transparent aria-disabled:text-gray-500 dark:aria-disabled:border-gray-600 dark:aria-disabled:text-gray-400"
      >
        {pending ? "불러오고 있어요" : label}
      </button>
    </>
  );
}
