import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action, env, type ActionCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { scrapePage } from "./firecrawl";
import {
  audioInput,
  chatStoryboard,
  estimateModel,
  imageInput,
  submitJob,
  videoInput,
} from "./hedra";
import { asString, etaMs, parseJsonObject, webhookUrl } from "./lib";
import { AUDIO_MODEL, IMAGE_MODEL, VIDEO_MODEL } from "./models";

async function scrapeUrlHandler(ctx: ActionCtx, projectId: Id<"projects">) {
    const data = await ctx.runQuery(internal.projects.getInternal, { projectId });
    if (!data) {
      throw new Error("Project not found.");
    }
    await ctx.runMutation(internal.projects.patchProject, {
      projectId,
      status: "scraping",
    });
    try {
      const scraped = await scrapePage(data.project.url);
      await ctx.runMutation(internal.projects.patchProject, {
        projectId,
        title: scraped.title,
        summary: scraped.description || scraped.markdown.slice(0, 220),
        description: scraped.description,
        markdown: scraped.markdown.slice(0, 12000),
        ogImage: scraped.ogImage,
        brandColors: scraped.brandColors,
        status: "storyboarding",
      });
      await ctx.runMutation(internal.projects.addEvent, {
        projectId,
        source: "firecrawl",
        kind: "scrape.completed",
        message: `Firecrawl read ${data.project.url} and returned markdown, title, and page metadata.`,
      });
      return scraped;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Scrape failed.";
      await ctx.runMutation(internal.projects.patchProject, {
        projectId,
        status: "failed",
        scrapeError: message,
      });
      await ctx.runMutation(internal.projects.addEvent, {
        projectId,
        source: "firecrawl",
        kind: "scrape.failed",
        message,
      });
      throw error;
    }
}

async function generateStoryboardHandler(
  ctx: ActionCtx,
  projectId: Id<"projects">,
) {
    const data = await ctx.runQuery(internal.projects.getInternal, { projectId });
    if (!data) {
      throw new Error("Project not found.");
    }
    const prompt = `Write a 3-scene launch video for this product.
URL: ${data.project.url}
Title: ${data.project.title}
Description: ${data.project.description ?? data.project.summary}
Page markdown:
${(data.project.markdown ?? "").slice(0, 6000)}

Return JSON with this shape:
{
  "title": "short product name",
  "summary": "one sentence",
  "scenes": [
    {"title":"hook","visualPrompt":"cinematic still, no text overlay","motionPrompt":"camera move for a 10 second clip","voiceoverScript":"about 10 seconds of spoken narration"},
    {"title":"product-in-action","visualPrompt":"...","motionPrompt":"...","voiceoverScript":"..."},
    {"title":"cta","visualPrompt":"...","motionPrompt":"...","voiceoverScript":"..."}
  ]
}
Keep each voiceover under 180 characters. No hype adjectives.`;
    let raw: string;
    try {
      raw = await chatStoryboard(prompt);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Storyboard failed.";
      await ctx.runMutation(internal.projects.patchProject, {
        projectId,
        status: "failed",
      });
      await ctx.runMutation(internal.projects.addEvent, {
        projectId,
        source: "hedra",
        kind: "storyboard.failed",
        message,
      });
      throw error;
    }
    const parsed = parseJsonObject(raw);
    const scenesRaw = Array.isArray(parsed.scenes) ? parsed.scenes : [];
    if (scenesRaw.length < 3) {
      throw new Error("Hedra storyboard did not return three scenes.");
    }
    const scenes = scenesRaw.slice(0, 3).map((scene, index) => {
      const row = (scene ?? {}) as Record<string, unknown>;
      return {
        index,
        title: asString(row.title, `scene ${index + 1}`),
        visualPrompt: asString(row.visualPrompt, "A calm product still, natural light."),
        motionPrompt: asString(row.motionPrompt, "Slow camera push, quiet product motion."),
        voiceoverScript: asString(
          row.voiceoverScript,
          "Here is the product, in one plain sentence.",
        ),
      };
    });
    await ctx.runMutation(internal.projects.replaceScenes, { projectId, scenes });
    await ctx.runMutation(internal.projects.patchProject, {
      projectId,
      title: asString(parsed.title, data.project.title),
      summary: asString(parsed.summary, data.project.summary),
      status: "ready",
    });
    await ctx.runMutation(internal.projects.addEvent, {
      projectId,
      source: "hedra",
      kind: "storyboard.completed",
      message: "Hedra glm-5.3 wrote a 3-scene storyboard and voiceover.",
    });
    return scenes;
}

