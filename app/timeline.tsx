import { useEffect, useId, useState } from "react";
import {
  dayNameOf,
  groupByDay,
  msToMidnight,
  timeOf,
  todayInKorea,
  type Entry,
} from "@/lib/records";
import { InGlyph, InGlyphShape } from "./in-glyph";

const ROW_BUTTON =
  "min-h-8 cursor-pointer rounded px-2 text-sm text-gray-600 underline outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40 aria-disabled:cursor-default aria-disabled:bg-transparent aria-disabled:text-gray-400 dark:text-gray-400 dark:aria-disabled:text-gray-600";

// 앱을 켜 둔 채 자정이 지나도 "오늘"이 맞게 바뀐다.
function useToday(serverToday: string) {
  const [today, setToday] = useState(serverToday);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      clearTimeout(timer);
      setToday(todayInKorea());
      timer = setTimeout(update, msToMidnight());
    };
    // 화면을 꺼 두면 타이머가 늦어질 수 있어, 돌아올 때도 확인한다.
    const onReturn = () => {
      if (document.visibilityState === "visible") update();
    };
    timer = setTimeout(update);
    document.addEventListener("visibilitychange", onReturn);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onReturn);
    };
  }, []);

  return today;
}

// 날짜별로 참은 기록을 보여 준다. 기록마다 忍과 시각이 먼저, 그 아래에 메모가 온다.
export function Timeline({
  entries,
  serverToday,
  lockedId,
  disabled,
  onEdit,
  onDelete,
}: {
  entries: Entry[];
  serverToday: string;
  // 방금 남긴 기록. 아래 메모 칸에서 "완료"나 "취소"로 다루므로 줄에는 버튼을 붙이지 않는다.
  lockedId?: number;
  // 저장하거나 지우는 중이면 누를 수 없다.
  disabled: boolean;
  onEdit: (entry: Entry) => void;
  onDelete: (entry: Entry) => void;
}) {
  const today = useToday(serverToday);
  const shapeId = useId();

  return (
    <>
      <InGlyphShape id={shapeId} />
      {groupByDay(entries).map(({ date, entries }) => {
        const dayName = dayNameOf(date, today);
        return (
          <section key={date} className="flex flex-col gap-3">
            <h2 className="font-bold">
              {dayName && `${dayName} · `}
              {date} · {entries.length}번
            </h2>
            <ul className="flex flex-col gap-4">
              {entries.map((entry) => {
                const { id, memo, created_at } = entry;
                const time = timeOf(created_at);
                const button = (
                  label: string,
                  about: string,
                  onPress: (entry: Entry) => void,
                ) => (
                  <button
                    type="button"
                    aria-disabled={disabled}
                    onClick={() => disabled || onPress(entry)}
                    className={ROW_BUTTON}
                  >
                    {label}
                    <span className="sr-only">
                      {" "}
                      ({date} {time} {about})
                    </span>
                  </button>
                );
                return (
                  <li key={id} data-record className="flex flex-col gap-1">
                    <div className="flex min-h-8 items-center gap-2">
                      <InGlyph
                        shapeId={shapeId}
                        className="size-8 shrink-0 text-blue-600 dark:text-blue-400"
                      />
                      <span className="text-lg font-bold tabular-nums">
                        {time}
                      </span>
                      {!memo && id !== lockedId && (
                        <span className="ml-auto flex shrink-0 gap-1">
                          {button("메모 추가", "기록", onEdit)}
                          {button("삭제", "기록", onDelete)}
                        </span>
                      )}
                    </div>
                    {memo && (
                      <p className="whitespace-pre-line [overflow-wrap:anywhere]">
                        {memo}
                      </p>
                    )}
                    {memo && id !== lockedId && (
                      <div className="flex justify-end gap-1">
                        {button("수정", "기록의 메모", onEdit)}
                        {button("삭제", "기록", onDelete)}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}
