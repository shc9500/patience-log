import type { MetadataRoute } from "next";

// 폰 홈 화면에 추가했을 때의 이름, 아이콘, 여는 방법. standalone이면 주소창 없이 앱처럼 열린다.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "오잘참 : 오늘도 잘 참았다",
    short_name: "오잘참",
    description: "참아 낸 순간을 남기고 다시 꺼내 봐요",
    lang: "ko",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