async function estimateProjectCostHandler(
  ctx: ActionCtx,
  projectId: Id<"projects">,
) {
    const data = await ctx.runQuery(internal.projects.getInternal, { projectId });
    if (!data) {
      throw new Error("Project not found.");
    }
    if (data.scenes.length === 0) {
      throw new Error("Write a storyboard before estimating cost.");
    }
    let imageUsd = 0;
    let videoUsd = 0;
    let audioUsd = 0;
    for (const scene of data.scenes) {
      const image = await estimateModel(IMAGE_MODEL, imageInput(scene.visualPrompt));
      const video = await estimateModel(VIDEO_MODEL, videoInput(scene.motionPrompt));
      const audio = await estimateModel(
        AUDIO_MODEL,
        audioInput(scene.voiceoverScript),
      );
      imageUsd += image.cost;
      videoUsd += video.cost;
      audioUsd += audio.cost;
      await ctx.runMutation(internal.projects.patchScene, {
        sceneId: scene._id,
        costUsd: image.cost + video.cost + audio.cost,
      });
    }
    const total = imageUsd + videoUsd + audioUsd;
    await ctx.runMutation(internal.projects.patchProject, {
      projectId,
      totalEstimatedCost: total,
      costImageUsd: imageUsd,
      costVideoUsd: videoUsd,
      costAudioUsd: audioUsd,
      costNote: "Live Hedra POST /v3/models/{model}/estimate totals.",
    });
    await ctx.runMutation(internal.projects.addEvent, {
      projectId,
      source: "hedra",
      kind: "estimate.completed",
      message: `Hedra estimated $${total.toFixed(3)} for image, video, and voice.`,
    });
    return { imageUsd, videoUsd, audioUsd, total };
}

export const scrapeUrl = action({
  args: { projectId: v.id("projects") },
  handler: async (ctx, { projectId }) => {
    return await scrapeUrlHandler(ctx, projectId);
  },
});

export const generateStoryboard = action({
  args: { projectId: v.id("projects") },
  handler: async (ctx, { projectId }) => {
    return await generateStoryboardHandler(ctx, projectId);
  },
});

export const estimateProjectCost = action({
  args: { projectId: v.id("projects") },
  handler: async (ctx, { projectId }) => {
    return await estimateProjectCostHandler(ctx, projectId);
  },
});

async function startOneScene(ctx: ActionCtx, sceneId: Id<"scenes">) {
  const scene = await ctx.runQuery(internal.projects.getSceneInternal, { sceneId });
  if (!scene) {
    throw new Error("Scene not found.");
  }
  const hook = webhookUrl(env.CONVEX_SITE_URL);
  const image = await submitJob(IMAGE_MODEL, imageInput(scene.visualPrompt), hook);
  const audio = await submitJob(
    AUDIO_MODEL,
    audioInput(scene.voiceoverScript),
    hook,
  );
  await ctx.runMutation(internal.projects.patchScene, {
    sceneId,
    imageJobId: image.jobId,
    audioJobId: audio.jobId,
    status: "image",
    progress: image.progress ?? 0.05,
    estimatedCompletionAt: etaMs(image.estimatedCompletionAt),
    error: undefined,
    costUsd: 0,
  });
  await ctx.runMutation(internal.projects.addEvent, {
    projectId: scene.projectId,
    sceneId,
    source: "hedra",
    kind: "job.submitted",
    message: `Submitted image job and voice job for scene ${scene.index + 1}.`,
    jobId: image.jobId,
  });
  await ctx.runMutation(internal.projects.addEvent, {
    projectId: scene.projectId,
    sceneId,
    source: "hedra",
    kind: "job.submitted",
    message: `Voice job ${audio.jobId} is running beside the keyframe.`,
    jobId: audio.jobId,
  });
  await ctx.scheduler.runAfter(8000, internal.jobs.syncJobStatusInternal, {
    projectId: scene.projectId,
  });
}

export const startScenePipeline = action({
  args: { projectId: v.id("projects") },
  handler: async (ctx, { projectId }): Promise<{ started: number }> => {
    const data = await ctx.runQuery(internal.projects.getInternal, { projectId });
    if (!data) {
      throw new Error("Project not found.");
    }
    if (data.project.isDemo) {
      throw new Error("Showcase reels are already rendered. Paste a URL to generate a new one.");
    }
    await ctx.runMutation(internal.projects.patchProject, {
      projectId,
      status: "generating",
    });
    for (const scene of data.scenes) {
      await startOneScene(ctx, scene._id);
    }
    return { started: data.scenes.length };
  },
});

export const regenerateScene = action({
  args: { sceneId: v.id("scenes") },
  handler: async (ctx, { sceneId }) => {
    const scene = await ctx.runQuery(internal.projects.getSceneInternal, { sceneId });
    if (!scene) {
      throw new Error("Scene not found.");
    }
    const data = await ctx.runQuery(internal.projects.getInternal, {
      projectId: scene.projectId,
    });
    if (data?.project.isDemo) {
      throw new Error("Showcase scenes stay as seeded. Edit a live project to regenerate.");
    }
    await ctx.runMutation(internal.projects.resetSceneMedia, { sceneId });
    await ctx.runMutation(internal.projects.patchProject, {
      projectId: scene.projectId,
      status: "generating",
    });
    await startOneScene(ctx, sceneId);
    return { sceneId };
  },
});

export const syncJobStatus = action({
  args: { projectId: v.id("projects") },
  handler: async (ctx, { projectId }) => {
    await ctx.runAction(internal.jobs.syncJobStatusInternal, { projectId });
    return { ok: true };
  },
});

export const prepareProject = action({
  args: { projectId: v.id("projects") },
  handler: async (ctx, { projectId }) => {
    await scrapeUrlHandler(ctx, projectId);
    await generateStoryboardHandler(ctx, projectId);
    try {
      await estimateProjectCostHandler(ctx, projectId);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Cost estimate unavailable.";
      await ctx.runMutation(internal.projects.patchProject, {
        projectId,
        costNote: message,
      });
    }
  },
});

