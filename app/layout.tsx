import type { Metadata, Viewport } from "next";
import { Anek_Latin } from "next/font/google";
import "./globals.css";

const latin = Anek_Latin({ subsets: ["latin"], variable: "--font-latin" });

export const metadata: Metadata = {
  title: "Dhai Akhar",
  description: "Learn to read the language you already speak, a few letters at a time.",
};

export const viewport: Viewport = { themeColor: "#ffcb05" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={latin.variable}>
      <body>{children}</body>
    </html>
  );
}
