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
    dot: "#f3c6ff",
  },
  {
    title: "Firecrawl reads the page",
    copy: "Title, description, markdown and brand colors land in Convex as they arrive.",
    dot: "#c9d2ff",
  },
  {
    title: "Hedra writes and prices it",
    copy: "A three-scene storyboard, an estimate before anything runs, and one job per scene.",
    dot: "#fff2a8",
  },
  {
    title: "Watch the reel land",
    copy: "Keyframes chain into clips, voiceover joins them, and the reel plays in the browser.",
    dot: "#b9f0ef",
  },
];

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full max-w-[520px] rounded-[20px] border border-white/70 bg-white/90 p-4 shadow-[0_30px_60px_-30px_rgba(60,60,120,0.45)] backdrop-blur sm:p-5">
      {children}
    </div>
  );
}

function StepVisual({ step }: { step: number }) {
  if (step === 0) {
    return (
      <Panel>
        <div className="flex items-center gap-2 text-[12px] text-ink/50">
          <span className="h-2.5 w-2.5 rounded-full bg-black/10" />
          <span className="h-2.5 w-2.5 rounded-full bg-black/10" />
          <span className="h-2.5 w-2.5 rounded-full bg-black/10" />
          <span className="ml-2">launchcut</span>
        </div>
        <div className="mt-4 rounded-[14px] border border-black/[0.07] bg-white p-3.5">
          <div className="flex items-center gap-2.5 text-[15px] text-ink">
            <Link2 className="h-4 w-4 text-ink/45" />
            https://www.convex.dev
            <span className="h-5 w-px animate-pulse bg-iris" />
          </div>
          <div className="mt-6 flex items-center justify-between">
            <div className="flex gap-1.5 text-[12px]">
              <span className="rounded-full border border-black/10 px-2.5 py-1 text-ink/60">
                convex.dev
              </span>
              <span className="rounded-full border border-black/10 px-2.5 py-1 text-ink/60">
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
        <div className="flex items-center justify-between text-[12px]">
          <span className="rounded-full bg-[#fff0e6] px-2.5 py-1 font-medium text-[#b4561d]">
            firecrawl · scrape
          </span>
          <span className="font-mono text-ink/40">convex.dev</span>
        </div>
        <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.16em] text-ink/40">
          Title
        </p>
        <p className="text-[17px] font-medium text-ink">Convex</p>
        <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.16em] text-ink/40">
          Description
        </p>
        <p className="text-[14px] leading-6 text-ink/75">
          A backend that keeps every open tab in sync.
        </p>
        <div className="mt-4 flex items-center gap-2">
          {["#102033", "#E7F3FF", "#F7F1E6"].map((color) => (
            <span
              key={color}
              className="h-7 w-7 rounded-full border border-black/10"
              style={{ backgroundColor: color }}
            />
          ))}
          <span className="ml-1 text-[12px] text-ink/50">brand colors</span>
        </div>
      </Panel>
    );
  }
  if (step === 2) {
    return (
      <Panel>
        <div className="flex items-center gap-2 text-[13px] font-medium text-ink">
          <CircleDollarSign className="h-4 w-4 text-iris" /> Hedra estimate
        </div>
        <div className="mt-3 space-y-2">
          {[
            ["3 keyframes", "gpt-image-2", "$0.158"],
            ["3 clips", "kling-25-turbo", "$2.100"],
            ["3 voiceovers", "elevenlabs", "$0.036"],
          ].map(([name, model, price]) => (
            <div
              key={name}
              className="flex items-center justify-between rounded-[12px] border border-black/[0.06] px-3 py-2.5 text-[13px]"
            >
              <span className="text-ink/55">
                <span className="mr-2 font-medium text-ink">{name}</span>
                {model}
              </span>
              <span className="font-mono text-[12px] text-ink">{price}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-dashed border-black/10 pt-3 text-[14px]">
          <span className="font-medium text-ink">Three-scene reel</span>
          <span className="font-mono text-ink">$2.294</span>
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-[12px] text-ink/50">
          <Check className="h-3.5 w-3.5 text-emerald-600" /> showcase catalog
          math, priced before anything runs
        </p>
      </Panel>
    );
  }
  return (
    <div className="w-full max-w-[560px] overflow-hidden rounded-[20px] bg-[#111110] p-1.5 shadow-[0_30px_60px_-30px_rgba(30,30,80,0.6)]">
      <div className="relative aspect-video overflow-hidden rounded-[14px]">
        <AutoVideo
          src="/demo/previews/convex-2.mp4"
          poster="/demo/convex-2.webp"
          label="Sample reel scene: two tabs stay in sync"
          className="h-full w-full object-cover"
        />
      </div>
      <div className="flex items-center justify-between px-2 py-2 text-[12px] text-white/70">
        <span className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={`h-1 w-8 rounded-full ${i === 1 ? "bg-white" : "bg-white/25"}`}
            />
          ))}
        </span>
        scene 02 / 03 · plays in the browser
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
    <section
      id="how"
      className="mx-auto max-w-shell px-4 py-20 sm:px-6 md:py-28"
    >
      <Reveal className="mx-auto max-w-3xl text-center">
        <h2 className="text-balance text-[32px] font-medium leading-[1.15] tracking-[-0.02em] text-ink sm:text-[44px]">
          How LaunchCut makes a full reel
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-balance text-[17px] leading-7 text-ink/65 sm:text-[19px]">
          Paste a URL. LaunchCut reads the page, writes three scenes, prices
          them, and plays the cut.
        </p>
      </Reveal>

      <Reveal className="mt-12 overflow-hidden rounded-[28px] bg-black p-3 text-white sm:p-5 md:mt-14 md:rounded-[32px] lg:p-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr] lg:gap-12">
          <ol className="relative py-2 lg:py-6">
            <span
              className="absolute bottom-10 left-[23px] top-10 w-px bg-white/20"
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
                    className={`group relative flex w-full items-start gap-5 rounded-[18px] px-3 py-4 text-left transition-colors sm:py-5 ${
                      active ? "bg-white/[0.1]" : "hover:bg-white/[0.05]"
                    }`}
                  >
                    <span className="relative z-10 mt-1 flex h-6 w-6 shrink-0 items-center justify-center">
                      <span
                        className={`rounded-full transition-all duration-300 ${active ? "h-6 w-6" : "h-3.5 w-3.5"}`}
                        style={{
                          backgroundColor: item.dot,
                          boxShadow: active
                            ? `0 0 0 6px ${item.dot}33`
                            : undefined,
                        }}
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block text-[19px] font-medium tracking-[-0.01em] transition-colors sm:text-[21px] ${active ? "text-white" : "text-white/75"}`}
                      >
                        {item.title}
                      </span>
                      <span
                        className={`mt-1.5 block text-[15px] leading-6 transition-colors ${active ? "text-white/75" : "text-white/45"}`}
                      >
                        {item.copy}
                      </span>
                      {active && !reduced ? (
                        <span className="mt-3 block h-0.5 overflow-hidden rounded-full bg-white/10">
                          <span
                            key={`${step}-${cycle}`}
                            className="block h-full origin-left rounded-full bg-white/70"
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

          <div className="sky-panel relative flex min-h-[340px] items-center justify-center overflow-hidden rounded-[22px] p-5 sm:min-h-[440px] sm:p-10">
            <div key={step} className="animate-rise flex w-full justify-center">
              <StepVisual step={step} />
            </div>
            <span className="absolute left-4 top-4 rounded-full bg-white/75 px-3 py-1 text-[12px] font-medium text-ink/60 backdrop-blur">
              Step 0{step + 1}
            </span>
          </div>
        </div>
      </Reveal>
      <style>{`@keyframes grow { from { transform: scaleX(0) } to { transform: scaleX(1) } }`}</style>
    </section>
  );
}
