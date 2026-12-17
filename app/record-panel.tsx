"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { koreanDay, MEMO_MAX, type RecordSummary } from "@/lib/records";
import {
  addRecord,
  cancelRecord,
  countRecords,
  saveMemo,
} from "./records-client";
import { RetryButton } from "./retry-button";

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
  "memo-offline":
    "메모를 저장하지 못했어요. 인터넷 연결을 확인한 후 다시 시도해 주세요.",
  "memo-failed": "메모를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.",
  "memo-unknown":
    "메모가 저장됐는지 확인하지 못했어요. 완료를 다시 눌러 주세요.",
  "memo-logged-out":
    "로그인이 풀려서 메모를 저장하지 못했어요. 다시 로그인해 주세요.",
  "memo-gone": "이미 취소된 기록이라 메모를 저장하지 못했어요",
  "memo-list":
    "메모는 저장했는데 최근 메모를 불러오지 못했어요. 다시 불러와 주세요.",
  count: "횟수를 확인하지 못했어요. 다시 확인해 주세요.",
};
type Problem = keyof typeof MESSAGES;

const LOGGED_OUT: Problem[] = [
  "logged-out",
  "cancel-logged-out",
  "memo-logged-out",
];

// 횟수를 다시 셌으면 더는 맞지 않는 안내다. 횟수를 확인했고 로그인도 되어 있다.
const SOLVED_BY_COUNT: Problem[] = [
  "unknown",
  "count",
  "memo-list",
  ...LOGGED_OUT,
];

// yesterday가 null이면 날이 바뀐 뒤 아직 새로 세지 못한 것이다.
type Shown = Omit<RecordSummary, "yesterday"> & {
  yesterday: number | null;
};

// 새로 세지 못했는데 날이 바뀌었으면, 지난 "어제"를 남겨 두지 않는다.
const dropOldYesterday = (shown: Shown): Shown =>
  koreanDay(Date.now()) === shown.day ? shown : { ...shown, yesterday: null };

// 지금 로그인한 사람의 화면(없으면 로그인 화면)을 연다.
// 이전 사람의 메모가 브라우저에 남지 않게 페이지 전체를 새로 연다.
const reopen = () => window.location.replace("/");

const SMALL_BUTTON =
  "cursor-pointer rounded border border-gray-500 px-3 py-2 outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40 aria-disabled:cursor-default aria-disabled:border-gray-400 aria-disabled:bg-transparent aria-disabled:text-gray-500 dark:aria-disabled:border-gray-600 dark:aria-disabled:text-gray-400";

