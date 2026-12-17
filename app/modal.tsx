"use client";

import { useId, useLayoutEffect, useRef, type ReactNode } from "react";

// 팝업 안의 버튼. 두 개를 나란히 둔다.
export const BUTTON =
  "flex-1 cursor-pointer rounded border border-gray-500 px-3 py-2 outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40 aria-disabled:cursor-default aria-disabled:border-gray-400 aria-disabled:bg-transparent aria-disabled:text-gray-500 dark:aria-disabled:border-gray-600 dark:aria-disabled:text-gray-400";
export const DANGER_BUTTON =
  "flex-1 cursor-pointer rounded bg-red-600 px-3 py-2 font-bold text-white outline-blue-600 hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-red-900 aria-disabled:cursor-default aria-disabled:bg-gray-500";

// 한 번 더 묻는 팝업. 화면에 그려지면 열리고, 빠지면 닫힌다.
export function Modal({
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
