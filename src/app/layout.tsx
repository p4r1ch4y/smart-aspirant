import type { Metadata, Viewport } from "next";
import { Public_Sans } from "next/font/google";
import "./globals.css";
import InstallPrompt from "@/components/InstallPrompt";
import { Analytics } from "@vercel/analytics/next";
import { THEME_BOOT_SCRIPT } from "@/design-kit/theme/themeCore";
import { ToastProvider } from "@/design-kit/ui/Toast";

const publicSans = Public_Sans({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Smart Aspirant",
  description: "A study planner and tracker for government exam aspirants. Your data stays on your device.",
  manifest: "/manifest.json",
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7f8" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1720" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body
        className={`${publicSans.variable} font-display antialiased bg-bg text-text min-h-dvh`}
      >
        <ToastProvider>{children}</ToastProvider>
        <InstallPrompt />
        <Analytics />
      </body>
    </html>
  );
}
