// 누르면 그대로 메모가 되는 말. 유튜브, 야식, 쇼핑, 욱하는 마음처럼 누구나 겪는 작은 일로 고른다.
const EXAMPLES = [
  "영상 하나 더 보려다 껐어요",
  "야식 대신 물 한 잔 마셨어요",
  "쇼핑 앱을 열었다가 그냥 닫았어요",
  "욱하는 말을 한 번 삼켰어요",
];

// 기록이 없을 때, 아주 작은 일도 첫 기록이 된다는 것을 보여 준다.
export function FirstNudge({
  disabled,
  onPick,
}: {
  disabled: boolean;
  onPick: (memo: string) => void;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="font-bold">오늘 이런 적 있나요?</h2>
        <p className="text-gray-600 dark:text-gray-400">
          이 정도면 충분해요. 비슷한 일을 누르면 첫 기록이 돼요.
        </p>
      </div>
      <ul className="flex flex-col gap-2">
        {EXAMPLES.map((example) => (
          <li key={example}>
            <button
              type="button"
              aria-disabled={disabled}
              onClick={() => disabled || onPick(example)}
              className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-gray-300 px-4 py-2 text-left outline-blue-600 hover:bg-gray-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-gray-500/20 aria-disabled:cursor-default aria-disabled:bg-transparent aria-disabled:text-gray-500 dark:border-gray-700"
            >
              {example}
              <span
                aria-hidden="true"
                className="shrink-0 text-blue-600 dark:text-blue-400"
              >
                +
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="text-gray-600 dark:text-gray-400">
        다른 일이라면 아래 “참았다”를 눌러 주세요.
      </p>
    </section>
  );
}
