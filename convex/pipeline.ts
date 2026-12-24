import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action, type ActionCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { scrapePage } from "./firecrawl";

async function scrapeUrlHandler(
  ctx: ActionCtx,
  projectId: Id<"projects">,
): Promise<{ scrapeError?: string }> {
  const data = await ctx.runQuery(internal.projects.getInternal, { projectId });
  if (!data) {
    throw new Error("Project not found.");
  }
  if (data.project.isDemo) {
    throw new Error("Showcase reels are already rendered. Paste a URL to make a new one.");
  }
  await ctx.runMutation(internal.projects.patchProject, {
    projectId,
    status: "scraping",
  });
  try {
    const scraped = await scrapePage(data.project.url);
    await ctx.runMutation(internal.projects.saveScrape, {
      projectId,
      title: scraped.title,
      summary: scraped.description || scraped.markdown.slice(0, 220),
      description: scraped.description,
      markdown: scraped.markdown.slice(0, 12000),
      ogImage: scraped.ogImage,
      brandColors: scraped.brandColors,
    });
    await ctx.runMutation(internal.projects.addEvent, {
      projectId,
      source: "firecrawl",
      kind: "scrape.completed",
      message: `Firecrawl read ${data.project.url} and returned markdown, title, and page metadata.`,
    });
    return {};
  } catch (error) {
    const message = error instanceof Error ? error.message : "Scrape failed.";
    await ctx.runMutation(internal.projects.patchProject, {
      projectId,
      status: "storyboarding",
      scrapeError: message,
    });
    await ctx.runMutation(internal.projects.addEvent, {
      projectId,
      source: "firecrawl",
      kind: "scrape.failed",
      message,
    });
    return { scrapeError: message };
  }
}

export const scrapeUrl = action({
  args: { projectId: v.id("projects") },
  handler: async (ctx, { projectId }): Promise<{ scrapeError?: string }> => {
    return await scrapeUrlHandler(ctx, projectId);
  },
});

export const generateStoryboard = action({
  args: { projectId: v.id("projects") },
  handler: async (ctx, { projectId }) => {
    await ctx.runMutation(internal.storyboard.writeStoryboard, { projectId });
    return { ok: true };
  },
});

export const regenerateScene = action({
  args: { sceneId: v.id("scenes") },
  handler: async (ctx, { sceneId }) => {
    const scene = await ctx.runQuery(internal.projects.getSceneInternal, { sceneId });
    if (!scene) {
      throw new Error("Scene not found.");
    }
    await ctx.runMutation(internal.storyboard.writeStoryboard, {
      projectId: scene.projectId,
      sceneIndex: scene.index,
    });
    return { sceneId };
  },
});

export const prepareProject = action({
  args: { projectId: v.id("projects") },
  handler: async (ctx, { projectId }): Promise<{ scrapeError?: string }> => {
    const result = await scrapeUrlHandler(ctx, projectId);
    await ctx.runMutation(internal.storyboard.writeStoryboard, { projectId });
    return result;
  },
});
