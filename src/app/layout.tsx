import type { Metadata } from "next";
import { Inter, Noto_Sans_Arabic, Space_Grotesk } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import { directionOf, type Locale } from "@/i18n/config";
import { themeInitScript } from "@/lib/theme";
import "katex/dist/katex.min.css";
import "./globals.css";

// Interface
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Titres
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

// Texte arabe (interface et exercices en arabe)
const notoArabic = Noto_Sans_Arabic({
  variable: "--font-noto-arabic",
  subsets: ["arabic"],
});

export const metadata: Metadata = {
  title: "MathEssai",
  description: "Essayer avant de voir la solution.",
  robots: { index: false, follow: false }, // site privé
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Langue de l'interface (cookie "langue"), voir src/i18n/request.ts
  const locale = (await getLocale()) as Locale;

  return (
    <html
      lang={locale}
      dir={directionOf(locale)}
      suppressHydrationWarning
      className={`${inter.variable} ${spaceGrotesk.variable} ${notoArabic.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full bg-bg font-sans text-text">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
