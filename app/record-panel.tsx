"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { dateOf, MEMO_MAX, type Entry } from "@/lib/records";
import { FirstNudge } from "./first-nudge";
import { Header } from "./header";
import { Celebration } from "./medals/celebration";
import { medalAt } from "./medals/data";
import { CloseButton, MAIN_BUTTON } from "./modal";
import { DeleteDialog, MemoDialog, type DialogProblem } from "./record-dialog";
import {
  addRecord,
  deleteRecord,
  loadRecords,
  saveMemo,
} from "./records-client";
import { RetryButton } from "./retry-button";
import { Sages } from "./sages";
import { Timeline } from "./timeline";
import { TraceDialog } from "./trace-dialog";

// 빠르게 두 번 누른 것은 한 번으로 본다.
const DOUBLE_TAP_MS = 1000;
// 버튼이 바뀐 직후에 누른 것은 "참았다"를 이어서 누른 것으로 본다.
const APPEAR_MS = 500;
// 남기고 앱을 나갔다가 이 시간이 지나 돌아오면 메모 칸을 닫아, 다음 충동에 바로 남길 수 있게 한다.
const CLOSE_MS = 10 * 60 * 1000;
// 토스트를 보여 주는 시간
const TOAST_MS = 4000;

const MESSAGES = {
  offline: "남기지 못했어요. 인터넷 연결을 확인한 후 다시 시도해 주세요.",
  failed: "남기지 못했어요. 잠시 후 다시 시도해 주세요.",
  unknown: "남겼는지 확인하지 못했어요. 기록을 다시 불러와 주세요.",
  "logged-out": "로그인이 풀려서 남기지 못했어요. 다시 로그인해 주세요.",
  "memo-offline":
    "메모를 저장하지 못했어요. 인터넷 연결을 확인한 후 다시 시도해 주세요.",
  "memo-failed": "메모를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.",
  "memo-unknown":
    "메모가 저장됐는지 확인하지 못했어요. 완료를 다시 눌러 주세요.",
  "memo-logged-out":
    "로그인이 풀려서 메모를 저장하지 못했어요. 다시 로그인해 주세요.",
  "memo-gone": "이미 삭제된 기록이라 메모를 저장하지 못했어요",
  reload: "기록을 확인하지 못했어요. 다시 불러와 주세요.",
};
type Problem = keyof typeof MESSAGES;

const LOGGED_OUT: Problem[] = ["logged-out", "memo-logged-out"];

// 기록을 다시 불러왔으면 더는 맞지 않는 안내다. 기록을 확인했고 로그인도 되어 있다.
const SOLVED_BY_RELOAD: Problem[] = ["unknown", "reload", ...LOGGED_OUT];

// 지금 로그인한 사람의 화면(없으면 로그인 화면)을 연다.
// 이전 사람의 메모가 브라우저에 남지 않게 페이지 전체를 새로 연다.
const reopen = () => window.location.replace("/");

