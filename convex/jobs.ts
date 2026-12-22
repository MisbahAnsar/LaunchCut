import { v } from "convex/values";
import { internal } from "./_generated/api";
import { env, internalAction } from "./_generated/server";
import { getJob, getJobStatus, submitJob, videoInput } from "./hedra";
import { etaMs, webhookUrl } from "./lib";
import { VIDEO_MODEL } from "./models";

export const syncJobStatusInternal = internalAction({
  args: { projectId: v.id("projects") },
  handler: async (ctx, { projectId }) => {
    const data = await ctx.runQuery(internal.projects.getInternal, { projectId });
    if (!data || data.project.isDemo) {
      return;
    }
    let stillRunning = false;
    for (const scene of data.scenes) {
      const jobs: Array<{ id?: string; stage: "image" | "video" | "voice" }> = [
        { id: scene.imageJobId, stage: "image" },
        { id: scene.videoJobId, stage: "video" },
        { id: scene.audioJobId, stage: "voice" },
      ];
      for (const job of jobs) {
        if (!job.id || job.id.startsWith("demo_") || job.id === "pending") {
          continue;
        }
        const status = await getJobStatus(job.id);
        if (status.status === "COMPLETED" || status.status === "FAILED") {
          const full = await getJob(job.id);
          await ctx.runAction(internal.jobs.applyJobResult, {
            jobId: job.id,
            status: full.status,
            assetId: full.outputs[0]?.asset_id ?? undefined,
            url: full.outputs[0]?.url ?? undefined,
            cost: full.cost,
            error: full.error?.message ?? full.outputs[0]?.error?.message,
          });
        } else {
          stillRunning = true;
          await ctx.runMutation(internal.projects.patchScene, {
            sceneId: scene._id,
            progress: status.progress ?? scene.progress,
            estimatedCompletionAt: etaMs(status.estimatedCompletionAt),
          });
        }
      }
    }
    if (stillRunning) {
      await ctx.scheduler.runAfter(8000, internal.jobs.syncJobStatusInternal, {
        projectId,
      });
    }
  },
});

export const applyJobResult = internalAction({
  args: {
    jobId: v.string(),
    status: v.string(),
    assetId: v.optional(v.string()),
    url: v.optional(v.string()),
    cost: v.optional(v.number()),
    error: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const found = await ctx.runQuery(internal.projects.findSceneByJob, {
      jobId: args.jobId,
    });
    if (!found) {
      return;
    }
    const { scene, stage } = found;
    if (stage === "video" && scene.videoUrl) {
      return;
    }
    if (stage === "voice" && scene.audioUrl) {
      return;
    }
    if (
      stage === "image" &&
      scene.imageUrl &&
      scene.videoJobId &&
      scene.videoJobId !== "pending"
    ) {
      return;
    }
    if (args.status === "FAILED") {
      await ctx.runMutation(internal.projects.patchScene, {
        sceneId: scene._id,
        status: "failed",
        error: args.error ?? "Hedra job failed.",
      });
      await ctx.runMutation(internal.projects.addEvent, {
        projectId: scene.projectId,
        sceneId: scene._id,
        source: "hedra",
        kind: "job.failed",
        message: args.error ?? `Job ${args.jobId} failed.`,
        jobId: args.jobId,
      });
      await ctx.runMutation(internal.projects.refreshProjectStatus, {
        projectId: scene.projectId,
      });
      return;
    }
    if (args.status !== "COMPLETED") {
      return;
    }
    const alreadyImaged = stage === "image" && Boolean(scene.imageUrl);
    const costUsd = alreadyImaged
      ? scene.costUsd
      : (scene.costUsd ?? 0) + (args.cost ?? 0);
    if (stage === "image") {
      if (!alreadyImaged) {
        await ctx.runMutation(internal.projects.patchScene, {
          sceneId: scene._id,
          imageAssetId: args.assetId,
          imageUrl: args.url,
          status: scene.videoUrl && scene.audioUrl ? "ready" : "video",
          progress: 0.4,
          costUsd,
        });
        await ctx.runMutation(internal.projects.addEvent, {
          projectId: scene.projectId,
          sceneId: scene._id,
          source: "hedra",
          kind: "image.completed",
          message: `Keyframe ready. Chaining asset ${args.assetId ?? "unknown"} into the video job.`,
          jobId: args.jobId,
          assetId: args.assetId,
        });
      }
      const assetId = args.assetId ?? scene.imageAssetId;
      if (!assetId) {
        await ctx.runMutation(internal.projects.patchScene, {
          sceneId: scene._id,
          status: "failed",
          error: "Image job completed without an asset_id to chain.",
        });
      } else {
        const claimed = await ctx.runMutation(internal.projects.claimVideoChain, {
          sceneId: scene._id,
        });
        if (claimed) {
          try {
            const hook = webhookUrl(env.CONVEX_SITE_URL);
            const video = await submitJob(
              VIDEO_MODEL,
              videoInput(scene.motionPrompt, assetId),
              hook,
            );
            await ctx.runMutation(internal.projects.patchScene, {
              sceneId: scene._id,
              videoJobId: video.jobId,
              status: "video",
              progress: video.progress ?? 0.45,
              estimatedCompletionAt: etaMs(video.estimatedCompletionAt),
            });
            await ctx.runMutation(internal.projects.addEvent, {
              projectId: scene.projectId,
              sceneId: scene._id,
              source: "hedra",
              kind: "video.submitted",
              message: `Submitted kling-25-turbo with start_image asset_id ${assetId}.`,
              jobId: video.jobId,
              assetId,
            });
          } catch (error) {
            const message =
              error instanceof Error ? error.message : "Video submit failed.";
            await ctx.runMutation(internal.projects.releaseVideoChain, {
              sceneId: scene._id,
            });
            await ctx.runMutation(internal.projects.patchScene, {
              sceneId: scene._id,
              status: "failed",
              error: message,
            });
            throw error;
          }
        }
      }
    } else if (stage === "video") {
      const ready = Boolean(scene.audioUrl);
      await ctx.runMutation(internal.projects.patchScene, {
        sceneId: scene._id,
        videoAssetId: args.assetId,
        videoUrl: args.url,
        status: ready ? "ready" : "voice",
        progress: ready ? 1 : 0.75,
        costUsd,
      });
      await ctx.runMutation(internal.projects.addEvent, {
        projectId: scene.projectId,
        sceneId: scene._id,
        source: "hedra",
        kind: "video.completed",
        message: `Video job finished${args.assetId ? ` as ${args.assetId}` : ""}.`,
        jobId: args.jobId,
        assetId: args.assetId,
      });
    } else {
      const ready = Boolean(scene.videoUrl);
      await ctx.runMutation(internal.projects.patchScene, {
        sceneId: scene._id,
        audioUrl: args.url,
        status: ready ? "ready" : scene.status === "idle" ? "voice" : scene.status,
        progress: ready ? 1 : Math.max(scene.progress, 0.7),
        costUsd,
      });
      await ctx.runMutation(internal.projects.addEvent, {
        projectId: scene.projectId,
        sceneId: scene._id,
        source: "hedra",
        kind: "voice.completed",
        message: "Voiceover landed.",
        jobId: args.jobId,
        assetId: args.assetId,
      });
    }
    await ctx.runMutation(internal.projects.refreshProjectStatus, {
      projectId: scene.projectId,
    });
  },
});
