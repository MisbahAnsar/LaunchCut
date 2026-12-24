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
  convex: "bg-ink",
  firecrawl: "bg-ink-soft",
  hedra: "bg-ink-muted",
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
        className="h-10 px-4 text-[14px]"
      >
        <Layers className="mr-1.5 h-3.5 w-3.5" />
        Stack inspector
      </Button>
      {open ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#131316]/20 backdrop-blur-sm">
          <button
            type="button"
            className="h-full flex-1"
            aria-label="Close inspector"
            onClick={() => setOpen(false)}
          />
          <aside className="h-full w-full max-w-md overflow-y-auto border-l border-line bg-white p-6 shadow-[0_0_0_1px_rgb(0_0_0/0.02),-24px_0_48px_-24px_rgb(20_40_70/0.25)] sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="flex items-center gap-2 text-[13px] font-medium text-ink-muted">
                  <span className="h-1.5 w-1.5 rounded-full bg-focus" /> Partner
                  stack
                </p>
                <h2 className="mt-2 text-[32px] font-medium leading-[1.05] tracking-[-0.04em] text-ink">
                  What actually ran
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close inspector"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-muted shadow-hairline transition-colors hover:bg-surface hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-4 text-[15px] leading-[1.6] text-ink-soft">
              Convex keeps this page live with useQuery. Firecrawl reads the
              URL. Hedra writes the board, prices the jobs, and chains each
              keyframe into a clip.
              {isDemo
                ? " This showcase is seeded, so the ids below are demo ids, not live jobs."
                : ""}
            </p>

            <section className="mt-7 space-y-2.5">
              <h3 className="text-[13px] font-medium text-ink-muted">
                Hedra chain
              </h3>
              {scenes.map((scene) => (
                <div
                  key={scene.title}
                  className="rounded-[20px] bg-surface p-4 text-[13px] leading-[1.5]"
                >
                  <p className="text-[14px] font-semibold tracking-[-0.01em] text-ink">
                    {scene.title}
                  </p>
                  <dl className="mt-2 grid grid-cols-[88px_1fr] gap-x-2 gap-y-1 font-mono text-[12px] text-ink-muted">
                    <dt>image job</dt>
                    <dd className="truncate text-ink-soft">
                      {scene.imageJobId ?? "—"}
                    </dd>
                    <dt>image asset</dt>
                    <dd className="truncate text-ink-soft">
                      {scene.imageAssetId ?? "—"}
                    </dd>
                    <dt>video job</dt>
                    <dd className="truncate text-ink-soft">
                      {scene.videoJobId ?? "—"}
                    </dd>
                    <dt>video asset</dt>
                    <dd className="truncate text-ink-soft">
                      {scene.videoAssetId ?? "—"}
                    </dd>
                    <dt>voice job</dt>
                    <dd className="truncate text-ink-soft">
                      {scene.audioJobId ?? "—"}
                    </dd>
                  </dl>
                </div>
              ))}
            </section>

            <section className="mt-7">
              <h3 className="text-[13px] font-medium text-ink-muted">
                Firecrawl markdown
              </h3>
              <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded-[20px] bg-surface p-4 font-mono text-[12px] leading-[1.6] text-ink-soft">
                {markdown?.slice(0, 1200) || "no scrape stored yet."}
              </pre>
            </section>

            <section className="mt-7 space-y-2">
              <h3 className="text-[13px] font-medium text-ink-muted">
                Live events
              </h3>
              {events.map((event) => (
                <div
                  key={event._id}
                  className="rounded-[20px] bg-surface p-4 text-[14px] leading-[1.5] text-ink"
                >
                  <p className="flex items-center gap-1.5 font-mono text-[12px] text-ink-muted">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        SOURCE_DOT[event.source] ?? "bg-black/30"
                      }`}
                    />
                    {event.source} · {event.kind}
                  </p>
                  <p className="mt-1">{event.message}</p>
                  {event.jobId ? (
                    <p className="mt-1 truncate font-mono text-[12px] text-ink-muted">
                      job {event.jobId}
                    </p>
                  ) : null}
                  {event.assetId ? (
                    <p className="truncate font-mono text-[12px] text-ink-muted">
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
