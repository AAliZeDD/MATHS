import type { Metadata } from "next";
import { Inter, Noto_Sans_Arabic, Space_Grotesk } from "next/font/google";
import { themeInitScript } from "@/lib/theme";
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // La langue et le sens (dir) seront gérés par next-intl à l'étape 2.
    <html
      lang="fr"
      dir="ltr"
      suppressHydrationWarning
      className={`${inter.variable} ${spaceGrotesk.variable} ${notoArabic.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full bg-bg font-sans text-text">{children}</body>
    </html>
  );
}
