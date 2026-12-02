import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Header } from "@/components/Header";
import { ChatFAB } from "@/components/ChatFAB";
import { AnalyticsProvider } from "@/components/AnalyticsProvider";
import { AccountHydrator } from "@/components/AccountHydrator";
import "@/styles/globals.css";

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const DESCRIPTION =
  "Know what you can spend each week until payday. A payday budget with a health score and an AI that explains your numbers. Free, open source, no bank link.";

export const metadata: Metadata = {
  // Needed so the share image (app/opengraph-image.tsx) gets a full URL.
  metadataBase: new URL("https://myfinancevitals.app"),
  title: "Vitals — Payday Budget",
  description: DESCRIPTION,
  openGraph: {
    title: "Vitals — Payday Budget",
    description: DESCRIPTION,
    url: "https://myfinancevitals.app",
    siteName: "Vitals",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${sans.variable} font-sans min-h-screen`}>
        <AnalyticsProvider />
        <AccountHydrator />
        <Header />
        <main>{children}</main>
        <ChatFAB />
      </body>
    </html>
  );
}
