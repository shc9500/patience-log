"use client";

import HanziWriter from "hanzi-writer";
import { useEffect, useRef, useState } from "react";
import data from "@/lib/hanzi/in.json";
import { MAIN_BUTTON, Modal } from "./modal";

const SIZE = 280;
const PADDING = 16;
const TOTAL = data.strokes.length;
// 충동을 막 넘긴 때라 어렵지 않아야 한다. 대충 그어도 맞은 것으로 보고, 세 번째에는 그냥 넘어간다.
const LENIENCY = 1.5;
const PASS_AFTER_MISSES = 3;

const { transform } = HanziWriter.getScalingTransform(SIZE, SIZE, PADDING);

// 지금 그을 획의 시작점과 길을 보여 준다. 한자를 몰라도 따라 그릴 수 있다.
function Guide({ stroke }: { stroke: number }) {
  const path = data.medians[stroke];
  const [x, y] = path[0];
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${SIZE} ${SIZE}`}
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
export function TraceDialog({ onDone }: { onDone: () => void }) {
  const boardRef = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState(0);
  // 화면을 떠났다 돌아오면 다시 만들어진다. 그때 그리던 획부터 잇는다.
  const drawnRef = useRef(0);
  const complete = drawn === TOTAL;

  useEffect(() => {
    const board = boardRef.current;
    if (!board || drawnRef.current === TOTAL) return;

    const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const blue = dark ? "#60a5fa" : "#2563eb";
    const writer = HanziWriter.create(board, "忍", {
      charDataLoader: () => data,
      width: SIZE,
      height: SIZE,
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
  }, []);

  return (
    <Modal
      title={complete ? "오늘도 잘 참았어요" : "참을 인(忍)을 따라 그려 보세요"}
      busy={false}
      onClose={onDone}
      sheet
    >
      <p role="status" className="min-h-12 text-gray-600 dark:text-gray-400">
        {complete
          ? "참을 인을 다 그렸어요. 기록도 남겨 뒀어요."
          : `기록은 남겼어요. 파란 점에서 시작해 점선을 따라 그어 주세요. (${drawn}/${TOTAL}획)`}
      </p>
      <div
        className="relative mx-auto touch-none select-none"
        style={{ width: SIZE, height: SIZE }}
      >
        <div
          ref={boardRef}
          data-board
          className={`size-full rounded-lg ring-1 ring-gray-300 dark:ring-gray-700 ${complete ? "" : "cursor-crosshair"}`}
        />
        {!complete && <Guide stroke={drawn} />}
      </div>
      <button
        type="button"
        data-first-focus
        onClick={onDone}
        className={MAIN_BUTTON}
      >
        {complete ? "다음" : "넘기기"}
      </button>
    </Modal>
  );
}
