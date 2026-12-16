"use client";

import { useEffect, useRef, type ReactNode } from "react";

// 화면이 바뀌며 나타나는 안내. 나타나면 키보드 위치를 옮겨 낭독기가 읽게 한다.
export function FocusedText({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => ref.current?.focus(), []);

  return (
    <p ref={ref} tabIndex={-1} className={`outline-none ${className}`}>
      {children}
    </p>
  );
}
