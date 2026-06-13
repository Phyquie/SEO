import type { Metadata } from "next";
import { Space_Grotesk, Spline_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "@/app/providers";

const bodyFont = Spline_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap"
});

const displayFont = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap"
});

export const metadata: Metadata = {
  title: "SEO + Performance Auditor",
  description: "MVP auditor for SEO and web performance."
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={`${bodyFont.variable} ${displayFont.variable} min-h-screen bg-background text-foreground`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
