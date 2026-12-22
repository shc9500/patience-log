import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { StatusBarColor, ThemeScript } from "./theme";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "오잘참 : 오늘도 잘 참았다",
  description: "참아 낸 순간을 남기고 다시 꺼내 봐요",
  // 아이폰 홈 화면에 추가할 때의 이름
  appleWebApp: { title: "오잘참" },
};

// 폰 맨 위 상태 표시줄을 화면 배경과 같은 색으로 맞춘다(globals.css의 --background).
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      // 아래 스크립트가 React보다 먼저 data-theme을 붙인다.
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-full flex flex-col">
        <StatusBarColor />
        {children}
      </body>
    </html>
  );
}
