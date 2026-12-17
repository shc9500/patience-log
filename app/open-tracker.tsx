"use client";

import { useEffect, useRef } from "react";

// 한 번 연 것이 두 개로 남지 않게, 바로 이어서 온 신호는 무시한다.
const SAME_OPEN_MS = 1000;

// 앱을 연 시각을 남긴다. 화면에는 아무것도 보여 주지 않는다.
export function OpenTracker({ userId }: { userId: string }) {
  const lastRef = useRef({ userId: "", at: -Infinity });

  useEffect(() => {
    const record = () => {
      // 뒤에서 열린 탭은 사람이 볼 때 센다.
      if (document.visibilityState !== "visible") return;
      const now = performance.now();
      const last = lastRef.current;
      if (last.userId === userId && now - last.at < SAME_OPEN_MS) return;
      lastRef.current = { userId, at: now };

      // 실패해도 다시 보내지 않는다. 늦게 보내면 연 시각이 틀리게 남는다.
      fetch("/api/opens", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userId }),
        redirect: "manual",
        keepalive: true, // 열자마자 닫아도 요청은 끝까지 보낸다
      }).catch(() => {});
    };

    record();
    document.addEventListener("visibilitychange", record);
    return () => document.removeEventListener("visibilitychange", record);
  }, [userId]);

  return null;
}
