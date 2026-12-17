// 이 시간 안에 답이 없으면 끊긴 것으로 본다.
const TIMEOUT_MS = 3000;

// 네트워크 장치가 바뀌면 인터넷이 되는데도 브라우저가 끊겼다고 알릴 때가 있다(크롬에서 확인).
// 그 말만 믿으면 기록을 남길 수 없으니, 서버에 닿는지 직접 확인한다.
export async function isOffline(): Promise<boolean> {
  if (navigator.onLine) return false;

  try {
    await fetch("/favicon.ico", {
      method: "HEAD",
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return false;
  } catch {
    return true;
  }
}
