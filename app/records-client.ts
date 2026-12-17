import type {
  AddResult,
  CancelResult,
  CountResult,
  MemoResult,
} from "./api/records/route";
import { isOffline } from "./is-offline";

// 이 시간 안에 답이 없으면 요청을 끊고 안내한다.
const TIMEOUT_MS = 15000;

type Unsent = { status: "offline" } | { status: "logged-out" };

// 서버 액션은 요청을 한 줄로 세워, 하나가 멈추면 그동안 누른 것이 나중에 한꺼번에 저장된다.
// 그래서 중간에 끊을 수 있는 fetch를 쓴다.
async function request<T>(
  url: string,
  options: RequestInit,
): Promise<T | { status: "unknown" } | { status: "logged-out" }> {
  try {
    const response = await fetch(url, {
      ...options,
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // 로그인하지 않은 요청은 로그인 화면으로 보내진다.
    if (response.type === "opaqueredirect") return { status: "logged-out" };
    return response.ok ? await response.json() : { status: "unknown" };
  } catch {
    return { status: "unknown" };
  }
}

async function change<T>(
  url: string,
  method: "POST" | "PATCH" | "DELETE",
  body?: object,
): Promise<T | { status: "unknown" } | Unsent> {
  // 보내기 전에 확인한다. 보낸 뒤에 끊기면 저장됐는지 알 수 없다.
  if (await isOffline()) return { status: "offline" };
  return request<T>(url, {
    method,
    headers: body && { "content-type": "application/json" },
    body: body && JSON.stringify(body),
    keepalive: true, // 누르자마자 앱을 닫아도 요청은 끝까지 보낸다
  });
}

export const countRecords = (userId: string) =>
  request<CountResult>(`/api/records?userId=${userId}`, { cache: "no-store" });

export const addRecord = (userId: string) =>
  change<AddResult>("/api/records", "POST", { userId });

export const saveMemo = (userId: string, id: number, memo: string | null) =>
  change<MemoResult>("/api/records", "PATCH", { userId, id, memo });

export const cancelRecord = (userId: string, id: number) =>
  change<CancelResult>(`/api/records?userId=${userId}&id=${id}`, "DELETE");
