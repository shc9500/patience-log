import { InGlyph } from "../in-glyph";
import { TIERS, type MedalInfo } from "./data";

// 忍이 새겨진 메달. 아래 띠에 받는 횟수를 적는다. 아직 받지 못했으면 회색이다.
export function Medal({
  medal,
  shapeId,
  locked = false,
  large = false,
}: {
  medal: MedalInfo;
  // InGlyphShape에 준 id
  shapeId: string;
  locked?: boolean;
  large?: boolean;
}) {
  const { ring, ribbon } = TIERS[medal.tier];
  return (
    <span className={`relative block ${large ? "size-36" : "size-16"}`}>
      <span
        className={`flex size-full items-center justify-center rounded-full ${large ? "border-8 shadow-xl" : "border-4"} ${
          locked
            ? "border-gray-300 bg-gray-100 text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-600"
            : `${ring} bg-blue-600 text-white`
        }`}
      >
        <InGlyph shapeId={shapeId} className={large ? "size-20" : "size-9"} />
      </span>
      <span
        className={`absolute left-1/2 -translate-x-1/2 rounded-full font-bold whitespace-nowrap ${
          large ? "-bottom-3 px-4 py-1 text-lg shadow" : "-bottom-1 px-2 text-xs"
        } ${
          locked
            ? "bg-gray-300 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
            : `${ribbon} text-gray-900`
        }`}
      >
        {medal.goal}번
      </span>
    </span>
  );
}
