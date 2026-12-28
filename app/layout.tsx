import type { Metadata, Viewport } from "next";
import {
  Anek_Bangla, Anek_Devanagari, Anek_Gujarati, Anek_Gurmukhi, Anek_Kannada, Anek_Malayalam, Anek_Odia,
  Anek_Tamil, Anek_Telugu, Jersey_10, Patrick_Hand,
} from "next/font/google";
import "./globals.css";

// Patrick Hand is for everything in English. Anek prints the real letters in every script. Jersey 10 is the pixel type.
// Only the first screen's fonts are preloaded. The browser fetches the others when it needs them.
const telu = Anek_Telugu({ subsets: ["telugu"], variable: "--telu", adjustFontFallback: false });
const hand = Patrick_Hand({ weight: "400", subsets: ["latin"], variable: "--hand" });
const pixel = Jersey_10({ weight: "400", subsets: ["latin"], variable: "--pixel" });
const deva = Anek_Devanagari({ preload: false, variable: "--deva", adjustFontFallback: false });
const beng = Anek_Bangla({ preload: false, variable: "--beng", adjustFontFallback: false });
const gujr = Anek_Gujarati({ preload: false, variable: "--gujr", adjustFontFallback: false });
const guru = Anek_Gurmukhi({ preload: false, variable: "--guru", adjustFontFallback: false });
const orya = Anek_Odia({ preload: false, variable: "--orya", adjustFontFallback: false });
const taml = Anek_Tamil({ preload: false, variable: "--taml", adjustFontFallback: false });
const knda = Anek_Kannada({ preload: false, variable: "--knda", adjustFontFallback: false });
const mlym = Anek_Malayalam({ preload: false, variable: "--mlym", adjustFontFallback: false });
const fonts = [hand, telu, pixel, deva, beng, gujr, guru, orya, taml, knda, mlym].map((f) => f.variable).join(" ");

export const metadata: Metadata = {
  title: "Dhai Akhar",
  description: "Learn to read the language you already speak, a few letters at a time.",
};

export const viewport: Viewport = { themeColor: "#ede3c8" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fonts} suppressHydrationWarning>
      <body>
        {/* Someone who has been here before skips the first question. This hides it before the page is drawn. */}
        <script dangerouslySetInnerHTML={{ __html: 'try{if(localStorage.getItem("dhai-akhar"))document.documentElement.dataset.back=""}catch{}' }} />
        {children}
      </body>
    </html>
  );
}
