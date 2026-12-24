import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { PwaRegister } from "@/components/pwa-register";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "QuestLog — Catatan Disiplin & Keuangan",
  description:
    "Catatan tugas harian, statistik progres, timer fokus, keuangan pribadi, dan daya tahan waktu hidup.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "QuestLog",
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${inter.variable} dark`}>
      <body className="min-h-screen bg-[var(--ground)] text-[var(--text)] antialiased">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
