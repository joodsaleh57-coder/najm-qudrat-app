import type { Metadata } from "next";
import { Inter, Noto_Sans_Arabic } from "next/font/google";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoArabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  variable: "--font-noto-arabic",
  display: "swap",
});

export const metadata: Metadata = {
  title: "نجم - منصة التحضير لاختبار القدرات",
  description:
    "منصة تعليمية ذكية للتحضير لاختبار القدرات العامة بمحرك تعلم تكيفي مدعوم بالذكاء الاصطناعي",
  keywords: ["قدرات", "اختبار القدرات", "تحضير", "تعليم", "Qudrat", "SAT"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" className={`${inter.variable} ${notoArabic.variable}`}>
      <body className="flex min-h-screen flex-col font-arabic">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
