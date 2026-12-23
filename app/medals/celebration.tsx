import Image from "next/image";
import { useId, useState, type CSSProperties } from "react";
import { InGlyphShape } from "../in-glyph";
import { MAIN_BUTTON, useModalDialog } from "../modal";
import { QUOTES } from "../sages/quotes";
import { nextMedal, TIERS, type MedalInfo } from "./data";
import { Medal } from "./medal";

// 메달을 누를 때마다 하나씩 튀어나온다.
const SHOUTS = [
  "짱이야!",
  "이걸 참아?",
  "최고야!",
  "부둥부둥",
  "너 진짜 대단해!",
  "멋있어!!",
  "어떻게 참았어?!",
  "우리 자랑이야!",
  "말도 안 돼!",
  "진짜 짱이야!",
];

const COLORS = ["#2563eb", "#f59e0b", "#ec4899", "#10b981", "#8b5cf6"];
const color = (i: number) => COLORS[i % COLORS.length];

// 위에서 쏟아지는 꽃가루. 자리와 빠르기는 번호로 정해 고르게 흩어 놓는다.
const CONFETTI = Array.from({ length: 44 }, (_, i) => ({
  left: `${(i * 61) % 100}%`,
  width: 6 + (i % 3) * 3,
  height: 8 + (i % 4) * 3,
  borderRadius: i % 4 === 0 ? "50%" : 2,
  backgroundColor: color(i),
  animationDelay: `${((i * 37) % 24) * 90}ms`,
  animationDuration: `${2400 + ((i * 53) % 10) * 160}ms`,
}));

// 메달을 누르면 사방으로 튀는 꽃가루
const BURST = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * 2 * Math.PI;
  const distance = 110 + (i % 3) * 35;
  return {
    backgroundColor: color(i),
    "--dx": `${Math.round(Math.cos(angle) * distance)}px`,
    "--dy": `${Math.round(Math.sin(angle) * distance)}px`,
  } as CSSProperties;
});

// 메달을 받는 순간 띄우는 축하 팝업. 호들갑스럽게 칭찬해 뿌듯함을 느끼게 한다.
export function Celebration({
  medal,
  onClose,
}: {
  medal: MedalInfo;
  onClose: () => void;
}) {
  const ref = useModalDialog();
  const titleId = useId();
  const bodyId = useId();
  const shapeId = useId();
  // 지금 떠 있는 칭찬들. 다 떠오르면 빠진다.
  const [taps, setTaps] = useState<number[]>([]);
  const [tapped, setTapped] = useState(0);
  const next = nextMedal(medal.goal);

  function cheer() {
    setTaps((now) => [...now, tapped]);
    setTapped(tapped + 1);
    // 되는 폰(안드로이드)에서는 살짝 떨린다.
    navigator.vibrate?.(20);
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="h-dvh max-h-none w-full max-w-none overflow-x-hidden overflow-y-auto bg-transparent text-foreground backdrop:bg-black/70"
    >
      <InGlyphShape id={shapeId} />
      <div className="relative flex min-h-full items-center justify-center overflow-hidden p-6">
        <div className="relative w-full max-w-sm pt-20">
          {/* 메달 뒤에서 도는 빛살 */}
          <div
            aria-hidden="true"
            className="absolute top-20 left-1/2 size-[30rem] -translate-1/2"
          >
            <div className="size-full animate-[spin_24s_linear_infinite] bg-[repeating-conic-gradient(rgb(251_191_36/0.7)_0_12deg,transparent_12deg_24deg)] mask-[radial-gradient(closest-side,black_30%,transparent)] motion-reduce:animate-none" />
          </div>

          <div className="relative flex flex-col items-center gap-4 rounded-3xl bg-background p-6 text-center">
            <button
              type="button"
              onClick={cheer}
              aria-label="메달 누르고 칭찬 더 받기"
              className="relative -mt-24 size-36 shrink-0 animate-pop cursor-pointer touch-manipulation rounded-full outline-amber-400 select-none focus-visible:outline-4 focus-visible:outline-offset-4 motion-reduce:animate-none"
            >
              {/* 누를 때마다 다시 톡 튄다. */}
              <span
                key={tapped}
                className="block animate-pop motion-reduce:animate-none"
              >
                <Medal medal={medal} shapeId={shapeId} large />
              </span>
              {taps.map((id) => (
                <span
                  key={id}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                >
                  {BURST.map((style, i) => (
                    <span
                      key={i}
                      style={style}
                      className="absolute top-1/2 left-1/2 size-2.5 animate-burst rounded-full motion-reduce:hidden"
                    />
                  ))}
                  <span
                    // 왼쪽과 오른쪽에 번갈아 띄워 서로 가리지 않게 한다.
                    style={{ left: `${[50, 5, 95, 28, 72][id % 5]}%` }}
                    className="absolute top-0"
                  >
                    <span
                      onAnimationEnd={() =>
                        setTaps((now) => now.filter((tap) => tap !== id))
                      }
                      className="block w-max animate-shout rounded-full bg-white px-3 py-1 text-base font-bold text-blue-700 shadow-lg"
                    >
                      {SHOUTS[id % SHOUTS.length]}
                    </span>
                  </span>
                </span>
              ))}
            </button>

            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              {TIERS[medal.tier].name} “{medal.name}” 획득
            </p>
            <h2 id={titleId} className="-mt-2 text-2xl font-bold">
              {medal.title}
            </h2>
            <p id={bodyId} className="text-lg">
              {medal.body}
            </p>
            <div aria-hidden="true" className="flex justify-center">
              {QUOTES.map(({ name, face }, i) => (
                <Image
                  key={name}
                  src={face}
                  alt=""
                  width={44}
                  height={44}
                  className="-mx-0.5 size-9 animate-hop rounded-full ring-2 ring-blue-600 motion-reduce:animate-none"
                  style={{ animationDelay: `${i * 80}ms` }}
                />
              ))}
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              메달을 누르면 더 칭찬해 줄게!
              {next && (
                <span className="block">다음 메달은 {next.goal}번째에 만나!</span>
              )}
            </p>
            <button
              type="button"
              data-first-focus
              onClick={onClose}
              className={MAIN_BUTTON}
            >
              응, 나 진짜 대단해!
            </button>
          </div>
        </div>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden motion-reduce:hidden"
      >
        {CONFETTI.map((style, i) => (
          <span key={i} style={style} className="absolute -top-8 animate-fall" />
        ))}
      </div>
    </dialog>
  );
}
