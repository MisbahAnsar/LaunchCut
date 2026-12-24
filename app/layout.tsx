import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter, Instrument_Serif } from "next/font/google";
import ConvexClientProvider from "@/components/ConvexClientProvider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const mono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://launchcut-ashy.vercel.app"),
  title: "LaunchCut — paste a link, get a launch video",
  description:
    "Paste a product URL or GitHub repo and get an editable three-scene launch storyboard with a voiced preview in the browser, rendered to MP4 by a built-in Playwright, ffmpeg and Kokoro TTS renderer.",
  openGraph: {
    title: "LaunchCut — paste a link, get a launch video",
    description:
      "Three scenes with voiceover, previewed in the browser. Built on Convex, Firecrawl and Sentry.",
    images: ["/demo/hero-montage.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body
        className={`${inter.variable} ${instrument.variable} ${mono.variable} font-sans`}
      >
        <ConvexClientProvider>{children}</ConvexClientProvider>
      </body>
    </html>
  );
}
