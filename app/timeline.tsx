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

// 카드 맨 아래를 나란히 채우는 버튼
const CARD_BUTTON =
  "min-h-10 flex-1 cursor-pointer rounded-lg bg-gray-100 px-3 text-sm outline-blue-600 hover:bg-gray-200 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-300 aria-disabled:cursor-default aria-disabled:bg-gray-100 aria-disabled:text-gray-400 dark:bg-gray-800 dark:hover:bg-gray-700 dark:active:bg-gray-600 dark:aria-disabled:bg-gray-800 dark:aria-disabled:text-gray-500";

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

// 날짜별로 참은 기록을 보여 준다. 기록 하나가 카드 하나다. 왼쪽에 忍을 크게, 오른쪽에 메모와 시각, 맨 아래에 버튼을 둔다.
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
  // 방금 남긴 기록. 아래에서 메모를 적는 동안에는 카드에 버튼을 붙이지 않는다.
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
            <h2 className="flex items-baseline justify-between gap-2 font-bold">
              <span>
                {date} · {entries.length}번
              </span>
              {dayName && <span>{dayName}</span>}
            </h2>
            <ul className="flex flex-col gap-3">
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
                    className={CARD_BUTTON}
                  >
                    {label}
                    <span className="sr-only">
                      {" "}
                      ({date} {time} {about})
                    </span>
                  </button>
                );
                return (
                  <li
                    key={id}
                    data-record
                    className="flex flex-col gap-3 rounded-xl border border-gray-300 p-4 dark:border-gray-700"
                  >
                    <div className="flex gap-4">
                      <InGlyph
                        shapeId={shapeId}
                        className="size-16 shrink-0 text-blue-600 dark:text-blue-400"
                      />
                      <div className="flex min-w-0 flex-1 flex-col justify-between gap-1">
                        {memo ? (
                          <p className="whitespace-pre-line [overflow-wrap:anywhere]">
                            {memo}
                          </p>
                        ) : (
                          <p className="text-gray-600 dark:text-gray-400">
                            작성된 메모가 없어요
                          </p>
                        )}
                        <span className="text-right text-sm text-gray-600 tabular-nums dark:text-gray-400">
                          {time}
                        </span>
                      </div>
                    </div>
                    {id !== lockedId && (
                      <div className="flex gap-2">
                        {memo
                          ? button("수정", "기록의 메모", onEdit)
                          : button("메모 추가", "기록", onEdit)}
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
