"use client";

import HanziWriter from "hanzi-writer";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import data from "@/lib/hanzi/in.json";
import { isDark } from "@/lib/theme";
import { Cheer } from "./cheer";
import { MAIN_BUTTON, Modal } from "./modal";

const PADDING = 16;
// 그리는 칸의 크기. 작은 폰에서도 "넘기기"까지 스크롤 없이 보이게 화면 높이에 맞춘다.
const boardSize = () => Math.max(180, Math.min(280, window.innerHeight - 400));
const TOTAL = data.strokes.length;
// 충동을 막 넘긴 때라 어렵지 않아야 한다. 대충 그어도 맞은 것으로 보고, 세 번째에는 그냥 넘어간다.
const LENIENCY = 1.5;
const PASS_AFTER_MISSES = 3;
// 다 그리면 현인들이 함께 응원하는 것을 보여 준 뒤 넘어간다.
const SHOW_MS = 2200;

// 지금 그을 획의 시작점과 길을 보여 준다. 한자를 몰라도 따라 그릴 수 있다.
function Guide({ stroke, size }: { stroke: number; size: number }) {
  const { transform } = HanziWriter.getScalingTransform(size, size, PADDING);
  const path = data.medians[stroke];
  const [x, y] = path[0];
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${size} ${size}`}
      className="pointer-events-none absolute inset-0 size-full text-blue-600 dark:text-blue-400"
    >
      <g transform={transform}>
        <polyline
          points={path.map((point) => point.join(",")).join(" ")}
          className="fill-none stroke-current"
          strokeWidth={10}
          strokeDasharray="4 26"
          strokeLinecap="round"
        />
        <circle
          cx={x}
          cy={y}
          r={34}
          className="animate-pulse fill-current motion-reduce:animate-none"
        />
      </g>
    </svg>
  );
}

// "참았다"를 남긴 뒤 참을 인(忍)을 한 획씩 따라 그린다. 기록은 이미 저장돼 있어 언제든 넘길 수 있다.
// 다 그리면 저절로 넘어간다.
export function TraceDialog({
  onDone,
  onSkip,
}: {
  onDone: () => void;
  onSkip: () => void;
}) {
  const boardRef = useRef<HTMLDivElement>(null);
  const [size] = useState(boardSize);
  const [drawn, setDrawn] = useState(0);
  // 화면을 떠났다 돌아오면 다시 만들어진다. 그때 그리던 획부터 잇는다.
  const drawnRef = useRef(0);
  const complete = drawn === TOTAL;

  useEffect(() => {
    const board = boardRef.current;
    if (!board || drawnRef.current === TOTAL) return;

    const dark = isDark();
    const blue = dark ? "#60a5fa" : "#2563eb";
    const writer = HanziWriter.create(board, "忍", {
      charDataLoader: () => data,
      width: size,
      height: size,
      padding: PADDING,
      showCharacter: false,
      strokeColor: blue,
      outlineColor: dark ? "#404040" : "#e5e7eb",
      highlightColor: "#93c5fd",
      drawingColor: dark ? "#ededed" : "#171717",
      drawingWidth: 36,
      strokeFadeDuration: 200,
    });
    void writer.quiz({
      quizStartStrokeNum: drawnRef.current,
      leniency: LENIENCY,
      showHintAfterMisses: 1,
      markStrokeCorrectAfterMisses: PASS_AFTER_MISSES,
      onCorrectStroke: ({ strokeNum }) => {
        drawnRef.current = strokeNum + 1;
        setDrawn(strokeNum + 1);
      },
    });

    return () => {
      writer.cancelQuiz();
      board.replaceChildren();
    };
  }, [size]);

  const finish = useEffectEvent(onDone);
  useEffect(() => {
    if (!complete) return;
    const timer = setTimeout(() => finish(), SHOW_MS);
    return () => clearTimeout(timer);
  }, [complete]);

  return (
    <Modal
      title="참을 인(忍)을 따라 그려 보세요"
      busy={false}
      onClose={onSkip}
      sheet
      top={<Cheer drawn={drawn} />}
    >
      <p role="status" className="min-h-10 text-sm text-gray-600 dark:text-gray-400">
        {complete
          ? "참을 인을 다 그렸어요. 너 정말 대단해!"
          : `기록은 남겼어요. 파란 점에서 시작해 점선을 따라 그어 주세요. (${drawn}/${TOTAL}획)`}
      </p>
      <div
        className="relative mx-auto touch-none select-none"
        style={{ width: size, height: size }}
      >
        <div
          ref={boardRef}
          data-board
          className={`size-full rounded-lg ring-1 ring-gray-300 dark:ring-gray-700 ${complete ? "" : "cursor-crosshair"}`}
        />
        {!complete && <Guide stroke={drawn} size={size} />}
      </div>
      <button
        type="button"
        data-first-focus
        onClick={onSkip}
        className={MAIN_BUTTON}
      >
        넘기기
      </button>
    </Modal>
  );
}
