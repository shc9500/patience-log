import { useId } from "react";
import { InGlyphShape } from "../in-glyph";
import { Modal } from "../modal";
import { levelOf, MEDALS, nextMedal, TIERS, type Tier } from "./data";
import { Medal } from "./medal";

// 모은 메달과 앞으로 받을 메달을 모두 보여 준다.
export function MedalSheet({
  total,
  onClose,
}: {
  total: number;
  onClose: () => void;
}) {
  const shapeId = useId();
  const next = nextMedal(total);

  return (
    <Modal title="내 메달" busy={false} onClose={onClose} sheet closeButton>
      <InGlyphShape id={shapeId} />
      <div className="flex flex-col gap-2 rounded-xl bg-gray-100 p-4 dark:bg-gray-800">
        <p className="flex items-baseline justify-between gap-2">
          <span className="text-2xl font-bold">Lv. {levelOf(total)}</span>
          <span className="text-sm text-gray-600 dark:text-gray-300">
            메달 {levelOf(total)}개 / {MEDALS.length}개
          </span>
        </p>
        {next ? (
          <>
            <p>
              다음 메달 “{next.name}”까지{" "}
              <strong>{next.goal - total}번</strong> 남았어요
            </p>
            <div
              aria-hidden="true"
              className="h-3 overflow-hidden rounded-full bg-gray-300 dark:bg-gray-600"
            >
              <div
                className="h-full rounded-full bg-blue-600 dark:bg-blue-400"
                style={{ width: `${(total / next.goal) * 100}%` }}
              />
            </div>
            <p className="text-right text-sm text-gray-600 tabular-nums dark:text-gray-300">
              {total}번 / {next.goal}번
            </p>
          </>
        ) : (
          <p>메달을 모두 모았어요. 너 정말 대단해!</p>
        )}
      </div>

      {(Object.keys(TIERS) as Tier[]).map((tier) => (
        <section key={tier} className="flex flex-col gap-3">
          <h3 className="font-bold">{TIERS[tier].name}</h3>
          <ul className="grid grid-cols-4 gap-x-2 gap-y-4">
            {MEDALS.filter((medal) => medal.tier === tier).map((medal) => {
              const locked = medal.goal > total;
              return (
                <li
                  key={medal.goal}
                  className="flex flex-col items-center gap-2 text-center text-xs"
                >
                  <Medal medal={medal} shapeId={shapeId} locked={locked} />
                  <span
                    className={
                      locked ? "text-gray-600 dark:text-gray-400" : "font-bold"
                    }
                  >
                    {medal.name}
                    <span className="sr-only">
                      {locked ? " (아직 받지 못함)" : " (받음)"}
                    </span>
                  </span>
                  {medal === next && (
                    <span className="-mt-1 rounded-full bg-blue-600 px-2 py-0.5 font-bold text-white">
                      다음 목표
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </Modal>
  );
}
