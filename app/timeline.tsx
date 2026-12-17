import { groupByDay, timeOf, type Entry } from "@/lib/records";

// 날짜별로 참은 기록을 보여 준다. 기록 하나가 한 줄이다.
export function Timeline({ entries }: { entries: Entry[] }) {
  return groupByDay(entries).map(({ date, entries }) => (
    <section key={date} className="flex flex-col gap-2">
      <h2 className="font-bold">
        {date} · {entries.length}번
      </h2>
      <ul className="flex flex-col gap-2">
        {entries.map(({ id, memo, created_at }) => (
          <li key={id} className="flex flex-wrap items-baseline gap-x-3">
            <span
              aria-hidden="true"
              data-cell
              className="mt-1 size-4 shrink-0 self-start rounded-sm bg-blue-600"
            />
            <span className="shrink-0 text-sm leading-6 text-gray-600 tabular-nums dark:text-gray-400">
              {timeOf(created_at)}
            </span>
            {memo && (
              <span className="min-w-32 flex-1 [overflow-wrap:anywhere]">
                {memo}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  ));
}
