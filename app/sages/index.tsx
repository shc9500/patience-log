import Image from "next/image";
import { useEffect, useState } from "react";
import { QUOTES } from "./quotes";

// 한 마디를 읽을 만큼 보여 주고 다음 사람으로 넘어간다.
const ROLL_MS = 7000;

// 참을성에 관한 현인의 말을 채팅처럼 한 마디씩 돌아가며 보여 준다. 누르면 바로 다음 말로 넘어간다.
export function Sages({ start }: { start: number }) {
  // 기록이 늘 때마다 다른 사람부터 시작한다.
  const [index, setIndex] = useState(start % QUOTES.length);
  const next = () => setIndex((now) => (now + 1) % QUOTES.length);

  useEffect(() => {
    // 움직임을 줄이도록 설정한 폰에서는 저절로 넘기지 않는다.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(next, ROLL_MS);
    return () => clearTimeout(timer);
  }, [index]);

  return (
    <button
      type="button"
      onClick={next}
      // 모두 같은 자리에 겹쳐 두면 말의 길이가 달라도 아래 기록이 밀리지 않는다.
      className="grid cursor-pointer rounded-lg text-left outline-blue-600 focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      {QUOTES.map(({ name, source, text, face }, i) => (
        <span
          key={name}
          data-shown={i === index || undefined}
          className="invisible col-start-1 row-start-1 flex translate-y-2 items-start gap-3 opacity-0 transition-all duration-500 data-shown:visible data-shown:translate-y-0 data-shown:opacity-100 motion-reduce:transition-none"
        >
          <Image
            src={face}
            alt=""
            width={44}
            height={44}
            className="size-11 shrink-0 rounded-full"
          />
          <span className="flex min-w-0 flex-col items-start gap-1">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {name} · 『{source}』
            </span>
            <span className="rounded-2xl rounded-tl-sm bg-gray-100 px-4 py-2 dark:bg-gray-800">
              {text}
            </span>
          </span>
        </span>
      ))}
      <span className="sr-only">누르면 다음 말을 보여 줘요</span>
    </button>
  );
}
