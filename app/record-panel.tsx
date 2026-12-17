"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { koreanDay, type RecordCounts } from "@/lib/records";
import type {
  AddRecordResult,
  CancelRecordResult,
  CountRecordsResult,
} from "./api/records/route";
import { isOffline } from "./is-offline";
import { RetryButton } from "./retry-button";

// 이 시간 안에 답이 없으면 요청을 끊고 안내한다.
const TIMEOUT_MS = 15000;
// 두 번 탭한 것이 기록 두 개로 쌓이지 않게, 누른 뒤 이 시간 동안은 다시 누른 것을 무시한다.
const DOUBLE_TAP_MS = 1000;
// "완료"와 "취소"가 막 나타났을 때 이어서 누른 것도 잠깐 무시한다. 바로 취소하려는 사람이 있어 짧게 둔다.
const APPEAR_MS = 500;
// 보고 있는 동안 자정이 지났는지 이 간격으로 확인한다.
const DAY_CHECK_MS = 60 * 1000;
// 남긴 지 이 시간이 지나면 취소할 수 없다. 실제로 막는 것은 DB 권한이다.
const CANCEL_MS = 10 * 60 * 1000;

const MESSAGES = {
  offline: "남기지 못했어요. 인터넷 연결을 확인한 후 다시 시도해 주세요.",
  failed: "남기지 못했어요. 잠시 후 다시 시도해 주세요.",
  unknown: "남겼는지 확인하지 못했어요. 횟수를 확인해 주세요.",
  "logged-out": "로그인이 풀려서 남기지 못했어요. 다시 로그인해 주세요.",
  "cancel-offline":
    "취소하지 못했어요. 인터넷 연결을 확인한 후 다시 시도해 주세요.",
  "cancel-failed": "취소하지 못했어요. 잠시 후 다시 시도해 주세요.",
  "cancel-unknown": "취소됐는지 확인하지 못했어요. 다시 취소해 주세요.",
  "cancel-logged-out":
    "로그인이 풀려서 취소하지 못했어요. 다시 로그인해 주세요.",
  "cancel-too-late": "남긴 지 10분이 지나 취소할 수 없어요",
  count: "횟수를 확인하지 못했어요. 다시 확인해 주세요.",
};
type Problem = keyof typeof MESSAGES;

// 횟수를 다시 셌으면 더는 맞지 않는 안내다. 횟수를 확인했고 로그인도 되어 있다.
const SOLVED_BY_COUNT: Problem[] = [
  "unknown",
  "logged-out",
  "cancel-logged-out",
  "count",
];

// yesterday가 null이면 날이 바뀐 뒤 아직 새로 세지 못한 것이다.
type ShownCounts = Omit<RecordCounts, "yesterday"> & {
  yesterday: number | null;
};

type Result =
  AddRecordResult | { status: "offline" } | { status: "logged-out" };

