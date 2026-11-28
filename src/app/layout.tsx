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
  title: "QuestLog — Discipline Quest Tracker",
  description:
    "Multi-frequency discipline quest board, progress summary, and real-time focus timer.",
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
    <html lang="en" className={`${inter.variable} dark`}>
      <body className="min-h-screen bg-[var(--ground)] text-[var(--text)] antialiased">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
