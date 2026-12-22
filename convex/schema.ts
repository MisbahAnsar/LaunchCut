import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const projectStatus = v.union(
  v.literal("draft"),
  v.literal("scraping"),
  v.literal("storyboarding"),
  v.literal("ready"),
  v.literal("generating"),
  v.literal("complete"),
  v.literal("failed"),
);

const sceneStatus = v.union(
  v.literal("idle"),
  v.literal("image"),
  v.literal("video"),
  v.literal("voice"),
  v.literal("ready"),
  v.literal("failed"),
);

export default defineSchema({
  projects: defineTable({
    url: v.string(),
    title: v.string(),
    summary: v.string(),
    brandColors: v.array(v.string()),
    status: projectStatus,
    totalEstimatedCost: v.number(),
    totalActualCost: v.number(),
    isDemo: v.boolean(),
    createdAt: v.number(),
    description: v.optional(v.string()),
    markdown: v.optional(v.string()),
    ogImage: v.optional(v.string()),
    scrapeError: v.optional(v.string()),
    imageModel: v.string(),
    videoModel: v.string(),
    audioModel: v.string(),
    chatModel: v.string(),
    voiceId: v.string(),
    costImageUsd: v.optional(v.number()),
    costVideoUsd: v.optional(v.number()),
    costAudioUsd: v.optional(v.number()),
    costNote: v.optional(v.string()),
  })
    .index("by_created", ["createdAt"])
    .index("by_demo", ["isDemo"]),

  scenes: defineTable({
    projectId: v.id("projects"),
    index: v.number(),
    title: v.string(),
    visualPrompt: v.string(),
    motionPrompt: v.string(),
    voiceoverScript: v.string(),
    imageJobId: v.optional(v.string()),
    imageAssetId: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    videoJobId: v.optional(v.string()),
    videoAssetId: v.optional(v.string()),
    videoUrl: v.optional(v.string()),
    audioJobId: v.optional(v.string()),
    audioUrl: v.optional(v.string()),
    status: sceneStatus,
    progress: v.number(),
    estimatedCompletionAt: v.optional(v.number()),
    costUsd: v.number(),
    error: v.optional(v.string()),
  })
    .index("by_project", ["projectId", "index"])
    .index("by_image_job", ["imageJobId"])
    .index("by_video_job", ["videoJobId"])
    .index("by_audio_job", ["audioJobId"]),

  jobEvents: defineTable({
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
    createdAt: v.number(),
  }).index("by_project", ["projectId", "createdAt"]),

  webhookReceipts: defineTable({
    webhookId: v.string(),
    jobId: v.string(),
    processedAt: v.number(),
  }).index("by_webhook", ["webhookId"]),
});
