import { redirect } from "next/navigation";
import { loadEntries, todayInKorea } from "@/lib/records";
import { createClient } from "@/lib/supabase/server";
import { Header } from "./header";
import { RecordPanel } from "./record-panel";
import { RetryButton } from "./retry-button";

export function Records() {
  // 다시 시도가 성공해 버튼이 사라지면 키보드 위치를 이 영역으로 옮긴다(retry-button.tsx).
  return (
    <div
      data-records
      tabIndex={-1}
      className="flex w-full flex-1 flex-col outline-none"
    >
      <Content />
    </div>
  );
}

async function Content() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) redirect("/login");

  const entries = await loadEntries(supabase);
  if (!entries) {
    return (
      <div className="flex flex-col gap-6">
        <Header />
        <div role="alert" className="flex flex-col items-start gap-3">
          <p>기록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>
          <RetryButton />
        </div>
      </div>
    );
  }

  return (
    // 사람이 바뀌면 이전 사람의 기록이 남지 않게 새로 그린다.
    <RecordPanel
      key={data.claims.sub}
      userId={data.claims.sub}
      serverEntries={entries}
      serverToday={todayInKorea()}
      loadId={crypto.randomUUID()}
    />
  );
}
