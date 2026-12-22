"use client";

import { useState } from "react";
import { dateOf, MEMO_MAX, timeOf, type Entry } from "@/lib/records";
import { BUTTON, DANGER_BUTTON, MAIN_BUTTON, Modal } from "./modal";

export type DialogProblem = "offline" | "failed" | "unknown" | "logged-out";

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
      {memo && (
        <span className="block whitespace-pre-line [overflow-wrap:anywhere]">
          {memo}
        </span>
      )}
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
    "로그인이 풀려서 메모를 저장하지 못했어요. 창을 닫고 다시 로그인해 주세요.",
};

// 메모를 적거나 고치고 "저장"을 누르면 바로 저장한다. 남긴 시각은 바꿀 수 없다.
// 저장하지 않고 닫을 때는 오른쪽 위의 X를 누른다.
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
    <Modal
      title={entry.memo ? "메모 수정" : "메모 추가"}
      busy={busy}
      onClose={onClose}
      sheet
      closeButton
    >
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
          <textarea
            data-first-focus
            rows={5}
            value={text}
            onChange={(event) => setText(event.target.value)}
            readOnly={busy}
            maxLength={MEMO_MAX}
            autoComplete="off"
            placeholder="ex. 영상 대신 일찍 잤어요"
            className="resize-none rounded border border-gray-500 px-3 py-2 outline-blue-600 placeholder:text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-2 dark:placeholder:text-gray-400"
          />
        </label>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {dateOf(entry.created_at)} {timeOf(entry.created_at)}에 남긴
          기록이에요. 남긴 시각은 바꿀 수 없어요.
          {entry.memo && " 메모를 비우고 저장하면 메모가 지워져요."}
        </p>
        <Problem text={problem && MEMO_MESSAGES[problem]} />
        <button type="submit" aria-disabled={busy} className={MAIN_BUTTON}>
          {busy ? "저장하고 있어요" : "저장"}
        </button>
      </form>
    </Modal>
  );
}
