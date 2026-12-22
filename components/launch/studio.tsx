"use client";

import { useAction, useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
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
    return <p className="text-sm text-muted-foreground">opening the studio…</p>;
  }
  if (data === null) {
    return <p className="text-sm text-muted-foreground">that project is gone.</p>;
  }

  const { project, scenes, events } = data;
  const ready = scenes.length === 3 && scenes.every((scene) => scene.videoUrl);
  const working =
    project.status === "scraping" ||
    project.status === "storyboarding" ||
    project.status === "draft";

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
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
            {project.isDemo ? "showcase reel" : project.status}
          </p>
          <h2 className="mt-1 font-serif text-4xl tracking-tight">{project.title}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            {project.summary}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="rounded-full border border-border bg-card px-4 py-2 text-sm">
            estimate {money(project.totalEstimatedCost)}
          </div>
          <PartnerDrawer
            markdown={project.markdown}
            scenes={scenes}
            events={events}
            isDemo={project.isDemo}
          />
        </div>
      </div>

      {project.costNote ? (
        <p className="text-xs leading-5 text-muted-foreground">{project.costNote}</p>
      ) : null}
      {project.scrapeError ? (
        <p className="text-sm text-destructive">{project.scrapeError}</p>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {working ? (
        <p className="rounded-[24px] border border-border bg-card px-4 py-8 text-center text-sm text-muted-foreground">
          {project.status === "scraping"
            ? "firecrawl is reading the page…"
            : project.status === "storyboarding"
              ? "hedra is writing the three scenes…"
              : "opening a studio for that link…"}
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        {scenes.map((scene) => (
          <article
            key={scene._id}
            className="rounded-[24px] border border-border bg-card p-4 shadow-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                0{scene.index + 1} · {scene.status}
              </p>
              <p className="text-xs text-muted-foreground">{money(scene.costUsd)}</p>
            </div>
            {scene.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={scene.imageUrl}
                alt=""
                className="mt-3 aspect-video w-full rounded-2xl object-cover"
              />
            ) : (
              <div className="mt-3 aspect-video rounded-2xl bg-muted" />
            )}
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-foreground transition-all"
                style={{ width: `${Math.round(scene.progress * 100)}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              image → video → voice
            </p>
            <label className="mt-3 block text-xs text-muted-foreground">
              visual prompt
              <textarea
                className="mt-1 min-h-20 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                defaultValue={scene.visualPrompt}
                onBlur={(event) =>
                  void updateScene({
                    sceneId: scene._id,
                    visualPrompt: event.target.value,
                  })
                }
              />
            </label>
            <label className="mt-3 block text-xs text-muted-foreground">
              motion
              <textarea
                className="mt-1 min-h-16 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                defaultValue={scene.motionPrompt}
                onBlur={(event) =>
                  void updateScene({
                    sceneId: scene._id,
                    motionPrompt: event.target.value,
                  })
                }
              />
            </label>
            <label className="mt-3 block text-xs text-muted-foreground">
              voiceover
              <textarea
                className="mt-1 min-h-16 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                defaultValue={scene.voiceoverScript}
                onBlur={(event) =>
                  void updateScene({
                    sceneId: scene._id,
                    voiceoverScript: event.target.value,
                  })
                }
              />
            </label>
            <Button
              type="button"
              variant="outline"
              className="mt-3 w-full"
              disabled={project.isDemo || busy !== null}
              onClick={() =>
                void run("regen", () => regenerate({ sceneId: scene._id }))
              }
            >
              {busy === "regen" ? "working…" : "regenerate this scene"}
            </Button>
          </article>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={project.isDemo || scenes.length < 3 || busy !== null}
          onClick={() =>
            void run("estimate", () => estimate({ projectId: project._id }))
          }
        >
          {busy === "estimate" ? "pricing…" : "refresh the hedra estimate"}
        </Button>
        <Button
          type="button"
          disabled={project.isDemo || scenes.length < 3 || busy !== null}
          onClick={() =>
            void run("generate", () => generate({ projectId: project._id }))
          }
        >
          {busy === "generate" ? "starting…" : "make the reel"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={project.isDemo || busy !== null}
          onClick={() =>
            void run("sync", () => sync({ projectId: project._id }))
          }
        >
          sync job status
        </Button>
      </div>

      {ready ? <ReelPlayer scenes={scenes} /> : null}
    </div>
  );
}