// 서버 액션은 요청을 한 줄로 세워, 하나가 멈추면 그동안 누른 것이 나중에 한꺼번에 저장된다.
// 그래서 중간에 끊을 수 있는 fetch를 쓴다.
async function addRecord(userId: string): Promise<Result> {
  // 보내기 전에 확인한다. 보낸 뒤에 끊기면 저장됐는지 알 수 없다.
  if (await isOffline()) return { status: "offline" };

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

async function cancelRecord(
  userId: string,
  id: number,
): Promise<
  CancelRecordResult | { status: "offline" } | { status: "logged-out" }
> {
  if (await isOffline()) return { status: "offline" };

  try {
    const response = await fetch(`/api/records?userId=${userId}&id=${id}`, {
      method: "DELETE",
      redirect: "manual",
      keepalive: true,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.type === "opaqueredirect") return { status: "logged-out" };
    return response.ok ? await response.json() : { status: "unknown" };
  } catch {
    return { status: "unknown" };
  }
}

async function countAgain(
  userId: string,
): Promise<CountRecordsResult | { status: "logged-out" }> {
  try {
    const response = await fetch(`/api/records?userId=${userId}`, {
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.type === "opaqueredirect") return { status: "logged-out" };
    return response.ok ? await response.json() : { status: "failed" };
  } catch {
    return { status: "failed" };
  }
}

// 새로 세지 못했는데 날이 바뀌었으면, 지난 "어제"를 남겨 두지 않는다.
const dropOldYesterday = (counts: ShownCounts): ShownCounts =>
  koreanDay(Date.now()) === counts.day
    ? counts
    : { ...counts, yesterday: null };

const SMALL_BUTTON =
  "cursor-pointer rounded border border-gray-500 px-3 py-2 outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40 aria-disabled:cursor-default aria-disabled:border-gray-400 aria-disabled:bg-transparent aria-disabled:text-gray-500 dark:aria-disabled:border-gray-600 dark:aria-disabled:text-gray-400";

export function RecordPanel({
  userId,
  serverCounts,
  loadId,
}: {
  userId: string;
  serverCounts: RecordCounts;
  // 서버에서 횟수를 불러올 때마다 바뀐다. 화면에서 센 횟수가 옛것인지 가린다.
  loadId: string;
}) {
  const router = useRouter();
  const [counted, setCounted] = useState<{
    loadId: string;
    counts: ShownCounts;
  }>({ loadId, counts: serverCounts });
  const [busy, setBusy] = useState<"saving" | "cancelling">();
  const [noted, setNoted] = useState<{ loadId: string; problem: Problem }>();
  // 방금 남긴 기록. "완료"나 "취소"를 누를 때까지 있다.
  const [justLeft, setJustLeft] = useState<{
    id: number;
    at: number;
    total: number; // 이 기록까지 센 횟수
  }>();
  const busyRef = useRef(false);
  const leaveRef = useRef<HTMLButtonElement>(null);
  const finishRef = useRef<HTMLButtonElement>(null);
  // 이 시각까지는 누른 것을 무시한다. 버튼이 바뀐 자리를 이어서 누르면 엉뚱한 버튼이 눌린다.
  const ignoreUntilRef = useRef(-Infinity);
  // 취소됐는지 몰라, 화면의 횟수가 맞는지 알 수 없다. 다시 세면 풀린다.
  const doubtfulRef = useRef(false);
  // 요청을 보낼 때마다 늘린다. 답이 순서와 다르게 와도 마지막에 보낸 것만 화면에 쓴다.
  const requestRef = useRef(0);

  // 서버에서 횟수를 새로 불러왔으면 그 값을 따른다.
  const counts = counted.loadId === loadId ? counted.counts : serverCounts;
  const { total, yesterday } = counts;
  // 다시 로그인하거나 횟수를 새로 불러왔으면 지난 안내는 지운다.
  const problem = noted?.loadId === loadId ? noted.problem : undefined;

  const recount = useCallback(async () => {
    // 저장하거나 취소하고 있으면 그 답에 새 횟수가 함께 온다.
    if (busyRef.current) return;
    const request = ++requestRef.current;
    const result = await countAgain(userId);
    if (request !== requestRef.current) return;

    if (result.status === "counted") {
      doubtfulRef.current = false;
      setCounted({ loadId, counts: result.counts });
      setNoted((now) =>
        now && SOLVED_BY_COUNT.includes(now.problem) ? undefined : now,
      );
    } else if (result.status === "failed") {
      setCounted({ loadId, counts: dropOldYesterday(counts) });
      if (doubtfulRef.current) {
        setNoted((now) =>
          now?.loadId === loadId ? now : { loadId, problem: "count" },
        );
      }
    } else {
      // 사람이 바뀌었으면 그 사람의 화면으로, 로그아웃했으면 로그인 화면으로 간다.
      router.refresh();
    }
  }, [userId, loadId, counts, router]);

  // 한참 뒤에 돌아왔으면 "완료"를 누르지 않아도 바로 다시 남길 수 있게 한다.
  const closeIfOld = useCallback(() => {
    if (busyRef.current || !justLeft) return;
    if (Date.now() - justLeft.at <= CANCEL_MS) return;
    // 키보드 위치가 사라질 버튼에 있으면 "참았다"로 옮긴다.
    if (finishRef.current?.parentElement?.contains(document.activeElement)) {
      leaveRef.current?.focus();
    }
    setJustLeft(undefined);
    setNoted(undefined);
  }, [justLeft]);

  // 로그아웃했다가 다시 로그인해서 이 화면이 다시 보일 때 확인한다.
  useEffect(() => {
    const timer = setTimeout(closeIfOld);
    return () => clearTimeout(timer);
  }, [closeIfOld]);

  // 화면을 켜 둔 채 하루가 지나면 "어제"가 가리키는 날이 바뀐다.
  // 앱으로 돌아올 때마다, 그리고 보고 있는 동안 자정이 지나면 다시 센다.
  useEffect(() => {
    const visible = () => document.visibilityState === "visible";
    const onReturn = () => {
      if (!visible()) return;
      closeIfOld();
      void recount();
    };
    const timer = setInterval(() => {
      if (visible() && koreanDay(Date.now()) !== counts.day) void recount();
    }, DAY_CHECK_MS);
    document.addEventListener("visibilitychange", onReturn);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onReturn);
    };
  }, [recount, counts.day, closeIfOld]);

  const ignoreFor = (ms: number) => {
    ignoreUntilRef.current = performance.now() + ms;
  };
  const ignored = () =>
    busyRef.current || performance.now() < ignoreUntilRef.current;

  async function leave() {
    requestRef.current++;
    const result = await addRecord(userId);

    if (result.status === "saved") {
      const next =
        result.counts ?? dropOldYesterday({ ...counts, total: total + 1 });
      setCounted({ loadId, counts: next });
      if (result.counts) doubtfulRef.current = false;
      setJustLeft({ id: result.id, at: Date.now(), total: next.total });
      ignoreFor(APPEAR_MS);
    } else if (result.status === "other-user") {
      // 지금 로그인한 사람의 화면으로 바꾼다.
      router.refresh();
    } else {
      setNoted({ loadId, problem: result.status });
      setCounted({ loadId, counts: dropOldYesterday(counts) });
    }
    busyRef.current = false;
    setBusy(undefined);
  }

  function submit() {
    if (ignored() || justLeft) return;
    busyRef.current = true;
    ignoreFor(DOUBLE_TAP_MS);
    setBusy("saving");
    setNoted(undefined);
    void leave();
  }

  // 누른 버튼이 사라지므로 키보드 위치를 "참았다"로 옮긴다.
  function close() {
    leaveRef.current?.focus();
    ignoreFor(DOUBLE_TAP_MS);
    setJustLeft(undefined);
    setNoted(undefined);
  }

  function finish() {
    if (ignored()) return;
    close();
    // 취소됐는지 모르는 채로 끝냈으면 횟수를 다시 확인한다.
    if (doubtfulRef.current) void recount();
  }

  async function cancel() {
    if (ignored() || !justLeft) return;
    busyRef.current = true;
    setBusy("cancelling");
    setNoted(undefined);
    requestRef.current++;
    const result = await cancelRecord(userId, justLeft.id);

    if (result.status === "cancelled") {
      setCounted({
        loadId,
        counts:
          result.counts ??
          dropOldYesterday({ ...counts, total: justLeft.total - 1 }),
      });
      close();
      doubtfulRef.current = !result.counts;
      if (!result.counts) setNoted({ loadId, problem: "count" });
    } else if (result.status === "other-user") {
      router.refresh();
    } else {
      // 10분이 지났으면 "취소"가 사라지므로 키보드 위치를 "완료"로 옮긴다.
      if (result.status === "too-late") {
        finishRef.current?.focus();
        ignoreFor(APPEAR_MS);
      }
      if (result.status === "unknown") doubtfulRef.current = true;
      setNoted({ loadId, problem: `cancel-${result.status}` });
      setCounted({ loadId, counts: dropOldYesterday(counts) });
    }
    busyRef.current = false;
    setBusy(undefined);
  }

  return (
    <div
      className="flex flex-col gap-4"
      onKeyDown={(event) => {
        // Enter를 누르고 있으면 계속 눌린 것으로 들어온다. 처음 한 번만 받는다.
        if (event.repeat && event.key === "Enter") event.preventDefault();
      }}
    >
      <div role="status">
        {total === 0 ? (
          <p>아직 기록이 없어요. 참아 낸 순간을 첫 기록으로 남겨 보세요.</p>
        ) : (
          <p className="text-2xl font-bold">지금까지 {total}번 참았어요</p>
        )}
      </div>
      {/* form에 넣으면 화면이 다 준비되기 전에 누른 것도 놓치지 않는다. */}
      <form action={submit}>
        <button
          ref={leaveRef}
          type="submit"
          aria-disabled={busy === "saving" || justLeft !== undefined}
          className="w-full cursor-pointer rounded bg-blue-600 px-3 py-3 font-bold text-white outline-blue-600 hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-blue-900 aria-disabled:cursor-default aria-disabled:bg-gray-500"
        >
          {busy === "saving"
            ? "남기고 있어요"
            : justLeft
              ? "남겼어요"
              : "참았다"}
        </button>
      </form>
      {justLeft && (
        <div className="flex flex-wrap gap-2">
          <button
            ref={finishRef}
            type="button"
            aria-disabled={busy !== undefined}
            onClick={finish}
            className={`flex-1 ${SMALL_BUTTON}`}
          >
            완료
          </button>
          {problem !== "cancel-too-late" && (
            <button
              type="button"
              aria-disabled={busy !== undefined}
              onClick={cancel}
              className={`flex-1 ${SMALL_BUTTON}`}
            >
              {busy === "cancelling" ? "취소하고 있어요" : "취소"}
            </button>
          )}
        </div>
      )}
      <p role="alert" className="text-red-600 empty:hidden dark:text-red-400">
        {problem && MESSAGES[problem]}
      </p>
      {(problem === "unknown" || problem === "count") && (
        <div className="flex flex-col items-start gap-3">
          <RetryButton label="횟수 확인하기" onRetry={recount} />
        </div>
      )}
      {(problem === "logged-out" || problem === "cancel-logged-out") && (
        <Link
          href="/login"
          className="self-start rounded border border-gray-500 px-3 py-2 outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40"
        >
          로그인하기
        </Link>
      )}
      {/* 앱으로 돌아올 때 생기거나 사라진다. 버튼이 밀려 잘못 누르지 않게 버튼 아래에 둔다. */}
      {yesterday === null && <p>어제 횟수를 불러오지 못했어요.</p>}
      {yesterday !== null && yesterday > 0 && (
        <p>어제 {yesterday}번 참았어요</p>
      )}
      {/* 칸은 횟수를 눈으로 보여 주는 그림이라, 화면 낭독기는 위 문장만 읽는다. */}
      {total > 0 && (
        <div aria-hidden="true" className="flex flex-wrap gap-1">
          {Array.from({ length: total }, (_, i) => (
            <span key={i} data-cell className="size-5 rounded-sm bg-blue-600" />
          ))}
        </div>
      )}
    </div>
  );
}
