import type { Metadata, Viewport } from "next";
import {
  Noto_Serif_Gujarati, Noto_Serif_Malayalam, Noto_Serif_Oriya, Tiro_Bangla, Tiro_Devanagari_Hindi,
  Tiro_Devanagari_Marathi, Tiro_Gurmukhi, Tiro_Kannada, Tiro_Tamil, Tiro_Telugu,
} from "next/font/google";
import "./globals.css";

// Book types. Only the first screen's fonts are preloaded. The browser fetches the others when it needs them.
const latin = Tiro_Devanagari_Hindi({ weight: "400", style: ["normal", "italic"], subsets: ["latin", "devanagari"], variable: "--latin" });
const telu = Tiro_Telugu({ weight: "400", subsets: ["telugu"], variable: "--telu" });
const mara = Tiro_Devanagari_Marathi({ weight: "400", preload: false, variable: "--mara", adjustFontFallback: false });
const beng = Tiro_Bangla({ weight: "400", preload: false, variable: "--beng", adjustFontFallback: false });
const gujr = Noto_Serif_Gujarati({ preload: false, variable: "--gujr", adjustFontFallback: false });
const guru = Tiro_Gurmukhi({ weight: "400", preload: false, variable: "--guru", adjustFontFallback: false });
const orya = Noto_Serif_Oriya({ preload: false, variable: "--orya", adjustFontFallback: false });
const taml = Tiro_Tamil({ weight: "400", preload: false, variable: "--taml", adjustFontFallback: false });
const knda = Tiro_Kannada({ weight: "400", preload: false, variable: "--knda", adjustFontFallback: false });
const mlym = Noto_Serif_Malayalam({ preload: false, variable: "--mlym", adjustFontFallback: false });
const fonts = [latin, telu, mara, beng, gujr, guru, orya, taml, knda, mlym].map((f) => f.variable).join(" ");

export const metadata: Metadata = {
  title: "Dhai Akhar",
  description: "Learn to read the language you already speak, a few letters at a time.",
};

export const viewport: Viewport = { themeColor: "#fbfbfa" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fonts}>
      <body>{children}</body>
    </html>
  );
}
