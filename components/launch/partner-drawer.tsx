"use client";

import { useState } from "react";
import { Layers, X } from "lucide-react";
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

const SOURCE_DOT: Record<string, string> = {
  convex: "bg-[#6378fd]",
  firecrawl: "bg-[#d97742]",
  hedra: "bg-[#8b5cf6]",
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
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        className="h-10 rounded-full border-black/[0.1] bg-white text-[13px] hover:bg-black/[0.03]"
      >
        <Layers className="mr-1.5 h-3.5 w-3.5" />
        stack inspector
      </Button>
      {open ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/25 backdrop-blur-sm">
          <button
            type="button"
            className="h-full flex-1"
            aria-label="Close inspector"
            onClick={() => setOpen(false)}
          />
          <aside className="h-full w-full max-w-md overflow-y-auto border-l border-black/[0.07] bg-[#fbf9f5] p-6 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#6378fd]" />{" "}
                  partner stack
                </p>
                <h2 className="mt-2 text-3xl font-medium tracking-[-0.02em]">
                  what actually ran
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close inspector"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.08] bg-white text-muted-foreground transition-colors hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-4 text-[13px] leading-6 text-muted-foreground">
              Convex keeps this page live with useQuery. Firecrawl reads the
              URL. Hedra writes the board, prices the jobs, and chains each
              keyframe into a clip.
              {isDemo
                ? " This showcase is seeded, so the ids below are demo ids, not live jobs."
                : ""}
            </p>

            <section className="mt-7 space-y-2.5">
              <h3 className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                hedra chain
              </h3>
              {scenes.map((scene) => (
                <div
                  key={scene.title}
                  className="rounded-[16px] border border-black/[0.06] bg-white p-3.5 text-[11.5px] leading-5"
                >
                  <p className="text-[12.5px] font-medium">{scene.title}</p>
                  <dl className="mt-2 grid grid-cols-[78px_1fr] gap-x-2 gap-y-1 font-mono text-[10.5px] text-muted-foreground">
                    <dt>image job</dt>
                    <dd className="truncate text-foreground/70">
                      {scene.imageJobId ?? "—"}
                    </dd>
                    <dt>image asset</dt>
                    <dd className="truncate text-foreground/70">
                      {scene.imageAssetId ?? "—"}
                    </dd>
                    <dt>video job</dt>
                    <dd className="truncate text-foreground/70">
                      {scene.videoJobId ?? "—"}
                    </dd>
                    <dt>video asset</dt>
                    <dd className="truncate text-foreground/70">
                      {scene.videoAssetId ?? "—"}
                    </dd>
                    <dt>voice job</dt>
                    <dd className="truncate text-foreground/70">
                      {scene.audioJobId ?? "—"}
                    </dd>
                  </dl>
                </div>
              ))}
            </section>

            <section className="mt-7">
              <h3 className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                firecrawl markdown
              </h3>
              <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded-[16px] border border-black/[0.06] bg-white p-3.5 font-mono text-[10.5px] leading-5 text-foreground/75">
                {markdown?.slice(0, 1200) || "no scrape stored yet."}
              </pre>
            </section>

            <section className="mt-7 space-y-2">
              <h3 className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                live events
              </h3>
              {events.map((event) => (
                <div
                  key={event._id}
                  className="rounded-[16px] border border-black/[0.06] bg-white p-3.5 text-[11.5px] leading-5"
                >
                  <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        SOURCE_DOT[event.source] ?? "bg-black/30"
                      }`}
                    />
                    {event.source} · {event.kind}
                  </p>
                  <p className="mt-1">{event.message}</p>
                  {event.jobId ? (
                    <p className="mt-1 truncate font-mono text-[10.5px] text-muted-foreground">
                      job {event.jobId}
                    </p>
                  ) : null}
                  {event.assetId ? (
                    <p className="truncate font-mono text-[10.5px] text-muted-foreground">
                      asset {event.assetId}
                    </p>
                  ) : null}
                </div>
              ))}
            </section>
          </aside>
        </div>
      ) : null}
    </>
  );
}
