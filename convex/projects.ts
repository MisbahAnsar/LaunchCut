import { v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";
import { PIPELINE_FIELDS } from "./models";
import { normalizeUrl } from "./lib";

export const listDemos = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("projects")
      .withIndex("by_demo", (q) => q.eq("isDemo", true))
      .take(8);
  },
});

export const listRecent = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("projects").withIndex("by_created").order("desc").take(12);
  },
});

export const get = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, { projectId }) => {
    const project = await ctx.db.get("projects", projectId);
    if (!project) {
      return null;
    }
    const scenes = await ctx.db
      .query("scenes")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .take(8);
    const events = await ctx.db
      .query("jobEvents")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .order("desc")
      .take(40);
    return { project, scenes, events };
  },
});

export const create = mutation({
  args: { url: v.string() },
  handler: async (ctx, { url }) => {
    const normalized = normalizeUrl(url);
    const projectId = await ctx.db.insert("projects", {
      url: normalized,
      title: new URL(normalized).hostname,
      summary: "Reading the page…",
      brandColors: ["#1a1a1a", "#f4efe6"],
      status: "draft",
      totalEstimatedCost: 0,
      totalActualCost: 0,
      isDemo: false,
      createdAt: Date.now(),
      ...PIPELINE_FIELDS,
    });
    await ctx.db.insert("jobEvents", {
      projectId,
      source: "convex",
      kind: "project.created",
      message: `Opened a studio for ${normalized}`,
      createdAt: Date.now(),
    });
    return projectId;
  },
});

export const updateScene = mutation({
  args: {
    sceneId: v.id("scenes"),
    title: v.optional(v.string()),
    visualPrompt: v.optional(v.string()),
    motionPrompt: v.optional(v.string()),
    voiceoverScript: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const scene = await ctx.db.get("scenes", args.sceneId);
    if (!scene) {
      throw new Error("Scene not found.");
    }
    await ctx.db.patch("scenes", args.sceneId, {
      title: args.title ?? scene.title,
      visualPrompt: args.visualPrompt ?? scene.visualPrompt,
      motionPrompt: args.motionPrompt ?? scene.motionPrompt,
      voiceoverScript: args.voiceoverScript ?? scene.voiceoverScript,
    });
  },
});

export const getInternal = internalQuery({
  args: { projectId: v.id("projects") },
  handler: async (ctx, { projectId }) => {
    const project = await ctx.db.get("projects", projectId);
    if (!project) {
      return null;
    }
    const scenes = await ctx.db
      .query("scenes")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .take(8);
    return { project, scenes };
  },
});

export const getSceneInternal = internalQuery({
  args: { sceneId: v.id("scenes") },
  handler: async (ctx, { sceneId }) => {
    return await ctx.db.get("scenes", sceneId);
  },
});

export const patchProject = internalMutation({
  args: {
    projectId: v.id("projects"),
    title: v.optional(v.string()),
    summary: v.optional(v.string()),
    brandColors: v.optional(v.array(v.string())),
    status: v.optional(
      v.union(
        v.literal("draft"),
        v.literal("scraping"),
        v.literal("storyboarding"),
        v.literal("ready"),
        v.literal("generating"),
        v.literal("complete"),
        v.literal("failed"),
      ),
    ),
    description: v.optional(v.string()),
    markdown: v.optional(v.string()),
    ogImage: v.optional(v.string()),
    scrapeError: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { projectId, ...patch } = args;
    const clean = Object.fromEntries(
      Object.entries(patch).filter(([, value]) => value !== undefined),
    );
    await ctx.db.patch("projects", projectId, clean);
  },
});

export const addEvent = internalMutation({
  args: {
    projectId: v.id("projects"),
    sceneId: v.optional(v.id("scenes")),
    source: v.union(v.literal("convex"), v.literal("firecrawl")),
    kind: v.string(),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("jobEvents", { ...args, createdAt: Date.now() });
  },
});

export const saveScrape = internalMutation({
  args: {
    projectId: v.id("projects"),
    title: v.string(),
    summary: v.string(),
    description: v.string(),
    markdown: v.string(),
    ogImage: v.optional(v.string()),
    brandColors: v.array(v.string()),
  },
  handler: async (ctx, { projectId, ...fields }) => {
    await ctx.db.patch("projects", projectId, {
      ...fields,
      scrapeError: undefined,
      status: "storyboarding",
    });
  },
});
