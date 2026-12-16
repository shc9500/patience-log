import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { RecordPanel } from "./record-panel";
import { RetryButton } from "./retry-button";

// 이 시간 안에 답이 없으면 기다리지 않고 실패로 보여 준다.
const TIMEOUT_MS = 5000;

export function Records() {
  // 다시 시도가 성공해 버튼이 사라지면 키보드 위치를 이 영역으로 옮긴다(retry-button.tsx).
  return (
    <div data-records tabIndex={-1} className="w-full outline-none">
      <Content />
    </div>
  );
}

async function Content() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) redirect("/login");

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

  return (
    // 사람이 바뀌면 이전 사람의 횟수가 남지 않게 새로 그린다.
    <RecordPanel
      key={data.claims.sub}
      userId={data.claims.sub}
      serverCount={count}
      loadId={crypto.randomUUID()}
    />
  );
}
