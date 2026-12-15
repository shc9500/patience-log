import { createClient } from "@/lib/supabase/server";
import { RetryButton } from "./retry-button";

// 이 시간 안에 답이 없으면 기다리지 않고 실패로 보여 준다.
const TIMEOUT_MS = 5000;

export function Records() {
  // 다시 시도가 성공해 버튼이 사라지면 키보드 위치를 이 영역으로 옮긴다(retry-button.tsx).
  return (
    <div data-records tabIndex={-1} className="outline-none">
      <Content />
    </div>
  );
}

async function Content() {
  const supabase = await createClient();
  // 누구의 기록인지는 DB 권한(RLS)이 거른다. 로그인한 사람의 기록만 세어진다.
  const { count, error } = await supabase
    .from("records")
    .select("*", { count: "exact", head: true })
    .abortSignal(AbortSignal.timeout(TIMEOUT_MS));

  // 오류 없이 개수만 비어 오는 실패도 있다. 이때 "0번"으로 보여 주면 기록이 사라진 것처럼 보인다.
  if (error || count === null) {
    console.error("기록 수를 불러오지 못함", error);
    return (
      <div role="alert" className="flex flex-col items-start gap-3">
        <p>기록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>
        <RetryButton />
      </div>
    );
  }

  if (count === 0) {
    return <p>아직 기록이 없어요. 참아 낸 순간을 첫 기록으로 남겨 보세요.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-2xl font-bold">지금까지 {count}번 참았어요</p>
      {/* 칸은 횟수를 눈으로 보여 주는 그림이라, 화면 낭독기는 위 문장만 읽는다. */}
      <div aria-hidden="true" className="flex flex-wrap gap-1">
        {Array.from({ length: count }, (_, i) => (
          <span key={i} data-cell className="size-5 rounded-sm bg-blue-600" />
        ))}
      </div>
    </div>
  );
}
