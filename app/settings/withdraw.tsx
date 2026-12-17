"use client";

import { useEffect, useRef, useState } from "react";
import { isOffline } from "../is-offline";
import { BUTTON, DANGER_BUTTON, Modal } from "../modal";

// 탈퇴 버튼과 확인 팝업. 확인하면 페이지 전체를 새로 여는 일반 양식으로 보낸다.
export function Withdraw() {
  const [asking, setAsking] = useState(false);
  const [sending, setSending] = useState(false);
  const [offline, setOffline] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // 뒤로 가기로 이 화면에 돌아오면 브라우저가 "지우고 있어요" 상태를 그대로 보여 줄 수 있다.
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setSending(false);
      setAsking(false);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  async function confirm() {
    if (sending) return;
    setSending(true);
    // 인터넷이 끊긴 채 보내면 앱 대신 브라우저 오류 화면이 나온다.
    if (await isOffline()) {
      setSending(false);
      setOffline(true);
      return;
    }
    setOffline(false);
    formRef.current?.submit();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="self-start cursor-pointer rounded border border-red-600 px-3 py-2 text-red-600 outline-blue-600 hover:bg-red-600/10 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-red-600/20 dark:border-red-400 dark:text-red-400"
      >
        탈퇴하기
      </button>
      <form ref={formRef} action="/auth/withdraw" method="post" hidden />

      {asking && (
        <Modal
          title="정말 탈퇴할까요?"
          busy={sending}
          onClose={() => {
            setAsking(false);
            setOffline(false);
          }}
        >
          <p>
            계정과 지금까지 남긴 기록, 메모, 앱을 연 시각이{" "}
            <strong>모두 지워지고 되돌릴 수 없어요.</strong> 같은 이메일로 다시
            가입해도 지운 기록은 돌아오지 않아요.
          </p>
          <p
            role="alert"
            className="text-red-600 empty:hidden dark:text-red-400"
          >
            {offline &&
              "탈퇴하지 못했어요. 인터넷 연결을 확인한 후 다시 시도해 주세요."}
          </p>
          {/* 실수로 바로 지우지 않게 "그만두기"를 먼저 둔다. 팝업이 열리면 여기에 키보드 위치가 간다. */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-disabled={sending}
              onClick={() => {
                if (sending) return;
                setAsking(false);
                setOffline(false);
              }}
              className={BUTTON}
            >
              그만두기
            </button>
            <button
              type="button"
              aria-disabled={sending}
              onClick={confirm}
              className={DANGER_BUTTON}
            >
              {sending ? "지우고 있어요" : "탈퇴"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
