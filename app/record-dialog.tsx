"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { dateOf, MEMO_MAX, timeOf, type Entry } from "@/lib/records";

export type DialogProblem = "offline" | "failed" | "unknown" | "logged-out";

const BUTTON =
  "flex-1 cursor-pointer rounded border border-gray-500 px-3 py-2 outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40 aria-disabled:cursor-default aria-disabled:border-gray-400 aria-disabled:bg-transparent aria-disabled:text-gray-500 dark:aria-disabled:border-gray-600 dark:aria-disabled:text-gray-400";
const DANGER_BUTTON =
  "flex-1 cursor-pointer rounded bg-red-600 px-3 py-2 font-bold text-white outline-blue-600 hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-red-900 aria-disabled:cursor-default aria-disabled:bg-gray-500";

function Modal({
  title,
  busy,
  onClose,
  children,
}: {
  title: string;
  busy: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // 화면에서 빠지기 전에 닫아야 브라우저가 키보드 위치를 팝업을 연 버튼으로 돌려준다.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Esc로 닫는 것도 화면 상태를 거쳐 닫는다. 처리하는 동안에는 닫지 않는다.
        event.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-lg bg-background p-6 text-foreground backdrop:bg-black/50"
    >
      <div className="flex flex-col gap-4">
        <h2 id={titleId} className="text-lg font-bold">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}

function RecordBox({
  entry,
  memo = entry.memo,
}: {
  entry: Entry;
  memo?: string | null;
}) {
  return (
    <p className="rounded border border-gray-300 px-3 py-2 dark:border-gray-700">
      <span className="text-sm text-gray-600 tabular-nums dark:text-gray-400">
        {dateOf(entry.created_at)} {timeOf(entry.created_at)}
      </span>
      {memo && <span className="block [overflow-wrap:anywhere]">{memo}</span>}
    </p>
  );
}

function Problem({ text }: { text?: string }) {
  return (
    <p role="alert" className="text-red-600 empty:hidden dark:text-red-400">
      {text}
    </p>
  );
}

const DELETE_MESSAGES: Record<DialogProblem, string> = {
  offline: "삭제하지 못했어요. 인터넷 연결을 확인한 후 다시 시도해 주세요.",
  failed: "삭제하지 못했어요. 잠시 후 다시 시도해 주세요.",
  unknown: "삭제됐는지 확인하지 못했어요. 삭제를 다시 눌러 주세요.",
  "logged-out": "로그인이 풀려서 삭제하지 못했어요. 그만두고 다시 로그인해 주세요.",
};

// 삭제하기 전에 전체 기록이 어떻게 바뀌는지 보여 주고 한 번 더 묻는다.
export function DeleteDialog({
  entry,
  total,
  dayTotal,
  busy,
  problem,
  onConfirm,
  onClose,
}: {
  entry: Entry;
  total: number;
  // 그 기록을 남긴 날의 횟수
  dayTotal: number;
  busy: boolean;
  problem?: DialogProblem;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const date = dateOf(entry.created_at);

  return (
    <Modal title="이 기록을 삭제할까요?" busy={busy} onClose={onClose}>
      <RecordBox entry={entry} />
      <p>
        지금까지 참은 횟수가 <strong>{total}번에서 {total - 1}번</strong>으로
        줄어요.{" "}
        {dayTotal > 1
          ? `${date} 기록도 ${dayTotal}번에서 ${dayTotal - 1}번으로 줄어요.`
          : `${date} 날짜는 타임라인에서 사라져요.`}
      </p>
      <p className="font-bold">삭제하면 되돌릴 수 없어요.</p>
      <Problem text={problem && DELETE_MESSAGES[problem]} />
      {/* 실수로 바로 지우지 않게 "그만두기"를 먼저 둔다. 팝업이 열리면 여기에 키보드 위치가 간다. */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-disabled={busy}
          onClick={() => busy || onClose()}
          className={BUTTON}
        >
          그만두기
        </button>
        <button
          type="button"
          aria-disabled={busy}
          onClick={() => busy || onConfirm()}
          className={DANGER_BUTTON}
        >
          {busy ? "삭제하고 있어요" : "삭제"}
        </button>
      </div>
    </Modal>
  );
}

const MEMO_MESSAGES: Record<DialogProblem, string> = {
  offline:
    "메모를 저장하지 못했어요. 인터넷 연결을 확인한 후 다시 시도해 주세요.",
  failed: "메모를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.",
  unknown: "메모가 저장됐는지 확인하지 못했어요. 저장을 다시 눌러 주세요.",
  "logged-out":
    "로그인이 풀려서 메모를 저장하지 못했어요. 그만두고 다시 로그인해 주세요.",
};

// 메모를 고치고 "저장"을 누르면 바로 저장한다. 남긴 시각은 바꿀 수 없다.
export function MemoDialog({
  entry,
  busy,
  problem,
  onConfirm,
  onClose,
}: {
  entry: Entry;
  busy: boolean;
  problem?: DialogProblem;
  // null이면 메모를 지운다.
  onConfirm: (memo: string | null) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState(entry.memo ?? "");
  const next = text.trim() || null;

  function save() {
    if (busy) return;
    // 바뀐 것이 없으면 저장할 것도 없다.
    if (next === entry.memo) return onClose();
    onConfirm(next);
  }

  return (
    <Modal title="메모 수정" busy={busy} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        className="flex flex-col gap-4"
      >
        <label className="flex flex-col gap-1">
          <span className="flex justify-between">
            메모 (선택)
            <span aria-hidden="true">
              {/* 한글은 조합하는 동안 한 글자 더 들어왔다가 잘린다. */}
              {Math.min(text.length, MEMO_MAX)}/{MEMO_MAX}
            </span>
          </span>
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            readOnly={busy}
            maxLength={MEMO_MAX}
            autoComplete="off"
            placeholder="ex. 영상 대신 일찍 잤어요"
            className="rounded border border-gray-500 px-3 py-2 outline-blue-600 placeholder:text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-2 dark:placeholder:text-gray-400"
          />
        </label>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {dateOf(entry.created_at)} {timeOf(entry.created_at)}에 남긴
          기록이에요. 남긴 시각은 바꿀 수 없어요. 메모를 비우고 저장하면 메모가
          지워져요.
        </p>
        <Problem text={problem && MEMO_MESSAGES[problem]} />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-disabled={busy}
            onClick={() => busy || onClose()}
            className={BUTTON}
          >
            그만두기
          </button>
          <button type="submit" aria-disabled={busy} className={BUTTON}>
            {busy ? "저장하고 있어요" : "저장"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
