import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Suspense } from "react";

import { SessionHeader } from "@/components/SessionHeader";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FakeCheck",
  description: "Check a code in seconds. Know before you buy.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background font-sans text-ink antialiased">
        <Suspense
          fallback={<div className="h-16 border-b border-border bg-background/70" />}
        >
          <SessionHeader />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
