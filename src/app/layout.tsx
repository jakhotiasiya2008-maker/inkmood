import type { Metadata } from "next";
import {
  Caveat,
  Cormorant_Garamond,
  EB_Garamond,
  Fraunces,
  Inter,
  Lora,
  Oswald,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Source_Sans_3,
} from "next/font/google";
import "./globals.css";
import { BRAND_NAME } from "@/lib/brand";
import { InkmoodProvider } from "@/components/InkmoodProvider";
import { AppShell } from "@/components/AppShell";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans-body",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const caveat = Caveat({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-handwritten",
  display: "swap",
});

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-condensed",
  display: "swap",
});

const ebGaramond = EB_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-eb-garamond",
  display: "swap",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${BRAND_NAME} — Mood boards & discussions for book lovers`,
  description:
    "Pick your current read, craft a mood board for it, share it with fellow readers, and discuss every chapter without spoilers.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-mode="cream"
      className={`${fraunces.variable} ${cormorant.variable} ${ebGaramond.variable} ${oswald.variable} ${caveat.variable} ${playfair.variable} ${lora.variable} ${plusJakarta.variable} ${inter.variable} ${sourceSans.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen antialiased">
        <InkmoodProvider>
          <AppShell>{children}</AppShell>
        </InkmoodProvider>
      </body>
    </html>
  );
}
