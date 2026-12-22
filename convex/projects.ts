import { v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";
import {
  AUDIO_MODEL,
  CHAT_MODEL,
  IMAGE_MODEL,
  VIDEO_MODEL,
  VOICE_ID,
} from "./models";
import { normalizeUrl } from "./lib";

const sceneStatus = v.union(
  v.literal("idle"),
  v.literal("image"),
  v.literal("video"),
  v.literal("voice"),
  v.literal("ready"),
  v.literal("failed"),
);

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
      imageModel: IMAGE_MODEL,
      videoModel: VIDEO_MODEL,
      audioModel: AUDIO_MODEL,
      chatModel: CHAT_MODEL,
      voiceId: VOICE_ID,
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

export const findSceneByJob = internalQuery({
  args: { jobId: v.string() },
  handler: async (ctx, { jobId }) => {
    const image = await ctx.db
      .query("scenes")
      .withIndex("by_image_job", (q) => q.eq("imageJobId", jobId))
      .unique();
    if (image) {
      return { scene: image, stage: "image" as const };
    }
    const video = await ctx.db
      .query("scenes")
      .withIndex("by_video_job", (q) => q.eq("videoJobId", jobId))
      .unique();
    if (video) {
      return { scene: video, stage: "video" as const };
    }
    const audio = await ctx.db
      .query("scenes")
      .withIndex("by_audio_job", (q) => q.eq("audioJobId", jobId))
      .unique();
    if (audio) {
      return { scene: audio, stage: "voice" as const };
    }
    return null;
  },
});

export const seenWebhook = internalQuery({
  args: { webhookId: v.string() },
  handler: async (ctx, { webhookId }) => {
    return await ctx.db
      .query("webhookReceipts")
      .withIndex("by_webhook", (q) => q.eq("webhookId", webhookId))
      .unique();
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
    totalEstimatedCost: v.optional(v.number()),
    totalActualCost: v.optional(v.number()),
    description: v.optional(v.string()),
    markdown: v.optional(v.string()),
    ogImage: v.optional(v.string()),
    scrapeError: v.optional(v.string()),
    costImageUsd: v.optional(v.number()),
    costVideoUsd: v.optional(v.number()),
    costAudioUsd: v.optional(v.number()),
    costNote: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { projectId, ...patch } = args;
    const clean = Object.fromEntries(
      Object.entries(patch).filter(([, value]) => value !== undefined),
    );
    await ctx.db.patch("projects", projectId, clean);
  },
});

export const replaceScenes = internalMutation({
  args: {
    projectId: v.id("projects"),
    scenes: v.array(
      v.object({
        index: v.number(),
        title: v.string(),
        visualPrompt: v.string(),
        motionPrompt: v.string(),
        voiceoverScript: v.string(),
      }),
    ),
  },
  handler: async (ctx, { projectId, scenes }) => {
    const existing = await ctx.db
      .query("scenes")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .take(12);
    for (const scene of existing) {
      await ctx.db.delete("scenes", scene._id);
    }
    for (const scene of scenes) {
      await ctx.db.insert("scenes", {
        projectId,
        index: scene.index,
        title: scene.title,
        visualPrompt: scene.visualPrompt,
        motionPrompt: scene.motionPrompt,
        voiceoverScript: scene.voiceoverScript,
        status: "idle",
        progress: 0,
        costUsd: 0,
      });
    }
  },
});

export const patchScene = internalMutation({
  args: {
    sceneId: v.id("scenes"),
    status: v.optional(sceneStatus),
    progress: v.optional(v.number()),
    estimatedCompletionAt: v.optional(v.number()),
    costUsd: v.optional(v.number()),
    error: v.optional(v.string()),
    imageJobId: v.optional(v.string()),
    imageAssetId: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    videoJobId: v.optional(v.string()),
    videoAssetId: v.optional(v.string()),
    videoUrl: v.optional(v.string()),
    audioJobId: v.optional(v.string()),
    audioUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { sceneId, ...patch } = args;
    const clean = Object.fromEntries(
      Object.entries(patch).filter(([, value]) => value !== undefined),
    );
    await ctx.db.patch("scenes", sceneId, clean);
  },
});

export const resetSceneMedia = internalMutation({
  args: { sceneId: v.id("scenes") },
  handler: async (ctx, { sceneId }) => {
    await ctx.db.patch("scenes", sceneId, {
      imageJobId: undefined,
      imageAssetId: undefined,
      imageUrl: undefined,
      videoJobId: undefined,
      videoAssetId: undefined,
      videoUrl: undefined,
      audioJobId: undefined,
      audioUrl: undefined,
      status: "idle",
      progress: 0,
      estimatedCompletionAt: undefined,
      costUsd: 0,
      error: undefined,
    });
  },
});

export const addEvent = internalMutation({
  args: {
    projectId: v.id("projects"),
    sceneId: v.optional(v.id("scenes")),
    source: v.union(
      v.literal("convex"),
      v.literal("firecrawl"),
      v.literal("hedra"),
    ),
    kind: v.string(),
    message: v.string(),
    jobId: v.optional(v.string()),
    assetId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("jobEvents", { ...args, createdAt: Date.now() });
  },
});

export const recordWebhook = internalMutation({
  args: { webhookId: v.string(), jobId: v.string() },
  handler: async (ctx, args) => {
    await ctx.db.insert("webhookReceipts", {
      ...args,
      processedAt: Date.now(),
    });
  },
});

export const claimVideoChain = internalMutation({
  args: { sceneId: v.id("scenes") },
  handler: async (ctx, { sceneId }) => {
    const scene = await ctx.db.get("scenes", sceneId);
    if (!scene) {
      return false;
    }
    if (scene.videoJobId) {
      return false;
    }
    await ctx.db.patch("scenes", sceneId, { videoJobId: "pending" });
    return true;
  },
});

export const releaseVideoChain = internalMutation({
  args: { sceneId: v.id("scenes") },
  handler: async (ctx, { sceneId }) => {
    const scene = await ctx.db.get("scenes", sceneId);
    if (scene?.videoJobId === "pending") {
      await ctx.db.patch("scenes", sceneId, { videoJobId: undefined });
    }
  },
});

export const refreshProjectStatus = internalMutation({
  args: { projectId: v.id("projects") },
  handler: async (ctx, { projectId }) => {
    const project = await ctx.db.get("projects", projectId);
    if (!project || project.isDemo) {
      return;
    }
    const scenes = await ctx.db
      .query("scenes")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .take(8);
    if (scenes.length === 0) {
      return;
    }
    const actual = scenes.reduce((sum, scene) => sum + scene.costUsd, 0);
    if (scenes.every((scene) => scene.status === "ready")) {
      await ctx.db.patch("projects", projectId, {
        status: "complete",
        totalActualCost: actual,
      });
      return;
    }
    if (scenes.some((scene) => scene.status === "failed")) {
      await ctx.db.patch("projects", projectId, {
        status: "failed",
        totalActualCost: actual,
      });
      return;
    }
    if (scenes.some((scene) => scene.status !== "idle")) {
      await ctx.db.patch("projects", projectId, {
        status: "generating",
        totalActualCost: actual,
      });
    }
  },
});
