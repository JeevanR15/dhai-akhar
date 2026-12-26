import type { Metadata, Viewport } from "next";
import {
  Anek_Bangla, Anek_Devanagari, Anek_Gujarati, Anek_Gurmukhi, Anek_Kannada, Anek_Latin, Anek_Malayalam,
  Anek_Odia, Anek_Tamil, Anek_Telugu, Jersey_10, Kalam, Spline_Sans_Mono,
} from "next/font/google";
import "./globals.css";

// Anek prints the real letters in every script. Kalam is the handwriting. Jersey 10 is the pixel type.
// Only the first screen's fonts are preloaded. The browser fetches the others when it needs them.
const latin = Anek_Latin({ subsets: ["latin"], variable: "--latin" });
const telu = Anek_Telugu({ subsets: ["telugu"], variable: "--telu", adjustFontFallback: false });
const hand = Kalam({ weight: "400", subsets: ["latin"], variable: "--hand" });
const pixel = Jersey_10({ weight: "400", subsets: ["latin"], variable: "--pixel" });
const mono = Spline_Sans_Mono({ subsets: ["latin"], variable: "--mono" });
const deva = Anek_Devanagari({ preload: false, variable: "--deva", adjustFontFallback: false });
const beng = Anek_Bangla({ preload: false, variable: "--beng", adjustFontFallback: false });
const gujr = Anek_Gujarati({ preload: false, variable: "--gujr", adjustFontFallback: false });
const guru = Anek_Gurmukhi({ preload: false, variable: "--guru", adjustFontFallback: false });
const orya = Anek_Odia({ preload: false, variable: "--orya", adjustFontFallback: false });
const taml = Anek_Tamil({ preload: false, variable: "--taml", adjustFontFallback: false });
const knda = Anek_Kannada({ preload: false, variable: "--knda", adjustFontFallback: false });
const mlym = Anek_Malayalam({ preload: false, variable: "--mlym", adjustFontFallback: false });
const fonts = [latin, telu, hand, pixel, mono, deva, beng, gujr, guru, orya, taml, knda, mlym].map((f) => f.variable).join(" ");

export const metadata: Metadata = {
  title: "Dhai Akhar",
  description: "Learn to read the language you already speak, a few letters at a time.",
};

export const viewport: Viewport = { themeColor: "#f2c641" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fonts}>
      <body>{children}</body>
    </html>
  );
}
