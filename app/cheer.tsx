import Image from "next/image";
import { QUOTES } from "./sages/quotes";

const FACES = QUOTES.map(({ face }) => face);
// 가운데부터 바깥으로 번갈아 모인다. 앞에 있을수록 먼저 온다.
const SEATS = [3, 4, 2, 5, 1, 6, 0, 7];

// 처음에 한 명, 한 획을 그을 때마다 한 명씩 더 온다. 忍은 7획이라 다 그리면 8명이 모인다.
// 실제로 한 말이 아니라 응원하는 말이라 이름은 적지 않는다.
const CHEERS = [
  "참아 냈구나! 너 정말 대단해",
  "좋아, 그렇게!",
  "손끝에 힘이 있구나",
  "이제 마음 심(心)이야",
  "너 정말 대단해!",
  "거의 다 왔어!",
  "마지막 한 획!",
  "너 정말 대단해!!",
];

// 忍을 따라 그리는 동안 현인들이 모여들며 응원한다.
export function Cheer({ drawn }: { drawn: number }) {
  const complete = drawn === CHEERS.length - 1;
  // 방금 온 사람이 말한다. 다 모이면 함께 말한다.
  const speaker = SEATS[drawn];
  const side =
    complete || speaker === 3 || speaker === 4
      ? "justify-center"
      : speaker < 3
        ? "justify-start"
        : "justify-end";

  return (
    <div aria-hidden="true" className="flex flex-col gap-2">
      <div className={`relative flex ${side}`}>
        <p
          key={drawn}
          className={`animate-pop rounded-2xl bg-blue-600 px-4 py-2 font-bold text-white motion-reduce:animate-none ${complete ? "text-xl leading-6" : ""}`}
        >
          {CHEERS[drawn]}
        </p>
        {/* 말풍선 꼬리. 말하는 사람을 가리킨다. */}
        <span
          className="absolute -bottom-1 size-3 -translate-x-1/2 rotate-45 bg-blue-600"
          style={{ left: complete ? "50%" : `${(speaker + 0.5) * 12.5}%` }}
        />
      </div>
      <div className="grid grid-cols-8">
        {FACES.map((face, seat) => {
          const order = SEATS.indexOf(seat);
          return (
            <span key={face.src} className="flex h-11 items-end justify-center">
              {order <= drawn && (
                <span className="animate-pop motion-reduce:animate-none">
                  <Image
                    src={face}
                    alt=""
                    width={44}
                    height={44}
                    className={`size-9 rounded-full ring-2 ring-blue-600 ${complete ? "animate-hop motion-reduce:animate-none" : ""}`}
                    // 다 모이면 가운데부터 물결치듯 뛴다.
                    style={{ animationDelay: `${order * 70}ms` }}
                  />
                </span>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}
