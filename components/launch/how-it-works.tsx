"use client";

import { useEffect, useState } from "react";
import { ArrowUp, Check, CircleDollarSign, Link2 } from "lucide-react";
import {
  AutoVideo,
  Reveal,
  usePrefersReducedMotion,
} from "@/components/launch/media";

const STEP_MS = 5600;

const STEPS = [
  {
    title: "Paste a link",
    copy: "A product site or a GitHub repo. No account, no timeline editor, no sign-up wall.",
  },
  {
    title: "Firecrawl reads the page",
    copy: "Title, description, markdown and brand colors land in Convex as they arrive.",
  },
  {
    title: "Hedra writes and prices it",
    copy: "A three-scene storyboard, an estimate before anything runs, and one job per scene.",
  },
  {
    title: "Watch the reel land",
    copy: "Keyframes chain into clips, voiceover joins them, and the reel plays in the browser.",
  },
];

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full max-w-[520px] rounded-[20px] border border-line bg-white p-4 shadow-hairline sm:p-5">
      {children}
    </div>
  );
}

function StepVisual({ step }: { step: number }) {
  if (step === 0) {
    return (
      <Panel>
        <p className="text-[13px] text-ink-muted">New cut</p>
        <div className="mt-3 rounded-[12px] border border-focus bg-white p-3.5 shadow-[0_0_0_4px_rgb(47_123_242/0.12)]">
          <div className="flex items-center gap-2.5 text-[15px] text-ink">
            <Link2 className="h-4 w-4 text-ink-muted" />
            https://www.convex.dev
            <span className="h-5 w-px animate-pulse bg-ink" />
          </div>
          <div className="mt-6 flex items-center justify-between">
            <div className="flex gap-1.5 text-[13px]">
              <span className="rounded-full border border-line px-2.5 py-1 text-ink-soft">
                convex.dev
              </span>
              <span className="rounded-full border border-line px-2.5 py-1 text-ink-soft">
                heykiki.lol
              </span>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white">
              <ArrowUp className="h-4 w-4" />
            </span>
          </div>
        </div>
      </Panel>
    );
  }
  if (step === 1) {
    return (
      <Panel>
        <div className="flex items-center justify-between text-[13px]">
          <span className="rounded-full border border-line bg-surface px-2.5 py-1 font-medium text-ink">
            Firecrawl · scrape
          </span>
          <span className="font-mono text-[12px] text-ink-muted">
            convex.dev
          </span>
        </div>
        <p className="mt-5 text-[13px] text-ink-muted">Title</p>
        <p className="mt-0.5 text-[18px] font-semibold tracking-[-0.02em] text-ink">
          Convex
        </p>
        <p className="mt-3 text-[13px] text-ink-muted">Description</p>
        <p className="mt-0.5 text-[15px] leading-[1.6] text-ink-soft">
          A backend that keeps every open tab in sync.
        </p>
        <div className="mt-4 flex items-center gap-2">
          {["#102033", "#E7F3FF", "#F7F1E6"].map((color) => (
            <span
              key={color}
              className="h-7 w-7 rounded-full border border-line"
              style={{ backgroundColor: color }}
            />
          ))}
          <span className="ml-1 text-[13px] text-ink-muted">Brand colors</span>
        </div>
      </Panel>
    );
  }
  if (step === 2) {
    return (
      <Panel>
        <div className="flex items-center gap-2 text-[14px] font-semibold tracking-[-0.01em] text-ink">
          <CircleDollarSign className="h-4 w-4" /> Hedra estimate
        </div>
        <div className="mt-3 space-y-2">
          {[
            ["3 keyframes", "gpt-image-2", "$0.158"],
            ["3 clips", "kling-25-turbo", "$2.100"],
            ["3 voiceovers", "elevenlabs", "$0.036"],
          ].map(([name, model, price]) => (
            <div
              key={name}
              className="flex items-center justify-between rounded-[12px] border border-line bg-surface px-3 py-2.5 text-[13px]"
            >
              <span className="text-ink-muted">
                <span className="mr-2 font-medium text-ink">{name}</span>
                <span className="font-mono text-[12px]">{model}</span>
              </span>
              <span className="font-mono text-[13px] text-ink">{price}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-dashed border-line pt-3 text-[14px]">
          <span className="font-medium text-ink">Three-scene reel</span>
          <span className="font-mono text-ink">$2.294</span>
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink-muted">
          <Check className="h-3.5 w-3.5 text-ink" /> Showcase catalog math,
          priced before anything runs
        </p>
      </Panel>
    );
  }
  return (
    <div className="w-full max-w-[560px]">
      <div className="relative aspect-video overflow-hidden rounded-[20px] bg-surface shadow-media ring-1 ring-black/[0.06]">
        <AutoVideo
          src="/demo/previews/convex-2.mp4"
          poster="/demo/convex-2.webp"
          label="Sample reel scene: two tabs stay in sync"
          className="h-full w-full object-cover"
        />
      </div>
      <div className="flex items-center justify-between px-1 pt-4 text-[13px] text-ink-muted">
        <span className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={`h-1 w-8 rounded-full ${i === 1 ? "bg-ink" : "bg-line"}`}
            />
          ))}
        </span>
        <span>
          <span className="font-mono text-[12px]">02 / 03</span> · plays in the
          browser
        </span>
      </div>
    </div>
  );
}

