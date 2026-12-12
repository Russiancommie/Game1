import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Кремль:2K — Альфа 0.5.0.1 «Уран-1»",
  description: "Политическая стратегия с историческими событиями, нелинейными конфликтами, войнами и индикаторными альтернативными цепочками.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body className="min-h-screen bg-slate-900 text-slate-100 antialiased">{children}</body>
    </html>
  );
}