export function RecordPanel({
  userId,
  serverSummary,
  loadId,
}: {
  userId: string;
  serverSummary: RecordSummary;
  // 서버에서 횟수를 불러올 때마다 바뀐다. 화면에서 센 횟수가 옛것인지 가린다.
  loadId: string;
}) {
  const router = useRouter();
  const [loaded, setLoaded] = useState<{ loadId: string; summary: Shown }>({
    loadId,
    summary: serverSummary,
  });
  const [busy, setBusy] = useState<"saving" | "cancelling" | "memo">();
  const [noted, setNoted] = useState<{ loadId: string; problem: Problem }>();
  // 방금 남긴 기록. "완료"나 "취소"를 누를 때까지 있다.
  const [justLeft, setJustLeft] = useState<{
    id: number;
    at: number;
    total: number; // 이 기록까지 센 횟수
  }>();
  const [memo, setMemo] = useState("");
  const busyRef = useRef(false);
  const leaveRef = useRef<HTMLButtonElement>(null);
  const finishRef = useRef<HTMLButtonElement>(null);
  const memoRef = useRef<HTMLInputElement>(null);
  // 이 시각까지는 누른 것을 무시한다. 버튼이 바뀐 자리를 이어서 누르면 엉뚱한 버튼이 눌린다.
  const ignoreUntilRef = useRef(-Infinity);
  // 취소됐는지 몰라, 화면의 횟수가 맞는지 알 수 없다. 다시 세면 풀린다.
  const doubtfulRef = useRef(false);
  // 메모가 저장됐는지 모른다. 글을 지우고 끝내면 저장됐을지 모를 메모도 비운다.
  const memoDoubtfulRef = useRef(false);
  // 요청을 보낼 때마다 늘린다. 답이 순서와 다르게 와도 마지막에 보낸 것만 화면에 쓴다.
  const requestRef = useRef(0);

  // 서버에서 횟수를 새로 불러왔으면 그 값을 따른다.
  const summary = loaded.loadId === loadId ? loaded.summary : serverSummary;
  const { total, yesterday, memos } = summary;
  // 다시 로그인하거나 횟수를 새로 불러왔으면 지난 안내는 지운다.
  const problem = noted?.loadId === loadId ? noted.problem : undefined;

  const recount = useCallback(async () => {
    // 저장하거나 취소하고 있으면 그 답에 새 횟수가 함께 온다.
    if (busyRef.current) return;
    const request = ++requestRef.current;
    const result = await countRecords(userId);
    if (request !== requestRef.current) return;

    if (result.status === "counted") {
      doubtfulRef.current = false;
      setLoaded({ loadId, summary: result.summary });
      setNoted((now) =>
        now && SOLVED_BY_COUNT.includes(now.problem) ? undefined : now,
      );
    } else if (result.status === "failed" || result.status === "unknown") {
      setLoaded({ loadId, summary: dropOldYesterday(summary) });
      if (doubtfulRef.current) {
        setNoted((now) =>
          now?.loadId === loadId ? now : { loadId, problem: "count" },
        );
      }
    } else if (result.status === "logged-out" && justLeft) {
      // 다시 로그인하면 적던 메모를 이어서 쓸 수 있게 화면을 남겨 둔다.
      router.refresh();
    } else {
      reopen();
    }
  }, [userId, loadId, summary, justLeft, router]);

  // 한참 뒤에 돌아왔으면 "완료"를 누르지 않아도 바로 다시 남길 수 있게 한다.
  const closeIfOld = useCallback(() => {
    if (busyRef.current || !justLeft) return;
    if (Date.now() - justLeft.at <= CANCEL_MS) return;
    // 적던 메모는 사라지지 않게 그대로 둔다.
    if (memoRef.current?.value.trim()) return;
    // 키보드 위치가 사라질 자리에 있으면 "참았다"로 옮긴다.
    if (memoRef.current?.form?.contains(document.activeElement)) {
      leaveRef.current?.focus();
    }
    setJustLeft(undefined);
    setMemo("");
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
      if (visible() && koreanDay(Date.now()) !== summary.day) void recount();
    }, DAY_CHECK_MS);
    document.addEventListener("visibilitychange", onReturn);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onReturn);
    };
  }, [recount, summary.day, closeIfOld]);

  // "로그아웃"처럼 이 화면 밖의 버튼이 버튼 사라진 자리로 올라오기도 한다.
  // 그래서 무시하는 동안에는 페이지 어디를 눌러도 받지 않는다.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (performance.now() < ignoreUntilRef.current) event.preventDefault();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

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
        result.summary ?? dropOldYesterday({ ...summary, total: total + 1 });
      setLoaded({ loadId, summary: next });
      if (result.summary) doubtfulRef.current = false;
      memoDoubtfulRef.current = false;
      setJustLeft({ id: result.id, at: Date.now(), total: next.total });
      ignoreFor(APPEAR_MS);
    } else if (result.status === "other-user") {
      reopen();
    } else {
      setNoted({ loadId, problem: result.status });
      setLoaded({ loadId, summary: dropOldYesterday(summary) });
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
    setMemo("");
    setNoted(undefined);
  }

  // 메모를 적었으면 저장하고 끝낸다. 저장하지 못하면 적은 글을 그대로 둔다.
  async function finish() {
    if (ignored() || !justLeft) return;
    const text = memo.trim();
    if (!text && !memoDoubtfulRef.current) {
      close();
      // 취소됐는지 모르는 채로 끝냈으면 횟수를 다시 확인한다.
      if (doubtfulRef.current) void recount();
      return;
    }

    busyRef.current = true;
    setBusy("memo");
    setNoted(undefined);
    requestRef.current++;
    const result = await saveMemo(userId, justLeft.id, text || null);

    if (result.status === "memo-saved" || result.status === "gone") {
      const gone = result.status === "gone";
      close();
      if (result.summary) {
        doubtfulRef.current = false;
        setLoaded({ loadId, summary: result.summary });
      } else {
        // 방금 적은 메모가 빠진 목록을 맞는 것처럼 보여 주지 않는다.
        setLoaded({
          loadId,
          summary: dropOldYesterday({ ...summary, memos: null }),
        });
        if (gone) doubtfulRef.current = true;
      }
      if (gone) setNoted({ loadId, problem: "memo-gone" });
      else if (!result.summary?.memos) {
        setNoted({ loadId, problem: "memo-list" });
      }
    } else if (result.status === "other-user") {
      reopen();
    } else {
      if (result.status === "unknown") memoDoubtfulRef.current = true;
      // 글자가 크면 "저장하고 있어요"가 있던 자리에 "취소"가 온다.
      ignoreFor(APPEAR_MS);
      setNoted({ loadId, problem: `memo-${result.status}` });
      setLoaded({ loadId, summary: dropOldYesterday(summary) });
    }
    busyRef.current = false;
    setBusy(undefined);
  }

  async function cancel() {
    if (ignored() || !justLeft) return;
    busyRef.current = true;
    setBusy("cancelling");
    setNoted(undefined);
    requestRef.current++;
    const result = await cancelRecord(userId, justLeft.id);

    if (result.status === "cancelled") {
      setLoaded({
        loadId,
        summary:
          result.summary ??
          dropOldYesterday({ ...summary, total: justLeft.total - 1 }),
      });
      close();
      doubtfulRef.current = !result.summary;
      if (!result.summary) setNoted({ loadId, problem: "count" });
    } else if (result.status === "other-user") {
      reopen();
    } else {
      // 10분이 지났으면 "취소"가 사라지므로 키보드 위치를 "완료"로 옮긴다.
      if (result.status === "too-late") finishRef.current?.focus();
      ignoreFor(APPEAR_MS);
      if (result.status === "unknown") doubtfulRef.current = true;
      setNoted({ loadId, problem: `cancel-${result.status}` });
      setLoaded({ loadId, summary: dropOldYesterday(summary) });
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
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void finish();
          }}
          className="flex flex-col gap-3"
        >
          <label className="flex flex-col gap-1">
            <span className="flex justify-between">
              메모 (선택)
              <span aria-hidden="true">
                {/* 한글은 조합하는 동안 한 글자 더 들어왔다가 잘린다. */}
                {Math.min(memo.length, MEMO_MAX)}/{MEMO_MAX}
              </span>
            </span>
            <input
              ref={memoRef}
              value={memo}
              onChange={(event) => setMemo(event.target.value)}
              readOnly={busy !== undefined}
              maxLength={MEMO_MAX}
              autoComplete="off"
              placeholder="ex. 영상 대신 일찍 잤어요"
              className="rounded border border-gray-500 px-3 py-2 outline-blue-600 placeholder:text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-2 dark:placeholder:text-gray-400"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              ref={finishRef}
              type="submit"
              aria-disabled={busy !== undefined}
              className={`flex-1 ${SMALL_BUTTON}`}
            >
              {busy === "memo" ? "저장하고 있어요" : "완료"}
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
        </form>
      )}
      <p role="alert" className="text-red-600 empty:hidden dark:text-red-400">
        {problem && MESSAGES[problem]}
      </p>
      {(problem === "unknown" || problem === "count") && (
        <div className="flex flex-col items-start gap-3">
          <RetryButton label="횟수 확인하기" onRetry={recount} />
        </div>
      )}
      {problem === "memo-list" && (
        <div className="flex flex-col items-start gap-3">
          <RetryButton label="다시 불러오기" onRetry={recount} />
        </div>
      )}
      {problem && LOGGED_OUT.includes(problem) && (
        <Link
          href="/login"
          onClick={(event) => {
            if (justLeft) return; // 적던 메모를 이어서 쓸 수 있게 남겨 둔다
            event.preventDefault();
            reopen();
          }}
          className="self-start rounded border border-gray-500 px-3 py-2 outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40"
        >
          로그인하기
        </Link>
      )}
      {/* 앱으로 돌아올 때 생기거나 사라진다. 버튼이 밀려 잘못 누르지 않게 버튼 아래에 둔다. */}
      {yesterday === null && <p>어제 횟수를 불러오지 못했어요</p>}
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
      {memos === null && problem !== "memo-list" && (
        <p>메모를 불러오지 못했어요</p>
      )}
      {memos !== null && memos.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-bold">최근 메모</h2>
          <ul className="flex flex-col gap-2">
            {memos.map(({ id, memo, date }) => (
              <li key={id}>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {date}
                </p>
                <p className="[overflow-wrap:anywhere]">{memo}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