export function HowItWorks() {
  const [step, setStep] = useState(0);
  const [cycle, setCycle] = useState(0);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) {
      return;
    }
    const timer = window.setTimeout(
      () => setStep((value) => (value + 1) % STEPS.length),
      STEP_MS,
    );
    return () => window.clearTimeout(timer);
  }, [step, cycle, reduced]);

  return (
    <section id="how" className="mx-auto max-w-shell px-6 py-16 md:py-24">
      <Reveal className="max-w-[720px]">
        <p className="mb-4 text-[13px] font-medium text-ink-muted">
          How it works
        </p>
        <h2 className="text-balance text-[clamp(34px,4.6vw,56px)] font-medium leading-[1.02] tracking-[-0.045em] text-ink">
          How LaunchCut makes a full reel
        </h2>
        <p className="mt-5 max-w-[600px] text-pretty text-[17px] leading-[1.6] text-ink-soft">
          Paste a URL. LaunchCut reads the page, writes three scenes, prices
          them, and plays the cut.
        </p>
      </Reveal>

      <Reveal className="mt-12 overflow-hidden rounded-[28px] border border-line bg-surface p-3 sm:p-5 md:mt-14 lg:p-6">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,420px)_1fr] lg:gap-6">
          <ol className="relative space-y-1 py-1 lg:py-2">
            <span
              className="absolute bottom-12 left-[31px] top-12 w-px bg-line"
              aria-hidden
            />
            {STEPS.map((item, index) => {
              const active = index === step;
              return (
                <li key={item.title} className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setStep(index);
                      setCycle((value) => value + 1);
                    }}
                    aria-current={active}
                    className={`group relative flex w-full items-start gap-4 rounded-[20px] border px-3 py-4 text-left transition-[background-color,border-color,box-shadow] sm:py-5 ${
                      active
                        ? "border-line bg-white shadow-hairline"
                        : "border-transparent hover:bg-white/60"
                    }`}
                  >
                    <span
                      className={`relative z-10 flex h-[30px] min-w-[38px] shrink-0 items-center justify-center rounded-full border font-mono text-[12px] transition-colors duration-300 ${
                        active
                          ? "border-ink bg-ink text-white"
                          : "border-line bg-white text-ink-muted"
                      }`}
                    >
                      0{index + 1}
                    </span>
                    <span className="min-w-0 flex-1 pt-0.5">
                      <span
                        className={`block text-[18px] font-semibold tracking-[-0.02em] transition-colors ${active ? "text-ink" : "text-ink-soft"}`}
                      >
                        {item.title}
                      </span>
                      <span
                        className={`mt-1.5 block text-[15px] leading-[1.6] transition-colors ${active ? "text-ink-soft" : "text-ink-muted"}`}
                      >
                        {item.copy}
                      </span>
                      {active && !reduced ? (
                        <span className="mt-3 block h-0.5 overflow-hidden rounded-full bg-line">
                          <span
                            key={`${step}-${cycle}`}
                            className="block h-full origin-left rounded-full bg-ink"
                            style={{
                              animation: `grow ${STEP_MS}ms linear both`,
                            }}
                          />
                        </span>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="relative flex min-h-[340px] items-center justify-center overflow-hidden rounded-[22px] border border-line bg-white px-4 pb-5 pt-16 sm:min-h-[440px] sm:p-10 sm:pt-16">
            <div key={step} className="animate-rise flex w-full justify-center">
              <StepVisual step={step} />
            </div>
            <span className="absolute left-4 top-4 rounded-full border border-line bg-white px-3 py-1 text-[13px] text-ink-muted">
              Step <span className="font-mono text-[12px]">0{step + 1}</span>
            </span>
          </div>
        </div>
      </Reveal>
      <style>{`@keyframes grow { from { transform: scaleX(0) } to { transform: scaleX(1) } }`}</style>
    </section>
  );
}
