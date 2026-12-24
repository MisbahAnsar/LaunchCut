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

function sentence(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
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
  idle: "border-line bg-surface text-ink-muted",
  image: "border-line bg-white text-ink",
  video: "border-line bg-white text-ink",
  voice: "border-line bg-white text-ink",
  ready: "border-line bg-surface text-ink",
  failed: "border-line bg-white text-[#b42318]",
};

const SCENE_DOT_STYLE: Record<string, string> = {
  idle: "bg-ink-muted/50",
  image: "animate-pulse-dot bg-focus",
  video: "animate-pulse-dot bg-focus",
  voice: "animate-pulse-dot bg-focus",
  ready: "bg-ink",
  failed: "bg-[#b42318]",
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
      <div className="flex items-center justify-center gap-2 py-20 text-[14px] text-ink-muted">
        <Loader2 className="h-4 w-4 animate-spin" /> Opening the studio…
      </div>
    );
  }
  if (data === null) {
    return (
      <div className="rounded-[20px] border border-line bg-white px-6 py-12 text-center text-[14px] text-ink-muted">
        That project is gone.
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
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 font-medium text-ink">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  working || project.status === "generating"
                    ? "animate-pulse-dot bg-focus"
                    : "bg-ink-muted"
                }`}
              />
              {sentence(
                project.isDemo
                  ? "showcase reel"
                  : (STATUS_LABEL[project.status] ?? project.status),
              )}
            </span>
            <span className="truncate font-mono text-[12px] text-ink-muted">
              {host}
            </span>
            <span className="text-ink-muted/50">·</span>
            <span className="text-ink-muted">{scenes.length} scenes</span>
          </div>
          <h2 className="mt-4 text-balance text-[32px] font-medium leading-[1.05] tracking-[-0.04em] text-ink md:text-[40px]">
            {project.title}
          </h2>
          <p className="mt-3 max-w-xl text-[16px] leading-[1.6] text-ink-soft">
            {project.summary}
          </p>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-stretch lg:flex-col lg:items-end">
          <div className="flex items-center gap-3 rounded-[20px] border border-line bg-white px-4 py-3 shadow-hairline">
            <span className="flex h-9 w-9 items-center justify-center rounded-[12px] border border-line bg-surface text-ink">
              <CircleDollarSign
                className="h-[18px] w-[18px]"
                strokeWidth={1.75}
              />
            </span>
            <div>
              <p className="text-[13px] text-ink-muted">Hedra estimate</p>
              <p className="font-mono text-[18px] font-medium leading-tight text-ink">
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
        <p className="flex items-start gap-2 rounded-[12px] border border-line bg-white px-3.5 py-2.5 text-[13px] leading-[1.5] text-ink-muted">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {project.costNote}
        </p>
      ) : null}
      {project.scrapeError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[12px] border border-line bg-white px-4 py-3 text-[14px] leading-[1.6] text-[#b42318] shadow-hairline"
        >
          <AlertCircle className="mt-1 h-4 w-4 shrink-0" />
          <span>{project.scrapeError}</span>
        </div>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[12px] border border-line bg-white px-4 py-3 text-[14px] leading-[1.6] text-[#b42318] shadow-hairline"
        >
          <AlertCircle className="mt-1 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}
      {working ? (
        <div className="flex items-center justify-center gap-2.5 rounded-[20px] border border-line bg-white px-4 py-6 text-[14px] text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-ink" />
          {project.status === "scraping"
            ? "Firecrawl is reading the page…"
            : project.status === "storyboarding"
              ? "Hedra is writing the three scenes…"
              : "Opening a studio for that link…"}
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
              className="flex flex-col overflow-hidden rounded-[22px] border border-line bg-white shadow-hairline"
            >
              <div className="flex items-center justify-between gap-2 px-4 pt-4">
                <p className="flex min-w-0 items-center gap-2 text-[15px]">
                  <span className="font-mono text-[12px] text-ink-muted">
                    0{scene.index + 1}
                  </span>
                  <span className="truncate font-semibold tracking-[-0.01em] text-ink">
                    {scene.title === "cta"
                      ? "CTA"
                      : sentence(scene.title.replace(/-/g, " "))}
                  </span>
                </p>
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium ${
                    SCENE_STATUS_STYLE[scene.status] ?? SCENE_STATUS_STYLE.idle
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      SCENE_DOT_STYLE[scene.status] ?? SCENE_DOT_STYLE.idle
                    }`}
                  />
                  {sentence(scene.status)}
                </span>
              </div>

              <div className="px-4 pt-3">
                <div className="relative aspect-video overflow-hidden rounded-[14px] bg-surface ring-1 ring-black/[0.06]">
                  {scene.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={scene.imageUrl}
                      alt={`keyframe for ${scene.title}`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-ink-muted">
                      <ImageIcon className="h-6 w-6" strokeWidth={1.5} />
                      <span className="text-[13px]">Keyframe pending</span>
                    </div>
                  )}
                  <span className="absolute bottom-2 right-2 rounded-full bg-[#131316]/70 px-2 py-0.5 font-mono text-[12px] text-white backdrop-blur">
                    {money(scene.costUsd)}
                  </span>
                </div>
              </div>

              <div className="px-4 pt-3">
                <div className="flex items-center justify-between text-[13px] text-ink-muted">
                  <span>Progress</span>
                  <span className="font-mono text-[12px]">{pct}%</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
                  <div
                    className={`h-full rounded-full bg-ink transition-all duration-500 ${
                      done ? "" : "opacity-80"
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
                              : "border border-line bg-surface text-ink-muted"
                          } ${active ? "ring-2 ring-black/15" : ""}`}
                        >
                          {reached && !active ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Icon className="h-3 w-3" />
                          )}
                        </span>
                        <span
                          className={`text-[12px] ${
                            reached ? "text-ink-soft" : "text-ink-muted"
                          }`}
                        >
                          {stage.label}
                        </span>
                        {index < STAGES.length - 1 ? (
                          <span className="mx-0.5 h-px flex-1 bg-line" />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="px-4 pt-4">
                <p className="text-[15px] leading-[1.6] text-ink-soft">
                  &ldquo;{scene.voiceoverScript}&rdquo;
                </p>
              </div>
              <details className="group/edit mx-4 mt-3 rounded-[14px] border border-line bg-surface open:bg-white">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-[14px] font-medium text-ink-soft [&::-webkit-details-marker]:hidden">
                  Edit prompts and script
                  <span className="text-ink-muted transition-transform group-open/edit:rotate-45">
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
                    <span className="text-[13px] font-medium text-ink-muted">
                      Visual prompt
                    </span>
                    <textarea
                      className="mt-1.5 min-h-[76px] w-full resize-y rounded-[12px] border border-line bg-white px-3 py-2 text-[14px] leading-[1.5] text-ink outline-none transition-[border-color,box-shadow] focus:border-focus focus:shadow-[0_0_0_3px_rgb(47_123_242/0.14)]"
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
                    <span className="text-[13px] font-medium text-ink-muted">
                      Motion
                    </span>
                    <textarea
                      className="mt-1.5 min-h-[58px] w-full resize-y rounded-[12px] border border-line bg-white px-3 py-2 text-[14px] leading-[1.5] text-ink outline-none transition-[border-color,box-shadow] focus:border-focus focus:shadow-[0_0_0_3px_rgb(47_123_242/0.14)]"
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
                    <span className="text-[13px] font-medium text-ink-muted">
                      Voiceover
                    </span>
                    <textarea
                      className="mt-1.5 min-h-[64px] w-full resize-y rounded-[12px] border border-line bg-white px-3 py-2 text-[14px] leading-[1.5] text-ink outline-none transition-[border-color,box-shadow] focus:border-focus focus:shadow-[0_0_0_3px_rgb(47_123_242/0.14)]"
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
                  className="h-10 w-full text-[14px]"
                  disabled={project.isDemo || busy !== null}
                  onClick={() =>
                    void run("regen", () => regenerate({ sceneId: scene._id }))
                  }
                >
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                  {busy === "regen" ? "Working…" : "Regenerate this scene"}
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="flex flex-col gap-4 rounded-[22px] border border-line bg-white p-4 shadow-hairline sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-ink text-white">
            <Clapperboard className="h-[18px] w-[18px]" />
          </span>
          <div>
            <p className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
              Run the pipeline
            </p>
            <p className="mt-0.5 text-[13px] leading-[1.5] text-ink-muted">
              {project.isDemo
                ? "Showcase reels are seeded — generation is switched off here, so there is nothing to spend."
                : "Price it first, then chain every keyframe into motion and voice."}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-10 px-4 text-[14px]"
            disabled={project.isDemo || scenes.length < 3 || busy !== null}
            onClick={() =>
              void run("estimate", () => estimate({ projectId: project._id }))
            }
          >
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            {busy === "estimate" ? "Pricing…" : "Refresh estimate"}
          </Button>
          <Button
            type="button"
            className="h-10 px-4 text-[14px]"
            disabled={project.isDemo || scenes.length < 3 || busy !== null}
            onClick={() =>
              void run("generate", () => generate({ projectId: project._id }))
            }
          >
            {busy === "generate" ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />{" "}
                Starting…
              </>
            ) : (
              <>
                <Play className="mr-1.5 h-3.5 w-3.5 fill-current" /> Make the
                reel
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-10 px-4 text-[14px]"
            disabled={project.isDemo || busy !== null}
            onClick={() =>
              void run("sync", () => sync({ projectId: project._id }))
            }
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            {busy === "sync" ? "Syncing…" : "Sync job status"}
          </Button>
        </div>
      </div>
    </div>
  );
}
