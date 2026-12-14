import type { Metadata, Viewport } from "next";
import { Noto_Serif_SC, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const serif = Noto_Serif_SC({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
  variable: "--font-serif",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "日记本",
  description:
    "一个纯粹的日记本：每天一页，日历翻页，待办随行。多账号隔离，支持 WebMCP 智能体调用。",
};

export const viewport: Viewport = {
  themeColor: "#f4eee2",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" className={`${serif.variable} ${mono.variable}`}>
      <body className="font-serif antialiased">{children}</body>
    </html>
  );
}
