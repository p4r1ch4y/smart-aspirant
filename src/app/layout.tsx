import type { Metadata } from "next";
import { Public_Sans } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import InstallPrompt from "@/components/InstallPrompt";
import { Analytics } from "@vercel/analytics/next";

const publicSans = Public_Sans({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "UPSC Aspirant Dashboard",
  description: "Building tommorrows smart officers. A comprehensive learning companion for UPSC aspirants",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body
        className={`${publicSans.variable} font-display antialiased bg-background-light dark:bg-background-dark text-gray-900 dark:text-white h-screen flex overflow-hidden`}
      >
        {children}
        <InstallPrompt />
        <Analytics />
        <Script src="https://cdn.ux4g.gov.in/tools/accessibility-widget.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
