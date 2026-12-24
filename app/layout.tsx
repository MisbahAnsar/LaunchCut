import type { Metadata, Viewport } from "next";
import { Instrument_Serif, JetBrains_Mono, Outfit } from "next/font/google";
import ConvexClientProvider from "@/components/ConvexClientProvider";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://launchcut-ashy.vercel.app"),
  title: "LaunchCut — paste a link, get a launch video",
  description:
    "Paste a product URL or GitHub repo and get a three-scene launch video with a storyboard, an upfront cost estimate, and voiceover.",
  openGraph: {
    title: "LaunchCut — paste a link, get a launch video",
    description:
      "Three scenes, priced before anything runs, with voiceover. Built on Convex, Firecrawl and Hedra.",
    images: ["/demo/hero-montage.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#f9f7f1",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body
        className={`${outfit.variable} ${instrument.variable} ${mono.variable} font-sans`}
      >
        <ConvexClientProvider>{children}</ConvexClientProvider>
      </body>
    </html>
  );
}
