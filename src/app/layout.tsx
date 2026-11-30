import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3001"),
  title: {
    default: "Webgiverse Drop — Téléchargez vos vidéos, éditez vos images | SaaS Webgiverse",
    template: "%s · Webgiverse Drop",
  },
  description:
    "Plateforme SaaS tout-en-un propulsée par Webgiverse : extracteur de vidéos/audios YouTube, TikTok (sans filigrane), Instagram, Facebook, X, Pinterest, Reddit + les 13 outils d'édition d'images (compresser, recadrer, convertir, filigrane, mèmes, etc.).",
  keywords: [
    "Webgiverse Drop",
    "téléchargeur vidéo",
    "TikTok sans filigrane",
    "outil image en ligne",
    "compresser image",
    "supprimer arrière-plan",
    "SaaS médias",
  ],
  authors: [{ name: "Webgiverse" }],
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
  openGraph: {
    title: "Webgiverse Drop — Suite Médias & Images",
    description:
      "Téléchargez vos vidéos et éditez vos images en un seul espace SaaS. Propulsé par l'agence Webgiverse.",
    siteName: "Webgiverse Drop",
    type: "website",
    images: ["/icon-512.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Webgiverse Drop",
    description: "Extracteur vidéo multi-réseaux + 13 outils d'édition d'images en ligne.",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8FAFC" },
    { media: "(prefers-color-scheme: dark)", color: "#090D16" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning data-scroll-behavior="smooth">
      <body
        suppressHydrationWarning
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          {children}
          <Toaster richColors position="top-right" closeButton />
        </ThemeProvider>
      </body>
    </html>
  );
}
