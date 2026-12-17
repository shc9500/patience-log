import { groupByDay, timeOf, type Entry } from "@/lib/records";

const ROW_BUTTON =
  "min-h-8 cursor-pointer rounded px-2 text-sm text-gray-600 underline outline-blue-600 hover:bg-gray-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/40 aria-disabled:cursor-default aria-disabled:bg-transparent aria-disabled:text-gray-400 dark:text-gray-400 dark:aria-disabled:text-gray-600";

// 날짜별로 참은 기록을 보여 준다. 기록 하나가 한 줄이다.
export function Timeline({
  entries,
  lockedId,
  disabled,
  onEdit,
  onDelete,
}: {
  entries: Entry[];
  // 방금 남긴 기록. 아래 메모 칸에서 "완료"나 "취소"로 다루므로 줄에는 버튼을 붙이지 않는다.
  lockedId?: number;
  // 저장하거나 지우는 중이면 누를 수 없다.
  disabled: boolean;
  onEdit: (entry: Entry) => void;
  onDelete: (entry: Entry) => void;
}) {
  return groupByDay(entries).map(({ date, entries }) => (
    <section key={date} className="flex flex-col gap-2">
      <h2 className="font-bold">
        {date} · {entries.length}번
      </h2>
      <ul className="flex flex-col gap-2">
        {entries.map((entry) => {
          const { id, memo, created_at } = entry;
          const time = timeOf(created_at);
          return (
            <li key={id} className="flex flex-wrap items-baseline gap-x-3">
              <span
                aria-hidden="true"
                data-cell
                className="mt-1 size-4 shrink-0 self-start rounded-sm bg-blue-600"
              />
              <span className="shrink-0 text-sm leading-6 text-gray-600 tabular-nums dark:text-gray-400">
                {time}
              </span>
              {memo && (
                <span className="min-w-32 flex-1 [overflow-wrap:anywhere]">
                  {memo}
                </span>
              )}
              {id !== lockedId && (
                <span className="ml-auto flex shrink-0 gap-1">
                  <button
                    type="button"
                    aria-disabled={disabled}
                    onClick={() => disabled || onEdit(entry)}
                    className={ROW_BUTTON}
                  >
                    수정<span className="sr-only"> ({date} {time} 기록의 메모)</span>
                  </button>
                  <button
                    type="button"
                    aria-disabled={disabled}
                    onClick={() => disabled || onDelete(entry)}
                    className={ROW_BUTTON}
                  >
                    삭제<span className="sr-only"> ({date} {time} 기록)</span>
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  ));
}
