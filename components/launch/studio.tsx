"use client";

import { useAction, useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  CircleDollarSign,
  Clapperboard,
  Film,
  ImageIcon,
  Info,
  Loader2,
  Mic,
  Play,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { PartnerDrawer } from "@/components/launch/partner-drawer";
import { ReelPlayer } from "@/components/launch/reel-player";

function money(value: number) {
  return `$${value.toFixed(3)}`;
}

function friendlyError(err: unknown) {
  const raw = err instanceof Error ? err.message : "Something failed.";
  const match = raw.match(/Uncaught Error: ([^\n]+)/);
  return match?.[1] ?? raw;
}

const STATUS_LABEL: Record<string, string> = {
  draft: "draft",
  scraping: "reading the page",
  storyboarding: "writing the storyboard",
  ready: "ready to generate",
  generating: "generating",
  complete: "complete",
  failed: "failed",
};

const SCENE_STATUS_STYLE: Record<string, string> = {
  idle: "bg-black/[0.05] text-muted-foreground",
  image: "bg-[#edeaff] text-[#4b56d6]",
  video: "bg-[#fff1e2] text-[#a5611c]",
  voice: "bg-[#e6f5ee] text-[#1b7a52]",
  ready: "bg-emerald-50 text-emerald-700",
  failed: "bg-red-50 text-red-700",
};

const STAGES = [
  { key: "image", label: "image", icon: ImageIcon },
  { key: "video", label: "video", icon: Film },
  { key: "voice", label: "voice", icon: Mic },
];

export function Studio({ projectId }: { projectId: Id<"projects"> }) {
  const data = useQuery(api.projects.get, { projectId });
  const updateScene = useMutation(api.projects.updateScene);
  const estimate = useAction(api.pipeline.estimateProjectCost);
  const generate = useAction(api.pipeline.startScenePipeline);
  const regenerate = useAction(api.pipeline.regenerateScene);
  const sync = useAction(api.pipeline.syncJobStatus);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!data || data.project.isDemo) {
      return;
    }
    if (data.project.status !== "generating") {
      return;
    }
    const timer = window.setInterval(() => {
      void sync({ projectId });
    }, 8000);
    return () => window.clearInterval(timer);
  }, [data?.project.isDemo, data?.project.status, projectId, sync]);

  if (data === undefined) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> opening the studio…
      </div>
    );
  }
  if (data === null) {
    return (
      <div className="rounded-[20px] border border-black/[0.06] bg-white px-6 py-12 text-center text-sm text-muted-foreground">
        that project is gone.
      </div>
    );
  }

  const { project, scenes, events } = data;
  const ready = scenes.length === 3 && scenes.every((scene) => scene.videoUrl);
  const working =
    project.status === "scraping" ||
    project.status === "storyboarding" ||
    project.status === "draft";
  const host = project.url.replace(/^https?:\/\//, "").replace(/\/$/, "");

  async function run(label: string, work: () => Promise<unknown>) {
    setBusy(label);
    setError(null);
    try {
      await work();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium uppercase tracking-[0.14em] ${
                project.isDemo
                  ? "bg-[#edeaff] text-[#4b56d6]"
                  : "bg-black/[0.05] text-muted-foreground"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  project.isDemo ? "bg-[#6378fd]" : "bg-current"
                } ${working || project.status === "generating" ? "animate-pulse-dot" : ""}`}
              />
              {project.isDemo
                ? "showcase reel"
                : (STATUS_LABEL[project.status] ?? project.status)}
            </span>
            <span className="truncate text-muted-foreground">{host}</span>
            <span className="text-muted-foreground/50">·</span>
            <span className="text-muted-foreground">
              {scenes.length} scenes
            </span>
          </div>
          <h2 className="mt-3 text-balance text-[34px] font-medium leading-[1.1] tracking-[-0.03em] text-ink md:text-[42px]">
            {project.title}
          </h2>
          <p className="mt-3 max-w-xl text-[14.5px] leading-7 text-muted-foreground">
            {project.summary}
          </p>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-stretch lg:flex-col lg:items-end">
          <div className="shadow-soft flex items-center gap-3 rounded-[18px] border border-black/[0.06] bg-white px-4 py-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#edeaff] text-[#4b56d6]">
              <CircleDollarSign className="h-[18px] w-[18px]" />
            </span>
            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                hedra estimate
              </p>
              <p className="font-mono text-[17px] font-medium leading-tight">
                {money(project.totalEstimatedCost)}
              </p>
            </div>
          </div>
          <PartnerDrawer
            markdown={project.markdown}
            scenes={scenes}
            events={events}
            isDemo={project.isDemo}
          />
        </div>
      </header>

      {project.costNote ? (
        <p className="flex items-start gap-2 rounded-[14px] bg-black/[0.03] px-3.5 py-2.5 text-[11.5px] leading-5 text-muted-foreground">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {project.costNote}
        </p>
      ) : null}
      {project.scrapeError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[16px] border border-[#e8c9c2] bg-[#fdf3f0] px-4 py-3 text-[13px] leading-6 text-[#8a3a2c]"
        >
          <AlertCircle className="mt-1 h-4 w-4 shrink-0" />
          <span>{project.scrapeError}</span>
        </div>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[16px] border border-[#e8c9c2] bg-[#fdf3f0] px-4 py-3 text-[13px] leading-6 text-[#8a3a2c]"
        >
          <AlertCircle className="mt-1 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}
      {working ? (
        <div className="flex items-center justify-center gap-2.5 rounded-[18px] border border-black/[0.06] bg-white px-4 py-6 text-[13px] text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-[#6378fd]" />
          {project.status === "scraping"
            ? "firecrawl is reading the page…"
            : project.status === "storyboarding"
              ? "hedra is writing the three scenes…"
              : "opening a studio for that link…"}
        </div>
      ) : null}

      {ready ? <ReelPlayer scenes={scenes} /> : null}

      <div className="grid gap-4 lg:grid-cols-3">
        {scenes.map((scene) => {
          const pct = Math.round(scene.progress * 100);
          const done = scene.status === "ready";
          return (
            <article
              key={scene._id}
              className="shadow-soft flex flex-col overflow-hidden rounded-[22px] border border-black/[0.06] bg-white"
            >
              <div className="flex items-center justify-between gap-2 px-4 pt-4">
                <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                  <span className="font-mono">0{scene.index + 1}</span>
                  <span className="normal-case tracking-normal text-foreground">
                    {scene.title}
                  </span>
                </p>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] ${
                    SCENE_STATUS_STYLE[scene.status] ?? SCENE_STATUS_STYLE.idle
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full bg-current ${
                      scene.status === "image" ||
                      scene.status === "video" ||
                      scene.status === "voice"
                        ? "animate-pulse-dot"
                        : ""
                    }`}
                  />
                  {scene.status}
                </span>
              </div>

              <div className="px-4 pt-3">
                <div className="relative aspect-video overflow-hidden rounded-[16px] bg-[#efeae1] ring-1 ring-black/[0.05]">
                  {scene.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={scene.imageUrl}
                      alt={`keyframe for ${scene.title}`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground/70">
                      <ImageIcon className="h-6 w-6" />
                      <span className="text-[11px] uppercase tracking-[0.16em]">
                        keyframe pending
                      </span>
                    </div>
                  )}
                  <span className="absolute bottom-2 right-2 rounded-full bg-black/55 px-2 py-0.5 font-mono text-[10px] text-white backdrop-blur">
                    {money(scene.costUsd)}
                  </span>
                </div>
              </div>

              <div className="px-4 pt-3">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  <span>progress</span>
                  <span className="font-mono">{pct}%</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/[0.06]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      done
                        ? "bg-gradient-to-r from-[#6378fd] to-emerald-400"
                        : "bg-gradient-to-r from-[#6378fd] to-[#8fa0ff]"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-2.5 flex items-center gap-1">
                  {STAGES.map((stage, index) => {
                    const reached =
                      done ||
                      (scene.status === "voice" && index <= 2) ||
                      (scene.status === "video" && index <= 1) ||
                      (scene.status === "image" && index === 0);
                    const active = scene.status === stage.key;
                    const Icon = stage.icon;
                    return (
                      <div
                        key={stage.key}
                        className="flex flex-1 items-center gap-1"
                      >
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full transition-colors ${
                            reached
                              ? "bg-ink text-white"
                              : "bg-black/[0.05] text-muted-foreground/60"
                          } ${active ? "ring-2 ring-[#6378fd]/40" : ""}`}
                        >
                          {reached && !active ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Icon className="h-3 w-3" />
                          )}
                        </span>
                        <span
                          className={`text-[10px] ${
                            reached
                              ? "text-foreground/70"
                              : "text-muted-foreground/60"
                          }`}
                        >
                          {stage.label}
                        </span>
                        {index < STAGES.length - 1 ? (
                          <span className="mx-0.5 h-px flex-1 bg-black/[0.08]" />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="px-4 pt-4">
                <p className="text-[14px] leading-6 text-ink/80">
                  &ldquo;{scene.voiceoverScript}&rdquo;
                </p>
              </div>
              <details className="group/edit mx-4 mt-3 rounded-[14px] border border-black/[0.06] bg-[#fbfaf6] open:bg-white">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-[13px] font-medium text-ink/70 [&::-webkit-details-marker]:hidden">
                  Edit prompts and script
                  <span className="text-ink/40 transition-transform group-open/edit:rotate-45">
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 14 14"
                      fill="none"
                      aria-hidden
                    >
                      <path
                        d="M7 1v12M1 7h12"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </summary>
                <div className="space-y-2.5 px-3 pb-3">
                  <label className="block">
                    <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                      visual prompt
                    </span>
                    <textarea
                      className="mt-1.5 min-h-[76px] w-full resize-y rounded-[12px] border border-black/[0.07] bg-[#fbf9f5] px-3 py-2 text-[13px] leading-5 text-foreground outline-none transition-colors focus:border-[#6378fd]/50 focus:bg-white"
                      defaultValue={scene.visualPrompt}
                      onBlur={(event) =>
                        void updateScene({
                          sceneId: scene._id,
                          visualPrompt: event.target.value,
                        })
                      }
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                      motion
                    </span>
                    <textarea
                      className="mt-1.5 min-h-[58px] w-full resize-y rounded-[12px] border border-black/[0.07] bg-[#fbf9f5] px-3 py-2 text-[13px] leading-5 text-foreground outline-none transition-colors focus:border-[#6378fd]/50 focus:bg-white"
                      defaultValue={scene.motionPrompt}
                      onBlur={(event) =>
                        void updateScene({
                          sceneId: scene._id,
                          motionPrompt: event.target.value,
                        })
                      }
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                      voiceover
                    </span>
                    <textarea
                      className="mt-1.5 min-h-[64px] w-full resize-y rounded-[12px] border border-black/[0.07] bg-[#fbf9f5] px-3 py-2 text-[13px] leading-5 text-foreground outline-none transition-colors focus:border-[#6378fd]/50 focus:bg-white"
                      defaultValue={scene.voiceoverScript}
                      onBlur={(event) =>
                        void updateScene({
                          sceneId: scene._id,
                          voiceoverScript: event.target.value,
                        })
                      }
                    />
                  </label>
                </div>
              </details>

              <div className="mt-auto px-4 pb-4 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 w-full rounded-full border-black/[0.1] bg-white text-[13px] hover:bg-black/[0.03]"
                  disabled={project.isDemo || busy !== null}
                  onClick={() =>
                    void run("regen", () => regenerate({ sceneId: scene._id }))
                  }
                >
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                  {busy === "regen" ? "working…" : "regenerate this scene"}
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="shadow-soft flex flex-col gap-4 rounded-[20px] border border-black/[0.06] bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-ink text-white">
            <Clapperboard className="h-[18px] w-[18px]" />
          </span>
          <div>
            <p className="text-[14px] font-medium">run the pipeline</p>
            <p className="mt-0.5 text-[12px] leading-5 text-muted-foreground">
              {project.isDemo
                ? "showcase reels are seeded — generation is switched off here, so there is nothing to spend."
                : "price it first, then chain every keyframe into motion and voice."}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-10 rounded-full border-black/[0.1] bg-white text-[13px] hover:bg-black/[0.03]"
            disabled={project.isDemo || scenes.length < 3 || busy !== null}
            onClick={() =>
              void run("estimate", () => estimate({ projectId: project._id }))
            }
          >
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            {busy === "estimate" ? "pricing…" : "refresh estimate"}
          </Button>
          <Button
            type="button"
            className="h-10 rounded-full bg-ink px-4 text-[13px] text-white hover:bg-ink/90"
            disabled={project.isDemo || scenes.length < 3 || busy !== null}
            onClick={() =>
              void run("generate", () => generate({ projectId: project._id }))
            }
          >
            {busy === "generate" ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />{" "}
                starting…
              </>
            ) : (
              <>
                <Play className="mr-1.5 h-3.5 w-3.5 fill-current" /> make the
                reel
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-10 rounded-full text-[13px] text-muted-foreground hover:bg-black/[0.04] hover:text-foreground"
            disabled={project.isDemo || busy !== null}
            onClick={() =>
              void run("sync", () => sync({ projectId: project._id }))
            }
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            {busy === "sync" ? "syncing…" : "sync job status"}
          </Button>
        </div>
      </div>
    </div>
  );
}
