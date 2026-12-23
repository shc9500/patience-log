// 폰 홈 화면에 추가하는 방법. 이름과 아이콘, 여는 방법은 app/manifest.ts에 있다.
export function InstallGuide() {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-bold">앱처럼 사용하려면</h2>
      <p>
        폰 홈 화면에 추가하면 아이콘을 눌러 바로 열 수 있어요. 주소창 없이
        앱처럼 열려요.
      </p>
      <dl className="flex flex-col gap-2">
        <div>
          <dt className="font-bold">아이폰 (Safari)</dt>
          <dd>공유 버튼을 누르고 “홈 화면에 추가”를 선택해 주세요.</dd>
        </div>
        <div>
          <dt className="font-bold">안드로이드 (Chrome)</dt>
          <dd>
            오른쪽 위 점 세 개를 누르고 “홈 화면에 추가”를 선택해 주세요.
            “설치”가 보이면 “설치”를 눌러 주세요.
          </dd>
        </div>
      </dl>
      <p className="text-sm text-gray-600 dark:text-gray-400">
        추가한 뒤 처음 열 때 로그인을 다시 해야 할 수 있어요.
      </p>
    </section>
  );
}
