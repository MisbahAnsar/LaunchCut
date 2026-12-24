"use client";

import { useState } from "react";
import { Layers, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type EventRow = {
  _id: string;
  source: string;
  kind: string;
  message: string;
};

type SceneRow = {
  _id: string;
  index: number;
  title: string;
  videoUrl?: string;
  audioUrl?: string;
};

const SOURCE_DOT: Record<string, string> = {
  convex: "bg-ink",
  firecrawl: "bg-ink-soft",
};

export function PartnerDrawer({
  markdown,
  scenes,
  events,
  isDemo,
  rendered,
}: {
  markdown?: string;
  scenes: SceneRow[];
  events: EventRow[];
  isDemo: boolean;
  rendered: boolean;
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
              Convex keeps this page live with useQuery and builds the
              storyboard from what Firecrawl read. The preview plays in your
              browser; the built-in renderer in tools/reels turns the same
              storyboard into an MP4 with Playwright, ffmpeg and Kokoro TTS.
              {isDemo ? " This showcase is seeded, so the scrape below is a note, not a live scrape." : ""}
            </p>

            <section className="mt-7 space-y-2.5">
              <h3 className="text-[13px] font-medium text-ink-muted">
                Render path
              </h3>
              {scenes.map((scene) => (
                <div
                  key={scene._id}
                  className="rounded-[20px] bg-surface p-4 text-[13px] leading-[1.5]"
                >
                  <p className="text-[14px] font-semibold tracking-[-0.01em] text-ink">
                    0{scene.index + 1} · {scene.title}
                  </p>
                  <dl className="mt-2 grid grid-cols-[88px_1fr] gap-x-2 gap-y-1 font-mono text-[12px] text-ink-muted">
                    <dt>scene</dt>
                    <dd className="truncate text-ink-soft">
                      {rendered ? "tools/reels/scenes" : "public/reels/storyboard.html"}
                    </dd>
                    <dt>preview</dt>
                    <dd className="truncate text-ink-soft">
                      {rendered ? "pre-rendered clip" : "browser + speech synthesis"}
                    </dd>
                    <dt>clip</dt>
                    <dd className="truncate text-ink-soft">
                      {scene.videoUrl ?? "render.mjs project"}
                    </dd>
                    <dt>voice</dt>
                    <dd className="truncate text-ink-soft">
                      {scene.audioUrl ?? "kokoro-tts at render"}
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
                </div>
              ))}
            </section>
          </aside>
        </div>
      ) : null}
    </>
  );
}
