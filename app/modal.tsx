"use client";

import { useId, useLayoutEffect, useRef, type ReactNode } from "react";

// 팝업 안의 버튼. 두 개를 나란히 둔다.
export const BUTTON =
  "flex-1 cursor-pointer rounded border border-gray-500 px-3 py-2 outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40 aria-disabled:cursor-default aria-disabled:border-gray-400 aria-disabled:bg-transparent aria-disabled:text-gray-500 dark:aria-disabled:border-gray-600 dark:aria-disabled:text-gray-400";
export const DANGER_BUTTON =
  "flex-1 cursor-pointer rounded bg-red-600 px-3 py-2 font-bold text-white outline-blue-600 hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-red-900 aria-disabled:cursor-default aria-disabled:bg-gray-500";
// 바텀시트 맨 아래에 하나만 두는 버튼
export const MAIN_BUTTON =
  "w-full cursor-pointer rounded bg-blue-600 px-3 py-3 font-bold text-white outline-blue-600 hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-blue-900 aria-disabled:cursor-default aria-disabled:bg-gray-500";

// 제목 오른쪽 끝에 두는 X
export function CloseButton({
  disabled,
  onClick,
}: {
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label="닫기"
      aria-disabled={disabled}
      onClick={() => disabled || onClick()}
      className="-my-2 -mr-3 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:-outline-offset-2 active:bg-gray-500/40 aria-disabled:cursor-default aria-disabled:bg-transparent aria-disabled:text-gray-500"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-6 fill-none stroke-current stroke-2"
      >
        <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
      </svg>
    </button>
  );
}

// 화면에 그려지면 창을 열고, 빠지면 닫는다.
export function useModalDialog() {
  const ref = useRef<HTMLDialogElement>(null);

  // 화면에서 빠지기 전에 닫아야 브라우저가 키보드 위치를 팝업을 연 버튼으로 돌려준다.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // 그냥 두면 맨 앞의 버튼(X 등)에 키보드 위치가 간다.
    dialog?.querySelector<HTMLElement>("[data-first-focus]")?.focus();
    return () => dialog?.close();
  }, []);

  return ref;
}

const POPUP = "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] rounded-lg p-6";
// 화면 아래에서 올라온다. 폰 아래쪽의 홈 막대에 버튼이 가리지 않게 여백을 더 둔다.
const SHEET =
  "mx-auto mt-auto mb-0 max-h-[calc(100dvh-2rem)] w-full rounded-t-2xl p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] transition-transform duration-300 ease-out motion-reduce:transition-none starting:open:translate-y-full";

// 제목과 내용이 있는 창
export function Modal({
  title,
  busy,
  onClose,
  sheet = false,
  closeButton = false,
  top,
  children,
}: {
  title: string;
  busy: boolean;
  onClose: () => void;
  // 가운데 팝업 대신 아래에서 올라오는 바텀시트로 보여 준다.
  sheet?: boolean;
  // 오른쪽 위에 X 버튼을 둔다.
  closeButton?: boolean;
  // 제목 위에 보여 줄 것
  top?: ReactNode;
  children: ReactNode;
}) {
  const ref = useModalDialog();
  const titleId = useId();

  // 폰 키보드가 올라오면 바텀시트 아래쪽이 가려진다. 가려진 높이만큼 위로 올린다.
  useLayoutEffect(() => {
    const dialog = ref.current;
    const viewport = window.visualViewport;
    if (!sheet || !dialog || !viewport) return;
    const lift = () => {
      // 손가락으로 화면을 확대한 것은 키보드가 아니다.
      const hidden =
        viewport.scale > 1
          ? 0
          : window.innerHeight - viewport.height - viewport.offsetTop;
      dialog.style.marginBottom = hidden > 0 ? `${hidden}px` : "";
      dialog.style.maxHeight = hidden > 0 ? `${viewport.height - 16}px` : "";
    };
    lift();
    viewport.addEventListener("resize", lift);
    viewport.addEventListener("scroll", lift);
    return () => {
      viewport.removeEventListener("resize", lift);
      viewport.removeEventListener("scroll", lift);
    };
  }, [ref, sheet]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Esc로 닫는 것도 화면 상태를 거쳐 닫는다. 처리하는 동안에는 닫지 않는다.
        event.preventDefault();
        if (!busy) onClose();
      }}
      className={`max-w-sm overflow-y-auto bg-background text-foreground backdrop:bg-black/50 ${sheet ? SHEET : POPUP}`}
    >
      <div className="flex flex-col gap-4">
        {top}
        {/* 내용이 길어 스크롤해도 제목과 X는 위에 남는다. */}
        <div
          className={`flex items-center justify-between gap-2 ${closeButton ? "sticky -top-6 z-10 -mx-6 -mt-6 -mb-2 bg-background px-6 pt-6 pb-2" : ""}`}
        >
          <h2 id={titleId} className="text-lg font-bold">
            {title}
          </h2>
          {closeButton && (
            <CloseButton disabled={busy} onClick={onClose} />
          )}
        </div>
        {children}
      </div>
    </dialog>
  );
}
