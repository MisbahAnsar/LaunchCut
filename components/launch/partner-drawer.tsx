"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

type EventRow = {
  _id: string;
  source: string;
  kind: string;
  message: string;
  jobId?: string;
  assetId?: string;
};

type SceneRow = {
  title: string;
  imageJobId?: string;
  imageAssetId?: string;
  videoJobId?: string;
  videoAssetId?: string;
  audioJobId?: string;
};

export function PartnerDrawer({
  markdown,
  scenes,
  events,
  isDemo,
}: {
  markdown?: string;
  scenes: SceneRow[];
  events: EventRow[];
  isDemo: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        stack inspector
      </Button>
      {open ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/20">
          <button
            type="button"
            className="h-full flex-1"
            aria-label="Close inspector"
            onClick={() => setOpen(false)}
          />
          <aside className="h-full w-full max-w-md overflow-y-auto border-l border-border bg-[#fbf8f3] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  partner stack
                </p>
                <h2 className="mt-1 font-serif text-3xl">what actually ran</h2>
              </div>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                close
              </Button>
            </div>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Convex keeps this page live with useQuery. Firecrawl reads the
              URL. Hedra writes the board, prices the jobs, and chains each
              keyframe into a clip.
              {isDemo
                ? " This showcase is seeded, so the ids below are demo ids, not live jobs."
                : ""}
            </p>
            <section className="mt-6 space-y-3">
              <h3 className="text-sm font-medium">hedra chain</h3>
              {scenes.map((scene) => (
                <div
                  key={scene.title}
                  className="rounded-2xl border border-border bg-card p-3 text-xs leading-5"
                >
                  <p className="font-medium">{scene.title}</p>
                  <p>image job {scene.imageJobId ?? "—"}</p>
                  <p>image asset {scene.imageAssetId ?? "—"}</p>
                  <p>video job {scene.videoJobId ?? "—"}</p>
                  <p>video asset {scene.videoAssetId ?? "—"}</p>
                  <p>voice job {scene.audioJobId ?? "—"}</p>
                </div>
              ))}
            </section>
            <section className="mt-6">
              <h3 className="text-sm font-medium">firecrawl markdown</h3>
              <pre className="mt-2 max-h-48 overflow-auto rounded-2xl border border-border bg-card p-3 text-xs leading-5 whitespace-pre-wrap">
                {markdown?.slice(0, 1200) || "no scrape stored yet."}
              </pre>
            </section>
            <section className="mt-6 space-y-2">
              <h3 className="text-sm font-medium">live events</h3>
              {events.map((event) => (
                <div
                  key={event._id}
                  className="rounded-2xl border border-border bg-card p-3 text-xs leading-5"
                >
                  <p className="uppercase tracking-[0.14em] text-muted-foreground">
                    {event.source} · {event.kind}
                  </p>
                  <p className="mt-1">{event.message}</p>
                  {event.jobId ? <p>job {event.jobId}</p> : null}
                  {event.assetId ? <p>asset {event.assetId}</p> : null}
                </div>
              ))}
            </section>
          </aside>
        </div>
      ) : null}
    </>
  );
}
