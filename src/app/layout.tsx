import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://govjobpulse-hk.vercel.app"),
  title: "💼 香港政府筍工實況通 · GovJobPulse HK",
  description:
    "公務員事務局官方實時政府職位空缺雷達：即時空缺總數、7 日內截止急單、平均月薪、學歷／部門／關鍵字篩選、截止倒數、部門招聘榜同薪金區間圖表，仲有 G.F. 340 申請指南同本機申請追蹤板。",
  applicationName: "GovJobPulse HK",
  authors: [{ name: "Jacky", url: "https://jackyson.great-site.net/" }],
  keywords: [
    "政府職位空缺",
    "公務員招聘",
    "香港政府工",
    "G.F. 340",
    "公務員事務局",
    "NCSC",
    "非公務員合約",
    "政府筍工",
    "GovJobPulse HK",
    "Hong Kong government jobs",
    "civil service vacancies",
    "open data",
  ],
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }] },
  openGraph: {
    title: "💼 香港政府筍工實況通 · GovJobPulse HK",
    description:
      "公務員事務局官方實時空缺雷達：學歷／薪金篩選、截止倒數、部門榜同薪金分佈圖，加 G.F. 340 申請指南。",
    type: "website",
    locale: "zh_HK",
    siteName: "GovJobPulse HK",
  },
  twitter: {
    card: "summary_large_image",
    title: "💼 香港政府筍工實況通 · GovJobPulse HK",
    description: "官方實時政府職位空缺 × 學歷薪金篩選 × G.F. 340 申請追蹤。",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-HK">
      <body className="min-h-screen font-sans antialiased text-ink-900">{children}</body>
    </html>
  );
}
