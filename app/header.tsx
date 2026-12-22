"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import icon from "./icon.png";
import { levelOf, MEDALS, TIERS } from "./medals/data";
import { MedalSheet } from "./medals/medal-sheet";

const HEADER_LINK =
  "flex min-h-11 cursor-pointer items-center gap-1.5 rounded px-2 text-sm outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40";

// 첫 화면 맨 위. 기록을 불러오는 중이거나 불러오지 못해도 설정은 열 수 있다.
export function Header({
  total,
}: {
  // 지금까지 참은 횟수. 아직 모르면 메달을 보여 주지 않는다.
  total?: number;
}) {
  const [open, setOpen] = useState(false);
  const level = total === undefined ? 0 : levelOf(total);
  // 가장 최근에 받은 메달의 색
  const tier = level > 0 ? TIERS[MEDALS[level - 1].tier] : undefined;

  return (
    <header className="flex min-h-11 items-center justify-between">
      <h1 className="flex items-center gap-2 text-xl font-bold">
        <Image
          src={icon}
          alt=""
          width={32}
          height={32}
          loading="eager"
          className="size-8 rounded-lg"
        />
        오잘참
      </h1>
      <div className="-mr-2 flex items-center">
        {total !== undefined && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={`${HEADER_LINK} font-bold`}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6">
              <path
                d="M5 1h5l3 8H8zM19 1h-5l-3 8h5z"
                className="fill-blue-600 dark:fill-blue-400"
              />
              <circle
                cx="12"
                cy="15.5"
                r="7.5"
                className={`fill-current ${tier?.text ?? "text-gray-400"}`}
              />
              <circle
                cx="12"
                cy="15.5"
                r="4.5"
                className="fill-white/50"
              />
            </svg>
            <span>
              <span className="sr-only">내 메달 </span>Lv. {level}
            </span>
          </button>
        )}
        <Link
          href="/settings"
          className={`${HEADER_LINK} text-gray-600 underline dark:text-gray-400`}
        >
          설정
        </Link>
      </div>
      {open && total !== undefined && (
        <MedalSheet total={total} onClose={() => setOpen(false)} />
      )}
    </header>
  );
}
