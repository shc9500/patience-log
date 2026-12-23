import data from "@/lib/hanzi/in.json";

// 글자 데이터는 가로 1024, 세로 -124~900이고 위로 갈수록 커진다. 화면에 맞게 뒤집는다.
const FLIP = "translate(0 900) scale(1 -1)";

// 참을 인(忍) 글자 모양. 기록마다 되풀이해 그리지 않게 한 번만 넣어 두고 InGlyph로 불러 쓴다.
// 글꼴로 쓰면 폰마다 모양이 달라져서 그림으로 그린다.
export function InGlyphShape({ id }: { id: string }) {
  return (
    <svg aria-hidden="true" className="absolute size-0">
      <symbol id={id} viewBox="0 0 1024 1024">
        <g transform={FLIP}>
          {data.strokes.map((stroke) => (
            <path key={stroke} d={stroke} />
          ))}
        </g>
      </symbol>
    </svg>
  );
}

export function InGlyph({
  shapeId,
  className = "",
}: {
  shapeId: string;
  className?: string;
}) {
  return (
    <svg aria-hidden="true" className={`fill-current ${className}`}>
      <use href={`#${shapeId}`} />
    </svg>
  );
}
