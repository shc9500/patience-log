"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { AddRecordResult } from "./api/records/route";
import { RetryButton } from "./retry-button";

// 이 시간 안에 답이 없으면 요청을 끊고 안내한다.
const TIMEOUT_MS = 15000;
// 두 번 탭한 것이 기록 두 개로 쌓이지 않게, 누른 뒤 이 시간 동안은 다시 누른 것을 무시한다.
const DOUBLE_TAP_MS = 1000;

const MESSAGES = {
  offline: "남기지 못했어요. 인터넷 연결을 확인한 후 다시 시도해 주세요.",
  failed: "남기지 못했어요. 잠시 후 다시 시도해 주세요.",
  unknown: "남겼는지 확인하지 못했어요. 횟수를 확인해 주세요.",
  "logged-out": "로그인이 풀려서 남기지 못했어요. 다시 로그인해 주세요.",
};

type Result =
  AddRecordResult | { status: "offline" } | { status: "logged-out" };

// 서버 액션은 요청을 한 줄로 세워, 하나가 멈추면 그동안 누른 것이 나중에 한꺼번에 저장된다.
// 그래서 중간에 끊을 수 있는 fetch를 쓴다.
async function addRecord(userId: string): Promise<Result> {
  if (!navigator.onLine) return { status: "offline" };

  try {
    const response = await fetch("/api/records", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ userId }),
      redirect: "manual",
      keepalive: true, // 누르자마자 앱을 닫아도 요청은 끝까지 보낸다
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // 로그인하지 않은 요청은 로그인 화면으로 보내진다.
    if (response.type === "opaqueredirect") return { status: "logged-out" };
    if (!response.ok) return { status: "unknown" };
    return await response.json();
  } catch {
    return { status: "unknown" };
  }
}

export function RecordPanel({
  userId,
  serverCount,
  loadId,
}: {
  userId: string;
  serverCount: number;
  // 서버에서 횟수를 불러올 때마다 바뀐다. 화면에서 센 횟수가 옛것인지 가린다.
  loadId: string;
}) {
  const router = useRouter();
  const [counted, setCounted] = useState({ loadId, count: serverCount });
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<keyof typeof MESSAGES>();
  const savingRef = useRef(false);
  const pressedAtRef = useRef(-Infinity);

  // 서버에서 횟수를 새로 불러왔으면 그 값을 따른다.
  const count = counted.loadId === loadId ? counted.count : serverCount;

  async function leave() {
    const result = await addRecord(userId);

    if (result.status === "saved") {
      setCounted({ loadId, count: result.count ?? count + 1 });
    } else if (result.status === "other-user") {
      // 지금 로그인한 사람의 화면으로 바꾼다.
      router.refresh();
    } else {
      setProblem(result.status);
    }
    savingRef.current = false;
    setSaving(false);
  }

  function submit() {
    const now = performance.now();
    if (savingRef.current || now - pressedAtRef.current < DOUBLE_TAP_MS) return;
    savingRef.current = true;
    pressedAtRef.current = now;
    setSaving(true);
    setProblem(undefined);
    void leave();
  }

  return (
    <div className="flex flex-col gap-4">
      <div role="status">
        {count === 0 ? (
          <p>아직 기록이 없어요. 참아 낸 순간을 첫 기록으로 남겨 보세요.</p>
        ) : (
          <p className="text-2xl font-bold">지금까지 {count}번 참았어요</p>
        )}
      </div>
      {/* form에 넣으면 화면이 다 준비되기 전에 누른 것도 놓치지 않는다. */}
      <form action={submit}>
        <button
          type="submit"
          aria-disabled={saving}
          className="w-full cursor-pointer rounded bg-blue-600 px-3 py-3 font-bold text-white outline-blue-600 hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-blue-900 aria-disabled:cursor-default aria-disabled:bg-gray-500"
        >
          {saving ? "남기고 있어요" : "참았다"}
        </button>
      </form>
      <p role="alert" className="text-red-600 empty:hidden dark:text-red-400">
        {problem && MESSAGES[problem]}
      </p>
      {problem === "unknown" && (
        <div className="flex flex-col items-start gap-3">
          <RetryButton
            label="횟수 확인하기"
            onDone={() => setProblem(undefined)}
          />
        </div>
      )}
      {problem === "logged-out" && (
        <Link
          href="/login"
          className="self-start rounded border border-gray-500 px-3 py-2 outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40"
        >
          로그인하기
        </Link>
      )}
      {/* 칸은 횟수를 눈으로 보여 주는 그림이라, 화면 낭독기는 위 문장만 읽는다. */}
      {count > 0 && (
        <div aria-hidden="true" className="flex flex-wrap gap-1">
          {Array.from({ length: count }, (_, i) => (
            <span key={i} data-cell className="size-5 rounded-sm bg-blue-600" />
          ))}
        </div>
      )}
    </div>
  );
}
