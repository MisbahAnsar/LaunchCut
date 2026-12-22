import { env } from "./_generated/server";
import { FIRECRAWL_SCRAPE } from "./models";
import { firstString } from "./lib";

export type ScrapeResult = {
  title: string;
  description: string;
  markdown: string;
  ogImage?: string;
  brandColors: string[];
};

export async function scrapePage(url: string): Promise<ScrapeResult> {
  const key = env.FIRECRAWL_API_KEY;
  if (!key) {
    throw new Error("FIRECRAWL_API_KEY is not set on this Convex deployment.");
  }
  const response = await fetch(FIRECRAWL_SCRAPE, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      url,
      formats: ["markdown", "branding"],
    }),
  });
  const body = (await response.json()) as {
    success?: boolean;
    error?: string;
    data?: {
      markdown?: string;
      metadata?: Record<string, unknown>;
      branding?: {
        colors?: Record<string, string>;
        images?: { ogImage?: string; logo?: string };
      };
    };
  };
  if (!response.ok || body.success === false) {
    throw new Error(body.error ?? `Firecrawl scrape failed (${response.status}).`);
  }
  const metadata = body.data?.metadata ?? {};
  const colors = body.data?.branding?.colors ?? {};
  const brandColors = Object.values(colors)
    .filter((value) => typeof value === "string" && value.startsWith("#"))
    .slice(0, 5);
  return {
    title:
      firstString(metadata.title) ??
      firstString(metadata.ogTitle) ??
      new URL(url).hostname,
    description:
      firstString(metadata.description) ??
      firstString(metadata.ogDescription) ??
      "",
    markdown: body.data?.markdown ?? "",
    ogImage:
      body.data?.branding?.images?.ogImage ??
      firstString(metadata.ogImage) ??
      undefined,
    brandColors: brandColors.length > 0 ? brandColors : ["#1a1a1a", "#f4efe6"],
  };
}
