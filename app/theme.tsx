"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  chooseTheme,
  isDark,
  onThemeChange,
  THEME_SCRIPT,
} from "@/lib/theme";

const useDark = () => useSyncExternalStore(onThemeChange, isDark, () => false);

// 서버가 보낸 화면에서만 실행된다. 브라우저에서 다시 그릴 때는 실행되지 않는 글로 두어 React의 경고를 막는다.
export function ThemeScript() {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }}
    />
  );
}

// 폰 맨 위 상태 표시줄 색을 고른 모드에 맞춘다. 그냥 두면 폰 설정만 따른다(layout.tsx의 viewport).
export function StatusBarColor() {
  const dark = useDark();

  useEffect(() => {
    document
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((meta) =>
        meta.setAttribute("content", dark ? "#0a0a0a" : "#ffffff"),
      );
  }, [dark]);

  return null;
}

export function ThemeSwitch() {
  const dark = useDark();

  return (
    <section className="flex items-center justify-between gap-4">
      <h2 id="theme-switch" className="font-bold">
        다크 모드
      </h2>
      {/* 켜진 모양은 data-theme을 보고 정한다. 화면이 준비되기 전에도 맞게 보인다. */}
      <button
        type="button"
        role="switch"
        aria-checked={dark}
        aria-labelledby="theme-switch"
        onClick={() => chooseTheme(!isDark())}
        className="relative h-8 w-14 shrink-0 cursor-pointer rounded-full bg-gray-500 outline-blue-600 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none dark:bg-blue-600"
      >
        <span className="absolute top-1 left-1 size-6 rounded-full bg-white transition-transform motion-reduce:transition-none dark:translate-x-6" />
      </button>
    </section>
  );
}