export function RecordPanel({
  userId,
  serverEntries,
  serverToday,
  loadId,
}: {
  userId: string;
  serverEntries: Entry[];
  // 서버에서 그릴 때의 오늘 날짜(26.12.17)
  serverToday: string;
  // 서버에서 기록을 불러올 때마다 바뀐다. 화면에서 고친 목록이 옛것인지 가린다.
  loadId: string;
}) {
  const router = useRouter();
  const [loaded, setLoaded] = useState({ loadId, entries: serverEntries });
  const [busy, setBusy] = useState<
    "saving" | "memo" | "deleting" | "editing"
  >();
  const [noted, setNoted] = useState<{ loadId: string; problem: Problem }>();
  // 방금 남긴 기록. "완료"나 X를 누를 때까지 있다.
  // 기록은 이미 저장됐다. 참을 인(忍)을 따라 그리고(trace), 메달을 받는 횟수면 축하한 뒤(party) 메모를 적는다(memo).
  const [justLeft, setJustLeft] = useState<{
    id: number;
    at: number;
    stage: "trace" | "party" | "memo";
  }>();
  const [memo, setMemo] = useState("");
  // 忍을 다 그렸을 때 잠깐 보여 주는 말
  const [toast, setToast] = useState<string>();
  // 삭제나 메모 수정을 묻는 팝업. 팝업에서 난 문제는 팝업 안에 보여 준다.
  const [dialog, setDialog] = useState<{
    kind: "delete" | "memo";
    entry: Entry;
  }>();
  const [dialogProblem, setDialogProblem] = useState<DialogProblem>();
  const memoTitleId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const busyRef = useRef(false);
  const leaveRef = useRef<HTMLButtonElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const memoRef = useRef<HTMLInputElement>(null);
  // 이 시각까지는 누른 것을 무시한다. 버튼이 바뀐 자리를 이어서 누르면 엉뚱한 버튼이 눌린다.
  const ignoreUntilRef = useRef(-Infinity);
  // 삭제나 수정이 됐는지 몰라, 화면의 기록이 맞는지 알 수 없다. 다시 불러오면 풀린다.
  const doubtfulRef = useRef(false);
  // 메모가 저장됐는지 모른다. 글을 지우고 끝내면 저장됐을지 모를 메모도 비운다.
  const memoDoubtfulRef = useRef(false);
  // 요청을 보낼 때마다 늘린다. 답이 순서와 다르게 와도 마지막에 보낸 것만 화면에 쓴다.
  const requestRef = useRef(0);

  // 서버에서 기록을 새로 불러왔으면 그 값을 따른다.
  const entries = loaded.loadId === loadId ? loaded.entries : serverEntries;
  const total = entries.length;
  const medal = medalAt(total);
  // 다시 로그인하거나 기록을 새로 불러왔으면 지난 안내는 지운다.
  const problem = noted?.loadId === loadId ? noted.problem : undefined;

  const reload = useCallback(async () => {
    // 저장하거나 지우고 있으면 끝난 뒤에 다시 불러온다.
    if (busyRef.current) return;
    const request = ++requestRef.current;
    const result = await loadRecords(userId);
    if (request !== requestRef.current) return;

    if (result.status === "loaded") {
      doubtfulRef.current = false;
      setLoaded({ loadId, entries: result.entries });
      setNoted((now) =>
        now && SOLVED_BY_RELOAD.includes(now.problem) ? undefined : now,
      );
    } else if (result.status === "failed" || result.status === "unknown") {
      if (doubtfulRef.current) {
        setNoted((now) =>
          now?.loadId === loadId ? now : { loadId, problem: "reload" },
        );
      }
    } else if (result.status === "logged-out" && justLeft) {
      // 다시 로그인하면 적던 메모를 이어서 쓸 수 있게 화면을 남겨 둔다.
      router.refresh();
    } else {
      reopen();
    }
  }, [userId, loadId, justLeft, router]);

  // 한참 뒤에 돌아왔으면 "완료"를 누르지 않아도 바로 다시 남길 수 있게 한다.
  const closeIfOld = useCallback(() => {
    if (busyRef.current || !justLeft) return;
    if (Date.now() - justLeft.at <= CLOSE_MS) return;
    // 적던 메모는 사라지지 않게 그대로 둔다.
    if (memoRef.current?.value.trim()) return;
    setJustLeft(undefined);
    setMemo("");
    setNoted(undefined);
  }, [justLeft]);

  // 로그아웃했다가 다시 로그인해서 이 화면이 다시 보일 때 확인한다.
  useEffect(() => {
    const timer = setTimeout(closeIfOld);
    return () => clearTimeout(timer);
  }, [closeIfOld]);

  // 앱으로 돌아올 때마다 다시 불러온다. 다른 기기에서 남긴 기록도 보인다.
  useEffect(() => {
    const onReturn = () => {
      if (document.visibilityState !== "visible") return;
      closeIfOld();
      void reload();
    };
    document.addEventListener("visibilitychange", onReturn);
    return () => document.removeEventListener("visibilitychange", onReturn);
  }, [reload, closeIfOld]);

  // "참았다"와 메모 칸은 같은 자리에서 서로 바뀐다.
  // 누른 버튼이 사라져 키보드 위치를 잃었으면 새로 나온 것으로 옮긴다.
  // 따라 그리거나 축하하는 동안에는 그 창이 키보드 위치를 갖고 있다.
  const openId = justLeft?.stage === "memo" ? justLeft.id : undefined;
  const lastOpenIdRef = useRef(openId);
  useLayoutEffect(() => {
    if (lastOpenIdRef.current === openId) return;
    lastOpenIdRef.current = openId;
    if (document.activeElement !== document.body) return;
    (openId ? formRef : leaveRef).current?.focus({ preventScroll: true });
  }, [openId]);

  // 팝업을 닫았는데 키보드 위치를 잃었으면(삭제한 줄의 버튼 등) 기록 영역으로 옮긴다.
  const dialogOpen = dialog !== undefined;
  const wasOpenRef = useRef(dialogOpen);
  useEffect(() => {
    if (wasOpenRef.current === dialogOpen) return;
    wasOpenRef.current = dialogOpen;
    if (dialogOpen || document.activeElement !== document.body) return;
    rootRef.current
      ?.closest<HTMLElement>("[data-records]")
      ?.focus({ preventScroll: true });
  }, [dialogOpen]);

  const ignoreFor = (ms: number) => {
    ignoreUntilRef.current = performance.now() + ms;
  };
  const ignored = () =>
    busyRef.current || performance.now() < ignoreUntilRef.current;

  const begin = (what: NonNullable<typeof busy>) => {
    busyRef.current = true;
    requestRef.current++;
    setBusy(what);
    setNoted(undefined);
  };
  const end = () => {
    busyRef.current = false;
    setBusy(undefined);
  };
  const change = (next: Entry[]) => setLoaded({ loadId, entries: next });

  // first는 메모 칸에 미리 채워 둘 말이다. 저장은 "완료"를 눌러야 한다.
  async function leave(first: string) {
    const result = await addRecord(userId);
    end();

    if (result.status === "saved") {
      change([result.entry, ...entries]);
      setJustLeft({ id: result.entry.id, at: Date.now(), stage: "trace" });
      setMemo(first);
      memoDoubtfulRef.current = false;
      ignoreFor(APPEAR_MS);
      // 새 기록은 맨 위에 생긴다.
      window.scrollTo(0, 0);
      void reload();
    } else if (result.status === "other-user") {
      reopen();
    } else {
      setNoted({ loadId, problem: result.status });
    }
  }

  function submit(first = "") {
    if (ignored() || justLeft) return;
    ignoreFor(DOUBLE_TAP_MS);
    begin("saving");
    void leave(first);
  }

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(undefined), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  function goTo(stage: "party" | "memo") {
    if (!justLeft) return;
    // 누른 자리에 다음 화면의 버튼이 나온다.
    ignoreFor(APPEAR_MS);
    setJustLeft({ ...justLeft, stage });
  }

  // 다 그렸거나(drawn) 넘겼다. 기록은 이미 남아 있어 저장할 것은 없다.
  function finishTracing(drawn: boolean) {
    if (medal) return goTo("party");
    goTo("memo");
    if (drawn) setToast(`오늘도 잘 참았다! 벌써 ${total}번째예요`);
  }

  function close() {
    ignoreFor(DOUBLE_TAP_MS);
    setJustLeft(undefined);
    setMemo("");
    setNoted(undefined);
  }

  // 메모를 적었으면 저장하고 끝낸다. 저장하지 못하면 적은 글을 그대로 둔다.
  async function finish() {
    if (ignored() || !justLeft) return;
    const { id } = justLeft;
    const text = memo.trim() || null;
    if (!text && !memoDoubtfulRef.current) {
      close();
      // 삭제됐는지 모르는 기록이 있으면 다시 확인한다.
      if (doubtfulRef.current) void reload();
      return;
    }

    begin("memo");
    const result = await saveMemo(userId, id, text);
    end();

    if (result.status === "memo-saved") {
      change(entries.map((e) => (e.id === id ? { ...e, memo: text } : e)));
      close();
      void reload();
    } else if (result.status === "gone") {
      change(entries.filter((e) => e.id !== id));
      close();
      setNoted({ loadId, problem: "memo-gone" });
      void reload();
    } else if (result.status === "other-user") {
      reopen();
    } else {
      if (result.status === "unknown") memoDoubtfulRef.current = true;
      ignoreFor(APPEAR_MS);
      setNoted({ loadId, problem: `memo-${result.status}` });
    }
  }

  // X는 메모를 적지 않고 닫는 것이다. 기록은 남는다. 잘못 남긴 기록은 타임라인에서 삭제한다.
  function dismiss() {
    if (ignored() || !justLeft) return;
    const doubtful = doubtfulRef.current || memoDoubtfulRef.current;
    close();
    // 됐는지 모르는 것이 있으면 다시 불러와 확인한다.
    if (doubtful) void reload();
  }

  function openDialog(kind: "delete" | "memo", entry: Entry) {
    if (ignored()) return;
    setDialogProblem(undefined);
    setDialog({ kind, entry });
  }

  function closeDialog() {
    if (busyRef.current) return;
    ignoreFor(APPEAR_MS);
    setDialog(undefined);
    setDialogProblem(undefined);
    // 됐는지 모르는 채로 닫았거나 로그인이 풀렸으면 다시 불러와 확인한다.
    if (dialogProblem) void reload();
  }

  async function remove(entry: Entry) {
    if (ignored()) return;
    begin("deleting");
    setDialogProblem(undefined);
    const result = await deleteRecord(userId, entry.id);
    end();

    if (result.status === "deleted") {
      doubtfulRef.current = false;
      change(entries.filter((e) => e.id !== entry.id));
      setDialog(undefined);
      void reload();
    } else if (result.status === "other-user") {
      reopen();
    } else {
      if (result.status === "unknown") doubtfulRef.current = true;
      setDialogProblem(result.status);
    }
  }

  async function editMemo(entry: Entry, text: string | null) {
    if (ignored()) return;
    begin("editing");
    setDialogProblem(undefined);
    const result = await saveMemo(userId, entry.id, text);
    end();

    if (result.status === "memo-saved") {
      change(entries.map((e) => (e.id === entry.id ? { ...e, memo: text } : e)));
      setDialog(undefined);
      void reload();
    } else if (result.status === "gone") {
      change(entries.filter((e) => e.id !== entry.id));
      setDialog(undefined);
      setNoted({ loadId, problem: "memo-gone" });
      void reload();
    } else if (result.status === "other-user") {
      reopen();
    } else {
      if (result.status === "unknown") doubtfulRef.current = true;
      setDialogProblem(result.status);
    }
  }

  return (
    <div
      ref={rootRef}
      className="flex flex-1 flex-col gap-6"
      onKeyDown={(event) => {
        // Enter를 누르고 있으면 계속 눌린 것으로 들어온다. 처음 한 번만 받는다.
        if (event.repeat && event.key === "Enter") event.preventDefault();
      }}
    >
      <Header total={total} />

      <div role="status">
        {total === 0 ? (
          <p className="text-2xl font-bold">아직 기록이 없어요</p>
        ) : (
          <p className="text-2xl font-bold">지금까지 총 {total}번 참았어요</p>
        )}
      </div>

      <Sages start={serverEntries.length} />

      {total === 0 && (
        <FirstNudge disabled={busy !== undefined} onPick={submit} />
      )}

      <Timeline
        entries={entries}
        serverToday={serverToday}
        lockedId={justLeft?.id}
        disabled={busy !== undefined}
        onEdit={(entry) => openDialog("memo", entry)}
        onDelete={(entry) => openDialog("delete", entry)}
      />

      {dialog?.kind === "delete" && (
        <DeleteDialog
          entry={dialog.entry}
          total={total}
          dayTotal={
            entries.filter(
              (e) => dateOf(e.created_at) === dateOf(dialog.entry.created_at),
            ).length
          }
          busy={busy === "deleting"}
          problem={dialogProblem}
          onConfirm={() => void remove(dialog.entry)}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === "memo" && (
        <MemoDialog
          entry={dialog.entry}
          busy={busy === "editing"}
          problem={dialogProblem}
          onConfirm={(text) => void editMemo(dialog.entry, text)}
          onClose={closeDialog}
        />
      )}

      {justLeft?.stage === "trace" && (
        <TraceDialog
          onDone={() => finishTracing(true)}
          onSkip={() => ignored() || finishTracing(false)}
        />
      )}
      {justLeft?.stage === "party" && medal && (
        <Celebration
          medal={medal}
          onClose={() => ignored() || goTo("memo")}
        />
      )}

      {/* 기록이 많아도 바로 누를 수 있게 화면 아래에 붙여 둔다. */}
      <div data-bar className="sticky bottom-0 z-10 -mx-6 mt-auto">
        <div
          role="status"
          className="pointer-events-none absolute inset-x-6 bottom-full mb-3 flex justify-center"
        >
          {toast && (
            <p className="rounded-full bg-foreground px-4 py-2 text-center text-background shadow-lg transition duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">
              {toast}
            </p>
          )}
        </div>
        <div className="flex max-h-dvh flex-col gap-3 overflow-y-auto border-t border-gray-300 bg-background px-6 py-4 dark:border-gray-700">
          <p role="alert" className="text-red-600 empty:hidden dark:text-red-400">
            {problem && MESSAGES[problem]}
          </p>
          {(problem === "unknown" || problem === "reload") && (
            <div className="flex flex-col items-start gap-3">
              <RetryButton label="다시 불러오기" onRetry={reload} />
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

          {justLeft ? (
            <form
              ref={formRef}
              tabIndex={-1}
              aria-labelledby={memoTitleId}
              onSubmit={(event) => {
                event.preventDefault();
                void finish();
              }}
              className="flex flex-col gap-3 outline-none"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 id={memoTitleId} className="text-lg font-bold">
                  메모 작성
                </h2>
                <CloseButton disabled={busy !== undefined} onClick={dismiss} />
              </div>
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
              <button
                type="submit"
                aria-disabled={busy !== undefined}
                className={MAIN_BUTTON}
              >
                {busy === "memo" ? "저장하고 있어요" : "완료"}
              </button>
            </form>
          ) : (
            // form에 넣으면 화면이 다 준비되기 전에 누른 것도 놓치지 않는다.
            <form action={() => submit()}>
              <button
                ref={leaveRef}
                type="submit"
                aria-disabled={busy === "saving"}
                className={MAIN_BUTTON}
              >
                {busy === "saving" ? "남기고 있어요" : "참았다"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
