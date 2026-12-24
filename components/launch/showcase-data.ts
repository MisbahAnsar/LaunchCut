export type ShowcaseScene = {
  id: string;
  reel: "convex" | "heykiki";
  brand: string;
  url: string;
  index: number;
  title: string;
  script: string;
  video: string;
  preview: string;
  poster: string;
};

const CONVEX_URL = "https://www.convex.dev";
const KIKI_URL = "https://www.heykiki.lol";

function scene(
  reel: ShowcaseScene["reel"],
  file: string,
  index: number,
  title: string,
  script: string,
): ShowcaseScene {
  return {
    id: file,
    reel,
    brand: reel === "convex" ? "Convex" : "HeyKiki",
    url: reel === "convex" ? CONVEX_URL : KIKI_URL,
    index,
    title,
    script,
    video: `/demo/${file}.mp4`,
    preview: `/demo/previews/${file}.mp4`,
    poster: `/demo/${file}.webp`,
  };
}

export const SHOWCASE: ShowcaseScene[] = [
  scene(
    "convex",
    "convex-1",
    0,
    "Hook",
    "Your app and your data stay on the same page. No refresh. No waiting for a reload.",
  ),
  scene(
    "convex",
    "convex-2",
    1,
    "Product in action",
    "Write a query. The screen follows it. Change the data, and every open tab catches up.",
  ),
  scene(
    "convex",
    "convex-3",
    2,
    "CTA",
    "Paste a function and it is live. That is the whole pitch. Try Convex.",
  ),
  scene(
    "heykiki",
    "kiki-1",
    0,
    "Hook",
    "Meet Kiki. A tiny ghost that lives in your notch and keeps the day nearby.",
  ),
  scene(
    "heykiki",
    "kiki-2",
    1,
    "Product in action",
    "Music, a timer, the meeting in five minutes. It is already there when you glance up.",
  ),
  scene(
    "heykiki",
    "kiki-3",
    2,
    "CTA",
    "Hover the notch. It opens, helps, and gets out of the way. Download HeyKiki.",
  ),
];

export const REELS = [
  {
    key: "convex" as const,
    brand: "Convex",
    url: CONVEX_URL,
    host: "convex.dev",
    blurb: "A backend that keeps every open tab in sync.",
  },
  {
    key: "heykiki" as const,
    brand: "HeyKiki",
    url: KIKI_URL,
    host: "heykiki.lol",
    blurb:
      "A tiny ghost in the Mac notch for music, timers and the next meeting.",
  },
];
