"use client";

import { useAction, useMutation, useQuery } from "convex/react";
import { useState } from "react";
import {
  AlertCircle,
  Check,
  Clapperboard,
  Copy,
  Info,
  Loader2,
  Play,
  RefreshCw,
  Terminal,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { PartnerDrawer } from "@/components/launch/partner-drawer";
import { ReelPlayer } from "@/components/launch/reel-player";
import { ScenePreview } from "@/components/launch/scene-preview";
import { breadcrumb, traced } from "@/lib/telemetry";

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
  storyboarding: "building the storyboard",
  ready: "storyboard ready",
  generating: "rendering",
  complete: "complete",
  failed: "failed",
};

function readableColor(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#ffffff";
  const n = parseInt(m[1], 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? "#131316" : "#ffffff";
}

const FIELD_CLASS =
  "mt-1.5 w-full resize-y rounded-[12px] border border-line bg-white px-3 py-2 text-[14px] leading-[1.5] text-ink outline-none transition-[border-color,box-shadow] focus:border-focus focus:shadow-[0_0_0_3px_rgb(47_123_242/0.14)]";

export function Studio({ projectId }: { projectId: Id<"projects"> }) {
  const data = useQuery(api.projects.get, { projectId });
  const updateScene = useMutation(api.projects.updateScene);
  const rebuildBoard = useAction(api.pipeline.generateStoryboard);
  const rebuildScene = useAction(api.pipeline.regenerateScene);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [jump, setJump] = useState<{ scene: number; nonce: number } | null>(null);
  const [copied, setCopied] = useState(false);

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
  const rendered = scenes.length === 3 && scenes.every((scene) => scene.videoUrl);
  const previewable = !rendered && scenes.length === 3;
  const working =
    project.status === "scraping" ||
    project.status === "storyboarding" ||
    project.status === "draft";
  const host = project.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const renderCommand = `node tools/reels/render.mjs project ${project._id}`;
  const brand = project.brandColors[0] ?? "#131316";

  async function run(label: string, op: string, work: () => Promise<unknown>) {
    setBusy(label);
    setError(null);
    try {
      await traced(op, "ui.action", { projectId: project._id, label }, work);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(null);
    }
  }

  function saveField(
    sceneId: Id<"scenes">,
    field: "visualPrompt" | "motionPrompt" | "voiceoverScript",
    value: string,
    previous: string,
  ) {
    if (value === previous) {
      return;
    }
    breadcrumb("storyboard", "scene field edited", { projectId: project._id, field });
    void traced(
      "storyboard.edit",
      "ui.storyboard",
      { projectId: project._id, field, chars: value.length },
      () => updateScene({ sceneId, [field]: value }),
    ).catch((err) => setError(friendlyError(err)));
  }

  async function copyCommand() {
    try {
      await navigator.clipboard.writeText(renderCommand);
      setCopied(true);
      breadcrumb("render", "render command copied", { projectId: project._id });
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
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
                  working ? "animate-pulse-dot bg-focus" : "bg-ink-muted"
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
              <Clapperboard className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </span>
            <div>
              <p className="text-[13px] text-ink-muted">Output</p>
              <p className="text-[15px] font-medium leading-tight text-ink">
                {rendered ? "Rendered MP4" : "Browser preview"}
              </p>
              <p className="mt-0.5 font-mono text-[12px] text-ink-muted">
                {rendered ? "playwright · ffmpeg · kokoro" : "mp4 via tools/reels"}
              </p>
            </div>
          </div>
          <PartnerDrawer
            markdown={project.markdown}
            scenes={scenes}
            events={events}
            isDemo={project.isDemo}
            rendered={rendered}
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
          <span>
            {project.scrapeError}
            {scenes.length === 3 && !project.isDemo ? (
              <span className="text-ink-soft">
                {" "}
                The page was not read, so this storyboard and preview are built
                from the URL alone.
              </span>
            ) : null}
          </span>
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
              ? "Building the three scenes…"
              : "Opening a studio for that link…"}
        </div>
      ) : null}

      {rendered ? <ReelPlayer scenes={scenes} /> : null}
      {previewable ? (
        <ScenePreview project={project} scenes={scenes} jump={jump} />
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        {scenes.map((scene) => {
          const firstLine = scene.visualPrompt.split("\n")[0] ?? "";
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
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[12px] font-medium text-ink">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${rendered ? "bg-ink" : "bg-ink-muted/60"}`}
                  />
                  {rendered ? "Rendered" : "Storyboard"}
                </span>
              </div>

              <div className="px-4 pt-3">
                {scene.imageUrl ? (
                  <div className="relative aspect-video overflow-hidden rounded-[14px] bg-surface ring-1 ring-black/[0.06]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={scene.imageUrl}
                      alt={`keyframe for ${scene.title}`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setJump({ scene: scene.index, nonce: Date.now() })
                    }
                    aria-label={`Preview scene ${scene.index + 1}`}
                    className="group/tile relative flex aspect-video w-full flex-col justify-end overflow-hidden rounded-[14px] p-4 text-left ring-1 ring-black/[0.06]"
                    style={{ backgroundColor: brand, color: readableColor(brand) }}
                  >
                    <span className="line-clamp-2 text-[20px] font-semibold leading-[1.1] tracking-[-0.03em]">
                      {firstLine || project.title}
                    </span>
                    <span className="mt-1 font-mono text-[11px] opacity-70">
                      {host}
                    </span>
                    <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white text-ink opacity-0 shadow-hairline transition-opacity group-hover/tile:opacity-100 group-focus-visible/tile:opacity-100">
                      <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                    </span>
                  </button>
                )}
              </div>

              <div className="px-4 pt-4">
                <p className="text-[15px] leading-[1.6] text-ink-soft">
                  &ldquo;{scene.voiceoverScript}&rdquo;
                </p>
              </div>
              <details className="group/edit mx-4 mt-3 rounded-[14px] border border-line bg-surface open:bg-white">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-[14px] font-medium text-ink-soft [&::-webkit-details-marker]:hidden">
                  {rendered ? "Edit prompts and script" : "Edit on-screen text and script"}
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
                      {rendered ? "Visual prompt" : "On-screen text (one line per beat)"}
                    </span>
                    <textarea
                      key={`${scene._id}-visual-${scene.visualPrompt}`}
                      className={`${FIELD_CLASS} min-h-[76px]`}
                      defaultValue={scene.visualPrompt}
                      onBlur={(event) =>
                        saveField(scene._id, "visualPrompt", event.target.value, scene.visualPrompt)
                      }
                    />
                  </label>
                  <label className="block">
                    <span className="text-[13px] font-medium text-ink-muted">
                      {rendered ? "Motion" : "Motion note"}
                    </span>
                    <textarea
                      key={`${scene._id}-motion-${scene.motionPrompt}`}
                      className={`${FIELD_CLASS} min-h-[58px]`}
                      defaultValue={scene.motionPrompt}
                      onBlur={(event) =>
                        saveField(scene._id, "motionPrompt", event.target.value, scene.motionPrompt)
                      }
                    />
                    {!rendered ? (
                      <span className="mt-1 block text-[12px] text-ink-muted">
                        A note for you. The template sets the motion.
                      </span>
                    ) : null}
                  </label>
                  <label className="block">
                    <span className="text-[13px] font-medium text-ink-muted">
                      Voiceover
                    </span>
                    <textarea
                      key={`${scene._id}-voice-${scene.voiceoverScript}`}
                      className={`${FIELD_CLASS} min-h-[64px]`}
                      defaultValue={scene.voiceoverScript}
                      onBlur={(event) =>
                        saveField(scene._id, "voiceoverScript", event.target.value, scene.voiceoverScript)
                      }
                    />
                  </label>
                </div>
              </details>

              <div className="mt-auto px-4 pb-4 pt-3">
                {project.isDemo ? (
                  <p className="text-[13px] leading-[1.5] text-ink-muted">
                    Rendered with tools/reels. Edits save to Convex; the clip stays as rendered.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      className="h-10 text-[14px]"
                      disabled={!previewable}
                      onClick={() =>
                        setJump({ scene: scene.index, nonce: Date.now() })
                      }
                    >
                      <Play className="mr-1.5 h-3.5 w-3.5 fill-current" />
                      Preview
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-10 text-[14px]"
                      disabled={busy !== null || working}
                      onClick={() =>
                        void run(`scene-${scene.index}`, "storyboard.rebuild_scene", () =>
                          rebuildScene({ sceneId: scene._id }),
                        )
                      }
                    >
                      <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                      {busy === `scene-${scene.index}` ? "Rebuilding…" : "Rebuild"}
                    </Button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="flex flex-col gap-4 rounded-[22px] border border-line bg-white p-4 shadow-hairline sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-ink text-white">
            <Terminal className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
              Render the MP4
            </p>
            <p className="mt-0.5 text-[13px] leading-[1.5] text-ink-muted">
              {project.isDemo
                ? "This sample reel was rendered offline with the built-in renderer: Playwright captures each HTML scene frame by frame, ffmpeg encodes it, and Kokoro TTS reads the script."
                : "The preview above runs in your browser. The full-quality MP4 with Kokoro voiceover comes from the built-in renderer, run from a clone of the repo. It reads this storyboard from Convex."}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <code className="min-w-0 flex-1 truncate rounded-[12px] border border-line bg-surface px-3 py-2.5 font-mono text-[12px] text-ink-soft">
            {project.isDemo ? "node tools/reels/render.mjs" : renderCommand}
          </code>
          <div className="flex gap-2">
            {!project.isDemo ? (
              <Button
                type="button"
                variant="outline"
                className="h-10 px-4 text-[14px]"
                onClick={() => void copyCommand()}
              >
                {copied ? (
                  <Check className="mr-1.5 h-3.5 w-3.5" />
                ) : (
                  <Copy className="mr-1.5 h-3.5 w-3.5" />
                )}
                {copied ? "Copied" : "Copy"}
              </Button>
            ) : null}
            {!project.isDemo ? (
              <Button
                type="button"
                variant="ghost"
                className="h-10 px-4 text-[14px]"
                disabled={busy !== null || working}
                onClick={() =>
                  void run("board", "storyboard.rebuild", () =>
                    rebuildBoard({ projectId: project._id }),
                  )
                }
              >
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                {busy === "board" ? "Rebuilding…" : "Rebuild storyboard"}
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
