import { mutation } from "./_generated/server";
import {
  AUDIO_MODEL,
  CHAT_MODEL,
  IMAGE_MODEL,
  VIDEO_MODEL,
  VOICE_ID,
} from "./models";

type DemoScene = {
  title: string;
  visualPrompt: string;
  motionPrompt: string;
  voiceoverScript: string;
  image: string;
  video: string;
  audio: string;
};

type DemoProject = {
  url: string;
  title: string;
  summary: string;
  brandColors: string[];
  scenes: DemoScene[];
};

const DEMOS: DemoProject[] = [
  {
    url: "https://www.convex.dev",
    title: "Convex",
    summary:
      "A backend that keeps every open tab in sync, so the product feels live without extra plumbing.",
    brandColors: ["#102033", "#E7F3FF", "#F7F1E6"],
    scenes: [
      {
        title: "hook",
        visualPrompt:
          "A quiet desk at morning light, a laptop showing a live dashboard, pale blue wall, no text overlay.",
        motionPrompt:
          "Slow push toward the laptop as the dashboard numbers tick without a refresh.",
        voiceoverScript:
          "Your app and your data stay on the same page. No refresh. No waiting for a reload.",
        image: "/demo/convex-1.png",
        video: "/demo/convex-1.mp4",
        audio: "/demo/convex-1.mp3",
      },
      {
        title: "product-in-action",
        visualPrompt:
          "Two browser windows side by side, the same list updating in both, warm paper background.",
        motionPrompt:
          "A card slides into both windows at once, then the camera eases back.",
        voiceoverScript:
          "Write a query. The screen follows it. Change the data, and every open tab catches up.",
        image: "/demo/convex-2.png",
        video: "/demo/convex-2.mp4",
        audio: "/demo/convex-2.mp3",
      },
      {
        title: "cta",
        visualPrompt:
          "A single function card on a soft lilac field, calm editorial lighting, no logos as text.",
        motionPrompt: "The card lifts slightly, then settles as the frame holds.",
        voiceoverScript:
          "Paste a function and it is live. That is the whole pitch. Try Convex.",
        image: "/demo/convex-3.png",
        video: "/demo/convex-3.mp4",
        audio: "/demo/convex-3.mp3",
      },
    ],
  },
  {
    url: "https://www.heykiki.lol",
    title: "HeyKiki",
    summary:
      "A tiny ghost in the Mac notch that keeps music, timers, and the next meeting close.",
    brandColors: ["#1a1a1a", "#F6FBFF", "#7EC8F0"],
    scenes: [
      {
        title: "hook",
        visualPrompt:
          "A MacBook notch at dusk, a small friendly ghost peeking out, sky and warm room light.",
        motionPrompt: "The notch opens a few pixels, the ghost blinks, then holds still.",
        voiceoverScript:
          "Meet Kiki. A tiny ghost that lives in your notch and keeps the day nearby.",
        image: "/demo/kiki-1.png",
        video: "/demo/kiki-1.mp4",
        audio: "/demo/kiki-1.mp3",
      },
      {
        title: "product-in-action",
        visualPrompt:
          "A soft island panel with music, a timer, and a calendar chip, cream background.",
        motionPrompt: "The panel drops down, tabs change once, then the music bar breathes.",
        voiceoverScript:
          "Music, a timer, the meeting in five minutes. It is already there when you glance up.",
        image: "/demo/kiki-2.png",
        video: "/demo/kiki-2.mp4",
        audio: "/demo/kiki-2.mp3",
      },
      {
        title: "cta",
        visualPrompt:
          "A closed laptop on a wooden table, notch dark, morning window light, calm and empty.",
        motionPrompt: "A hand reaches toward the trackpad, then the frame rests.",
        voiceoverScript:
          "Hover the notch. It opens, helps, and gets out of the way. Download HeyKiki.",
        image: "/demo/kiki-3.png",
        video: "/demo/kiki-3.mp4",
        audio: "/demo/kiki-3.mp3",
      },
    ],
  },
];

export const seedDemoProjects = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db
      .query("projects")
      .withIndex("by_demo", (q) => q.eq("isDemo", true))
      .take(4);
    if (existing.length > 0) {
      return existing.map((project) => project._id);
    }
    const ids = [];
    for (const demo of DEMOS) {
      const projectId = await ctx.db.insert("projects", {
        url: demo.url,
        title: demo.title,
        summary: demo.summary,
        brandColors: demo.brandColors,
        status: "complete",
        totalEstimatedCost: 2.294,
        totalActualCost: 0,
        isDemo: true,
        createdAt: Date.now(),
        description: demo.summary,
        markdown: `${demo.title} showcase scrape. Seeded so judges can play a reel with no API spend.`,
        imageModel: IMAGE_MODEL,
        videoModel: VIDEO_MODEL,
        audioModel: AUDIO_MODEL,
        chatModel: CHAT_MODEL,
        voiceId: VOICE_ID,
        costImageUsd: 0.158,
        costVideoUsd: 2.1,
        costAudioUsd: 0.036,
        costNote:
          "Showcase catalog math: gpt-image-2 medium 1K square rate, kling-25-turbo 7¢/s × 10s × 3, ElevenLabs 10¢/1k chars. Not a live estimate.",
      });
      ids.push(projectId);
      for (const [index, scene] of demo.scenes.entries()) {
        const sceneId = await ctx.db.insert("scenes", {
          projectId,
          index,
          title: scene.title,
          visualPrompt: scene.visualPrompt,
          motionPrompt: scene.motionPrompt,
          voiceoverScript: scene.voiceoverScript,
          imageJobId: `demo_job_image_${demo.title.toLowerCase()}_${index + 1}`,
          imageAssetId: `demo_asset_image_${demo.title.toLowerCase()}_${index + 1}`,
          imageUrl: scene.image,
          videoJobId: `demo_job_video_${demo.title.toLowerCase()}_${index + 1}`,
          videoAssetId: `demo_asset_video_${demo.title.toLowerCase()}_${index + 1}`,
          videoUrl: scene.video,
          audioJobId: `demo_job_audio_${demo.title.toLowerCase()}_${index + 1}`,
          audioUrl: scene.audio,
          status: "ready",
          progress: 1,
          costUsd: 0.765,
        });
        await ctx.db.insert("jobEvents", {
          projectId,
          sceneId,
          source: "hedra",
          kind: "demo.seeded",
          message: `Showcase scene ${index + 1}: keyframe asset chained into video, voice stored beside it. Not a live Hedra job.`,
          jobId: `demo_job_video_${demo.title.toLowerCase()}_${index + 1}`,
          assetId: `demo_asset_image_${demo.title.toLowerCase()}_${index + 1}`,
          createdAt: Date.now(),
        });
      }
      await ctx.db.insert("jobEvents", {
        projectId,
        source: "firecrawl",
        kind: "demo.seeded",
        message: `Showcase scrape notes for ${demo.url}. Live projects call Firecrawl for real.`,
        createdAt: Date.now(),
      });
      await ctx.db.insert("jobEvents", {
        projectId,
        source: "convex",
        kind: "demo.seeded",
        message: "Seeded a playable 3-scene reel so the studio works with zero setup.",
        createdAt: Date.now(),
      });
    }
    return ids;
  },
});
